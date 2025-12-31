package handlers

import (
	"time"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"

	"skyforge/internal/auth"
	"skyforge/internal/models"
	"skyforge/internal/radius"
)

var DB *gorm.DB

func InitDB(db *gorm.DB) {
	DB = db
}

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func Login(c *fiber.Ctx) error {
	var req LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Invalid request"})
	}

	var user models.User
	if err := DB.Where("username = ?", req.Username).First(&user).Error; err != nil {
		return c.Status(401).JSON(fiber.Map{"status": "error", "message": "Invalid credentials"})
	}

	if !auth.CheckPassword(req.Password, user.Password) {
		return c.Status(401).JSON(fiber.Map{"status": "error", "message": "Invalid credentials"})
	}

	token, err := auth.GenerateToken(&user)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": "Failed to generate token"})
	}

	logAudit(c, user.ID, user.Username, "LOGIN", "auth", "User logged in")

	return c.JSON(fiber.Map{
		"status": "success",
		"data": fiber.Map{
			"token": token,
			"user": fiber.Map{
				"id":       user.ID,
				"username": user.Username,
				"role":     user.Role,
			},
		},
	})
}

func ValidateToken(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"status": "success",
		"data": fiber.Map{
			"user_id":  c.Locals("user_id"),
			"username": c.Locals("username"),
			"role":     c.Locals("role"),
		},
	})
}

func GetSettings(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		settings = models.Settings{
			RadiusPort:       22,
			RadiusAuthMethod: "password",
			RadiusConfigPath: "/etc/freeradius/3.0",
			AutoBackup:       true,
		}
	}

	settings.RadiusPassword = ""

	return c.JSON(fiber.Map{"status": "success", "data": settings})
}

func UpdateSettings(c *fiber.Ctx) error {
	var req models.Settings
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "Invalid request"})
	}

	var existing models.Settings
	if err := DB.First(&existing).Error; err != nil {
		if err := DB.Create(&req).Error; err != nil {
			return c.Status(500).JSON(fiber.Map{"status": "error", "message": "Failed to save settings"})
		}
	} else {
		if req.RadiusPassword == "" {
			req.RadiusPassword = existing.RadiusPassword
		}
		req.ID = existing.ID
		if err := DB.Save(&req).Error; err != nil {
			return c.Status(500).JSON(fiber.Map{"status": "error", "message": "Failed to update settings"})
		}
	}

	username := c.Locals("username").(string)
	userID := uint(c.Locals("user_id").(float64))
	logAudit(c, userID, username, "UPDATE", "settings", "Settings updated")

	return c.JSON(fiber.Map{"status": "success", "message": "Settings saved"})
}

func TestConnection(c *fiber.Ctx) error {
	var settings models.Settings
	if err := DB.First(&settings).Error; err != nil {
		return c.Status(400).JSON(fiber.Map{"status": "error", "message": "No settings configured"})
	}

	client, err := radius.Connect(&settings)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"status": "error", "message": err.Error()})
	}
	defer client.Close()

	version, err := radius.GetFreeRADIUSVersion(client)
	if err != nil {
		return c.JSON(fiber.Map{
			"status":  "success",
			"message": "SSH connected, but could not detect FreeRADIUS",
			"data":    fiber.Map{"connected": true, "freeradius": false},
		})
	}

	return c.JSON(fiber.Map{
		"status":  "success",
		"message": "Connection successful",
		"data": fiber.Map{
			"connected":  true,
			"freeradius": true,
			"version":    version,
		},
	})
}

func GetAuditLogs(c *fiber.Ctx) error {
	var logs []models.AuditLog
	DB.Order("created_at desc").Limit(100).Find(&logs)
	return c.JSON(fiber.Map{"status": "success", "data": logs})
}

func logAudit(c *fiber.Ctx, userID uint, username, action, target, details string) {
	log := models.AuditLog{
		UserID:    userID,
		Username:  username,
		Action:    action,
		Target:    target,
		Details:   details,
		IP:        c.IP(),
		Timestamp: time.Now(),
	}
	DB.Create(&log)
}
