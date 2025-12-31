package main

import (
	"log"
	"os"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/joho/godotenv"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"skyforge/internal/auth"
	"skyforge/internal/handlers"
	"skyforge/internal/middleware"
	"skyforge/internal/models"
)

var DB *gorm.DB

func main() {
	godotenv.Load()

	var err error
	DB, err = gorm.Open(sqlite.Open("skyforge.db"), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect database:", err)
	}

	DB.AutoMigrate(&models.User{}, &models.Settings{}, &models.AuditLog{})

	auth.InitDB(DB)
	handlers.InitDB(DB)

	createDefaultAdmin()

	app := fiber.New(fiber.Config{
		AppName: "SkyForge v1.0.0",
	})

	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     getEnv("CORS_ORIGINS", "http://localhost:3000"),
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization",
		AllowMethods:     "GET, POST, PUT, DELETE, OPTIONS",
		AllowCredentials: true,
	}))

	app.Get("/", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"message": "SkyForge API", "status": "online"})
	})

	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"service": "skyforge", "status": "ok"})
	})

	authRoutes := app.Group("/api/auth")
	authRoutes.Post("/login", handlers.Login)
	authRoutes.Get("/validate", middleware.Protected(), handlers.ValidateToken)

	api := app.Group("/api", middleware.Protected())

	api.Get("/settings", handlers.GetSettings)
	api.Put("/settings", handlers.UpdateSettings)
	api.Post("/settings/test", handlers.TestConnection)

	api.Get("/config/mods", handlers.ListMods)
	api.Get("/config/mods/:name", handlers.GetMod)
	api.Put("/config/mods/:name", handlers.UpdateMod)
	api.Get("/config/sites", handlers.ListSites)
	api.Get("/config/sites/:name", handlers.GetSite)
	api.Put("/config/sites/:name", handlers.UpdateSite)

	api.Get("/config/:type", handlers.GetConfig)
	api.Put("/config/:type", handlers.UpdateConfig)

	api.Post("/service/restart", handlers.RestartService)
	api.Get("/service/status", handlers.GetServiceStatus)
	api.Get("/service/resources", handlers.GetResources)
	api.Get("/service/logs", handlers.GetLogs)

	api.Get("/tools/backups", handlers.ListBackups)
	api.Post("/tools/backups/restore", handlers.RestoreBackup)
	api.Post("/tools/radtest", handlers.RunRadtest)
	api.Post("/tools/debug", handlers.RunDebug)
	api.Get("/tools/nas-clients", handlers.ListNASClients)
	api.Post("/tools/nas-clients", handlers.AddNASClient)
	api.Delete("/tools/nas-clients/:name", handlers.DeleteNASClient)
	api.Get("/tools/dictionary", handlers.GetDictionary)

	api.Get("/audit-logs", handlers.GetAuditLogs)

	port := getEnv("APP_PORT", "8889")
	log.Printf("SkyForge starting on port %s", port)
	log.Fatal(app.Listen(":" + port))
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func createDefaultAdmin() {
	var count int64
	DB.Model(&models.User{}).Count(&count)
	if count == 0 {
		hashedPw, _ := auth.HashPassword("admin123")
		admin := models.User{
			Username: "admin",
			Password: hashedPw,
			Role:     "admin",
		}
		DB.Create(&admin)
		log.Println("Default admin created: admin / admin123")
	}
}
