package config

import "os"

type Config struct {
	Port          string
	DatabaseURL   string
	AdminPasscode string
	NPMHashSalt   string
	AllowedOrigin string
}

func Load() Config {
	return Config{
		Port:          getEnv("PORT", "8090"),
		DatabaseURL:   getEnv("DATABASE_URL", "postgres://dpm_user:dpm_secret_2026@127.0.0.1:5432/aspirasi_dpm?sslmode=disable"),
		AdminPasscode: getEnv("ADMIN_PASSCODE", "dpm2026"),
		NPMHashSalt:   getEnv("NPM_HASH_SALT", "dpm-bem-civic-2026-salt"),
		AllowedOrigin: getEnv("ALLOWED_ORIGIN", "*"),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
