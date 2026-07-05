"""初始化用户系统相关表。

创建以下 3 张表（utf8mb4）：
- user            用户表（用户名 + 密码哈希）
- user_portfolio  用户持仓表（按 user_id 隔离）
- report_history  AI 报告历史表（按 user_id 隔离）

可直接 `python scripts/init_user_tables.py` 运行。
运行后会打印每张表的当前行数。
"""
from __future__ import annotations

import sys
from pathlib import Path

# 让脚本能直接 import 到 app 包（无论从哪个 cwd 运行）
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pymysql  # noqa: E402
from pymysql.cursors import DictCursor  # noqa: E402

from app.core.config import settings  # noqa: E402


# ─── 建表 SQL ─────────────────────────────────────────────
DDL_STATEMENTS = [
    """
    CREATE TABLE IF NOT EXISTS user (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(64) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS user_portfolio (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT NOT NULL,
      code VARCHAR(32) NOT NULL,
      name VARCHAR(128) NOT NULL DEFAULT '',
      amount DECIMAL(18,2) NOT NULL DEFAULT 0,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uk_user_code (user_id, code),
      INDEX idx_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS report_history (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT NOT NULL,
      title VARCHAR(255) NOT NULL DEFAULT '',
      summary TEXT,
      report_json LONGTEXT NOT NULL,
      holdings_json LONGTEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_time (user_id, created_at DESC)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
]

TABLES = ["user", "user_portfolio", "report_history"]


def main() -> int:
    """执行建表并打印每张表的行数。"""
    print("=" * 60)
    print("初始化用户系统表")
    print(f"  数据库: {settings.MYSQL_HOST}:{settings.MYSQL_PORT}/{settings.MYSQL_DATABASE}")
    print(f"  用户:   {settings.MYSQL_USER}")
    print("=" * 60)

    conn = pymysql.connect(
        host=settings.MYSQL_HOST,
        port=settings.MYSQL_PORT,
        user=settings.MYSQL_USER,
        password=settings.MYSQL_PASSWORD,
        database=settings.MYSQL_DATABASE,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=True,
    )
    try:
        with conn.cursor() as cur:
            for ddl in DDL_STATEMENTS:
                cur.execute(ddl)
            conn.commit()

            # 打印每张表行数
            print("\n[建表完成] 各表当前行数：")
            for tbl in TABLES:
                cur.execute(f"SELECT COUNT(*) AS cnt FROM {tbl}")
                row = cur.fetchone()
                cnt = row["cnt"] if row else 0
                print(f"  - {tbl:<16} {cnt} 行")
    finally:
        conn.close()

    print("\n✅ 全部完成")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
