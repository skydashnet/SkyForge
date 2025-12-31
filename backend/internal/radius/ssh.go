package radius

import (
	"bytes"
	"fmt"
	"os"
	"strings"
	"time"

	"golang.org/x/crypto/ssh"

	"skyforge/internal/models"
)

type SSHClient struct {
	client *ssh.Client
}

func Connect(settings *models.Settings) (*SSHClient, error) {
	var authMethods []ssh.AuthMethod

	if settings.RadiusAuthMethod == "key" && settings.RadiusKeyPath != "" {
		key, err := os.ReadFile(settings.RadiusKeyPath)
		if err != nil {
			return nil, fmt.Errorf("failed to read private key: %v", err)
		}
		signer, err := ssh.ParsePrivateKey(key)
		if err != nil {
			return nil, fmt.Errorf("failed to parse private key: %v", err)
		}
		authMethods = append(authMethods, ssh.PublicKeys(signer))
	} else {
		authMethods = append(authMethods, ssh.Password(settings.RadiusPassword))
	}

	config := &ssh.ClientConfig{
		User:            settings.RadiusUser,
		Auth:            authMethods,
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout:         10 * time.Second,
	}

	addr := fmt.Sprintf("%s:%d", settings.RadiusHost, settings.RadiusPort)
	client, err := ssh.Dial("tcp", addr, config)
	if err != nil {
		return nil, fmt.Errorf("failed to connect: %v", err)
	}

	return &SSHClient{client: client}, nil
}

func (c *SSHClient) Close() error {
	return c.client.Close()
}

func (c *SSHClient) Run(cmd string) (string, error) {
	session, err := c.client.NewSession()
	if err != nil {
		return "", err
	}
	defer session.Close()

	var stdout, stderr bytes.Buffer
	session.Stdout = &stdout
	session.Stderr = &stderr

	if err := session.Run(cmd); err != nil {
		return stderr.String(), err
	}

	return stdout.String(), nil
}

func GetFreeRADIUSVersion(client *SSHClient) (string, error) {
	output, err := client.Run("freeradius -v 2>/dev/null || radiusd -v 2>/dev/null | head -1")
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(output), nil
}

func ReadFile(client *SSHClient, path string) (string, error) {
	output, err := client.Run(fmt.Sprintf("sudo cat %s", path))
	if err != nil {
		return "", fmt.Errorf("failed to read %s: %v", path, err)
	}
	return output, nil
}

func WriteFile(client *SSHClient, path, content string) error {
	escapedContent := strings.ReplaceAll(content, "'", "'\\''")
	cmd := fmt.Sprintf("echo '%s' | sudo tee %s > /dev/null", escapedContent, path)
	_, err := client.Run(cmd)
	if err != nil {
		return fmt.Errorf("failed to write %s: %v", path, err)
	}
	return nil
}

func BackupFile(client *SSHClient, path string) error {
	timestamp := time.Now().Format("20060102_150405")
	backupPath := fmt.Sprintf("%s.backup.%s", path, timestamp)
	_, err := client.Run(fmt.Sprintf("cp %s %s", path, backupPath))
	return err
}

func ListDirectory(client *SSHClient, path string) ([]string, error) {
	output, err := client.Run(fmt.Sprintf("ls -1 %s 2>/dev/null", path))
	if err != nil {
		return nil, err
	}

	lines := strings.Split(strings.TrimSpace(output), "\n")
	var files []string
	for _, line := range lines {
		if line != "" {
			files = append(files, line)
		}
	}
	return files, nil
}

func RestartFreeRADIUS(client *SSHClient) (string, error) {
	output, err := client.Run("sudo systemctl restart freeradius 2>&1 || sudo systemctl restart radiusd 2>&1")
	if err != nil {
		output2, _ := client.Run("sudo service freeradius restart 2>&1")
		return output2, nil
	}
	return output, nil
}

func GetServiceStatus(client *SSHClient) (map[string]interface{}, error) {
	output, _ := client.Run("systemctl is-active freeradius 2>/dev/null || systemctl is-active radiusd 2>/dev/null")
	active := strings.TrimSpace(output) == "active"

	uptime := ""
	if active {
		uptime, _ = client.Run("systemctl show freeradius --property=ActiveEnterTimestamp 2>/dev/null | cut -d'=' -f2")
		uptime = strings.TrimSpace(uptime)
	}

	return map[string]interface{}{
		"active": active,
		"uptime": uptime,
	}, nil
}

func GetProcessResources(client *SSHClient) (map[string]interface{}, error) {
	output, err := client.Run("ps aux | grep -E 'freeradius|radiusd' | grep -v grep | head -1 | awk '{print $2,$3,$4,$5,$6}'")
	if err != nil || strings.TrimSpace(output) == "" {
		return map[string]interface{}{
			"running": false,
		}, nil
	}

	parts := strings.Fields(strings.TrimSpace(output))
	if len(parts) < 5 {
		return map[string]interface{}{
			"running": false,
		}, nil
	}

	memTotalOut, _ := client.Run("free -m | awk '/^Mem:/ {print $2}'")
	memTotal := strings.TrimSpace(memTotalOut)

	cpuCoresOut, _ := client.Run("nproc")
	cpuCores := strings.TrimSpace(cpuCoresOut)

	return map[string]interface{}{
		"running":    true,
		"pid":        parts[0],
		"cpu":        parts[1],
		"mem":        parts[2],
		"vsz":        parts[3],
		"rss":        parts[4],
		"mem_total":  memTotal,
		"cpu_cores":  cpuCores,
	}, nil
}

