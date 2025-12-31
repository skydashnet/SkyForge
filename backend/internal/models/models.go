package models

import (
	"time"

	"gorm.io/gorm"
)

type User struct {
	gorm.Model
	Username string `json:"username" gorm:"unique;not null"`
	Password string `json:"-"`
	Role     string `json:"role" gorm:"default:admin"`
}

type Settings struct {
	gorm.Model
	RadiusHost       string `json:"radius_host"`
	RadiusPort       int    `json:"radius_port" gorm:"default:22"`
	RadiusUser       string `json:"radius_user"`
	RadiusAuthMethod string `json:"radius_auth_method" gorm:"default:password"`
	RadiusPassword   string `json:"radius_password,omitempty"`
	RadiusKeyPath    string `json:"radius_key_path,omitempty"`
	RadiusConfigPath string `json:"radius_config_path" gorm:"default:/etc/freeradius/3.0"`
	AutoBackup       bool   `json:"auto_backup" gorm:"default:true"`
}

type AuditLog struct {
	gorm.Model
	UserID    uint      `json:"user_id"`
	Username  string    `json:"username"`
	Action    string    `json:"action"`
	Target    string    `json:"target"`
	Details   string    `json:"details"`
	IP        string    `json:"ip"`
	Timestamp time.Time `json:"timestamp"`
}
