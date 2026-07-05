"""全局配置 —— 通过环境变量或 .env 文件读取。"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # 服务配置
    APP_NAME: str = "Fund Insight Hub API"
    API_PREFIX: str = "/api"
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # CORS —— 允许前端（Next.js dev server）跨域访问
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ]

    # yingmi-skill CLI 配置
    # apiKey 优先用 yingmi-skill-cli 已初始化的 ~/.yingmi-skill-cli/config.json
    # 这里仅作为可选覆盖（若设置则通过环境变量传给 CLI）
    YINGMI_API_KEY: str | None = None
    YINGMI_CLI_BIN: str = "yingmi-skill-cli"  # CLI 可执行文件名（需在 PATH 中）
    YINGMI_CLI_TIMEOUT: int = 60  # MCP 调用超时（秒）

    # MySQL 配置
    MYSQL_HOST: str = "127.0.0.1"
    MYSQL_PORT: int = 3306
    MYSQL_USER: str = "root"
    MYSQL_PASSWORD: str = ""
    MYSQL_DATABASE: str = "fund_insight_hub"
    MYSQL_POOL_SIZE: int = 5
    # 可选：Unix socket 路径（设置后优先走 socket，宝塔环境禁用 TCP 时使用）
    MYSQL_UNIX_SOCKET: str | None = None

    # JWT / 用户系统
    JWT_SECRET: str = "fi-secret-change-me"
    JWT_EXPIRE_HOURS: int = 24 * 7  # token 有效期（小时），默认 7 天

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
