package handlers

import (
	"fmt"
	"path/filepath"

	"github.com/gofiber/fiber/v2"

	"skyforge/internal/models"
	"skyforge/internal/radius"
)

func GetConfig(c *fiber.Ctx) error {
	configType := c.Params("type")

	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	var filePath string
	switch configType {
	case "radiusd":
		filePath = filepath.Join(settings.RadiusConfigPath, "radiusd.conf")
	case "clients":
		filePath = filepath.Join(settings.RadiusConfigPath, "clients.conf")
	case "users":
		filePath = filepath.Join(settings.RadiusConfigPath, "users")
	default:
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Unknown config type"})
	}

	content, err := radius.ReadFile(client, filePath)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{
		"status": "success",
		"data": fiber.Map{
			"path":    filePath,
			"content": content,
		},
	})
}

func UpdateConfig(c *fiber.Ctx) error {
	configType := c.Params("type")

	var req struct {
		Content string `json:"content"`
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

	var filePath string
	switch configType {
	case "radiusd":
		filePath = filepath.Join(settings.RadiusConfigPath, "radiusd.conf")
	case "clients":
		filePath = filepath.Join(settings.RadiusConfigPath, "clients.conf")
	case "users":
		filePath = filepath.Join(settings.RadiusConfigPath, "users")
	default:
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Unknown config type"})
	}

	if settings.AutoBackup {
		radius.BackupFile(client, filePath)
	}

	if err := radius.WriteFile(client, filePath, req.Content); err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "UPDATE", configType, fmt.Sprintf("Updated %s", filePath))

	return c.JSON(fiber.Map{"status": "success", "message": "Config updated"})
}

func ListMods(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	modsPath := filepath.Join(settings.RadiusConfigPath, "mods-enabled")
	files, err := radius.ListDirectory(client, modsPath)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{"status": "success", "data": files})
}

func GetMod(c *fiber.Ctx) error {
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

	filePath := filepath.Join(settings.RadiusConfigPath, "mods-enabled", name)
	content, err := radius.ReadFile(client, filePath)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{
		"status": "success",
		"data": fiber.Map{
			"name":    name,
			"path":    filePath,
			"content": content,
		},
	})
}

func UpdateMod(c *fiber.Ctx) error {
	name := c.Params("name")

	var req struct {
		Content string `json:"content"`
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

	filePath := filepath.Join(settings.RadiusConfigPath, "mods-enabled", name)

	if settings.AutoBackup {
		radius.BackupFile(client, filePath)
	}

	if err := radius.WriteFile(client, filePath, req.Content); err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "UPDATE", "mod:"+name, fmt.Sprintf("Updated mod %s", name))

	return c.JSON(fiber.Map{"status": "success", "message": "Mod config updated"})
}

func ListSites(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	sitesPath := filepath.Join(settings.RadiusConfigPath, "sites-enabled")
	files, err := radius.ListDirectory(client, sitesPath)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{"status": "success", "data": files})
}

func GetSite(c *fiber.Ctx) error {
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

	filePath := filepath.Join(settings.RadiusConfigPath, "sites-enabled", name)
	content, err := radius.ReadFile(client, filePath)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{
		"status": "success",
		"data": fiber.Map{
			"name":    name,
			"path":    filePath,
			"content": content,
		},
	})
}

func UpdateSite(c *fiber.Ctx) error {
	name := c.Params("name")

	var req struct {
		Content string `json:"content"`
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

	filePath := filepath.Join(settings.RadiusConfigPath, "sites-enabled", name)

	if settings.AutoBackup {
		radius.BackupFile(client, filePath)
	}

	if err := radius.WriteFile(client, filePath, req.Content); err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "UPDATE", "site:"+name, fmt.Sprintf("Updated site %s", name))

	return c.JSON(fiber.Map{"status": "success", "message": "Site config updated"})
}

func RestartService(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	output, err := radius.RestartFreeRADIUS(client)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error(), "output": output})
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "RESTART", "service", "FreeRADIUS service restarted")

	return c.JSON(fiber.Map{"status": "success", "message": "Service restarted", "output": output})
}

func GetServiceStatus(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	status, err := radius.GetServiceStatus(client)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{"status": "success", "data": status})
}

func GetResources(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Settings not configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	resources, err := radius.GetProcessResources(client)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}

	return c.JSON(fiber.Map{"status": "success", "data": resources})
}
