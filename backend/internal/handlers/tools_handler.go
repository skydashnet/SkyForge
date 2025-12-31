package handlers

import (
	"fmt"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/gofiber/fiber/v2"

	"skyforge/internal/models"
	"skyforge/internal/radius"
)

func GetLogs(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	output, _ := client.Run("journalctl -u freeradius -n 100 --no-pager 2>/dev/null || journalctl -u radiusd -n 100 --no-pager 2>/dev/null")
	return c.JSON(fiber.Map{"status": "success", "data": output})
}

func RunRadtest(c *fiber.Ctx) error {
	var req struct {
		Username string `json:"username"`
		Password string `json:"password"`
		NasIP    string `json:"nas_ip"`
		NasPort  string `json:"nas_port"`
		Secret   string `json:"secret"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Invalid request"})
	}

	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	cmd := fmt.Sprintf("radtest %s %s %s:%s %s 2>&1", req.Username, req.Password, req.NasIP, req.NasPort, req.Secret)
	output, _ := client.Run(cmd)

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "RADTEST", "tools", fmt.Sprintf("Tested user: %s", req.Username))

	return c.JSON(fiber.Map{"status": "success", "data": output})
}

func RunDebug(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	client.Run("sudo systemctl stop freeradius 2>/dev/null; sudo systemctl stop radiusd 2>/dev/null")
	output, _ := client.Run("timeout 5 sudo radiusd -X 2>&1 || timeout 5 sudo freeradius -X 2>&1")
	client.Run("sudo systemctl start freeradius 2>/dev/null; sudo systemctl start radiusd 2>/dev/null")

	return c.JSON(fiber.Map{"status": "success", "data": output})
}

func ListBackups(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	output, _ := client.Run(fmt.Sprintf("find %s -name '*.backup.*' -type f -exec ls -lh {} \\; 2>/dev/null | head -50", settings.RadiusConfigPath))
	
	var backups []map[string]string
	lines := strings.Split(strings.TrimSpace(output), "\n")
	for _, line := range lines {
		if line == "" {
			continue
		}
		parts := strings.Fields(line)
		if len(parts) >= 9 {
			path := parts[len(parts)-1]
			name := filepath.Base(path)
			backups = append(backups, map[string]string{
				"name": name,
				"path": path,
				"size": parts[4],
				"date": strings.Join(parts[5:8], " "),
			})
		}
	}

	return c.JSON(fiber.Map{"status": "success", "data": backups})
}

func RestoreBackup(c *fiber.Ctx) error {
	var req struct {
		Path string `json:"path"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Invalid request"})
	}

	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	re := regexp.MustCompile(`(.+)\.backup\.\d+_\d+`)
	matches := re.FindStringSubmatch(req.Path)
	if len(matches) < 2 {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Invalid backup path"})
	}
	originalPath := matches[1]

	_, err = client.Run(fmt.Sprintf("sudo cp %s %s", req.Path, originalPath))
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": "Restore failed"})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "RESTORE", "backup", fmt.Sprintf("Restored: %s", req.Path))

	return c.JSON(fiber.Map{"status": "success", "message": "Backup restored"})
}

func ListNASClients(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	content, err := radius.ReadFile(client, filepath.Join(settings.RadiusConfigPath, "clients.conf"))
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	clients := parseClientsConf(content)
	return c.JSON(fiber.Map{"status": "success", "data": clients})
}

func parseClientsConf(content string) []map[string]string {
	var clients []map[string]string
	re := regexp.MustCompile(`client\s+(\S+)\s*\{([^}]+)\}`)
	matches := re.FindAllStringSubmatch(content, -1)
	
	for _, m := range matches {
		if len(m) < 3 {
			continue
		}
		name := m[1]
		block := m[2]
		
		client := map[string]string{"name": name}
		
		ipRe := regexp.MustCompile(`ipaddr\s*=\s*(\S+)`)
		if ipMatch := ipRe.FindStringSubmatch(block); len(ipMatch) > 1 {
			client["ip"] = ipMatch[1]
		}
		
		secretRe := regexp.MustCompile(`secret\s*=\s*(\S+)`)
		if secretMatch := secretRe.FindStringSubmatch(block); len(secretMatch) > 1 {
			client["secret"] = secretMatch[1]
		}
		
		shortnameRe := regexp.MustCompile(`shortname\s*=\s*(\S+)`)
		if shortnameMatch := shortnameRe.FindStringSubmatch(block); len(shortnameMatch) > 1 {
			client["shortname"] = shortnameMatch[1]
		}

		clients = append(clients, client)
	}
	
	return clients
}

func AddNASClient(c *fiber.Ctx) error {
	var req struct {
		Name      string `json:"name"`
		IP        string `json:"ip"`
		Secret    string `json:"secret"`
		Shortname string `json:"shortname"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Invalid request"})
	}

	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	clientsPath := filepath.Join(settings.RadiusConfigPath, "clients.conf")
	content, _ := radius.ReadFile(client, clientsPath)

	shortname := req.Shortname
	if shortname == "" {
		shortname = req.Name
	}

	newClient := fmt.Sprintf(`

client %s {
	ipaddr = %s
	secret = %s
	shortname = %s
}
`, req.Name, req.IP, req.Secret, shortname)

	content = content + newClient

	if settings.AutoBackup {
		radius.BackupFile(client, clientsPath)
	}

	if err := radius.WriteFile(client, clientsPath, content); err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "ADD", "nas-client:"+req.Name, fmt.Sprintf("Added NAS client: %s (%s)", req.Name, req.IP))

	return c.JSON(fiber.Map{"status": "success", "message": "Client added"})
}

func DeleteNASClient(c *fiber.Ctx) error {
	name := c.Params("name")

	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	clientsPath := filepath.Join(settings.RadiusConfigPath, "clients.conf")
	content, _ := radius.ReadFile(client, clientsPath)

	re := regexp.MustCompile(fmt.Sprintf(`\n*client\s+%s\s*\{[^}]+\}\n*`, regexp.QuoteMeta(name)))
	newContent := re.ReplaceAllString(content, "\n")

	if settings.AutoBackup {
		radius.BackupFile(client, clientsPath)
	}

	if err := radius.WriteFile(client, clientsPath, newContent); err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "DELETE", "nas-client:"+name, fmt.Sprintf("Deleted NAS client: %s", name))

	return c.JSON(fiber.Map{"status": "success", "message": "Client deleted"})
}

func GetDictionary(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	output, _ := client.Run("cat /usr/share/freeradius/dictionary 2>/dev/null | grep '^ATTRIBUTE' | head -200")
	
	var attrs []map[string]string
	lines := strings.Split(output, "\n")
	for _, line := range lines {
		parts := strings.Fields(line)
		if len(parts) >= 4 && parts[0] == "ATTRIBUTE" {
			attrs = append(attrs, map[string]string{
				"name":  parts[1],
				"value": parts[2],
				"type":  parts[3],
			})
		}
	}

	return c.JSON(fiber.Map{"status": "success", "data": attrs})
}
