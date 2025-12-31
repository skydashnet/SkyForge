package middleware

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	"skyforge/internal/auth"
)

func Protected() fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" {
			return c.Status(401).JSON(fiber.Map{
				"status":  "error",
				"message": "Missing authorization header",
			})
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		if tokenString == authHeader {
			return c.Status(401).JSON(fiber.Map{
				"status":  "error",
				"message": "Invalid authorization format",
			})
		}

		claims, err := auth.ValidateToken(tokenString)
		if err != nil {
			return c.Status(401).JSON(fiber.Map{
				"status":  "error",
				"message": "Invalid or expired token",
			})
		}

		c.Locals("user_id", (*claims)["user_id"])
		c.Locals("username", (*claims)["username"])
		c.Locals("role", (*claims)["role"])

		return c.Next()
	}
}
