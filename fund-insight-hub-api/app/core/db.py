"""MySQL 数据库访问层。

使用同步 PyMySQL（同步脚本用）+ 提供 async helper（FastAPI 用）。
"""
from __future__ import annotations

import logging
from contextlib import contextmanager
from typing import Any, Iterator

import pymysql
from pymysql.cursors import DictCursor

from app.core.config import settings

logger = logging.getLogger(__name__)


def _conn_kwargs() -> dict:
    return dict(
        host=settings.MYSQL_HOST,
        port=settings.MYSQL_PORT,
        user=settings.MYSQL_USER,
        password=settings.MYSQL_PASSWORD,
        database=settings.MYSQL_DATABASE,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=True,
    )


@contextmanager
def get_conn() -> Iterator[pymysql.connections.Connection]:
    """同步连接上下文管理器（用于脚本和同步路由）。"""
    conn = pymysql.connect(**_conn_kwargs())
    try:
        yield conn
    finally:
        conn.close()


def query_all(sql: str, args: tuple | None = None) -> list[dict]:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, args or ())
            return list(cur.fetchall())


def query_one(sql: str, args: tuple | None = None) -> dict | None:
    rows = query_all(sql, args)
    return rows[0] if rows else None


def execute(sql: str, args: tuple | list | None = None) -> int:
    """执行单条语句，返回 affected rows。"""
    with get_conn() as conn:
        with conn.cursor() as cur:
            return cur.execute(sql, args or ())


def executemany(sql: str, args: list[tuple]) -> int:
    """批量执行，返回 affected rows 总数。"""
    if not args:
        return 0
    with get_conn() as conn:
        with conn.cursor() as cur:
            return cur.executemany(sql, args)


# ─── async 版本（FastAPI 路由用，避免阻塞事件循环） ────────────
_async_pool: Any = None


async def get_async_pool() -> Any:
    """懒加载 aiomysql 连接池。"""
    global _async_pool
    if _async_pool is None:
        import aiomysql
        _async_pool = await aiomysql.create_pool(
            host=settings.MYSQL_HOST,
            port=settings.MYSQL_PORT,
            user=settings.MYSQL_USER,
            password=settings.MYSQL_PASSWORD,
            db=settings.MYSQL_DATABASE,
            charset="utf8mb4",
            minsize=1,
            maxsize=settings.MYSQL_POOL_SIZE,
            autocommit=True,
        )
    return _async_pool


async def async_query_all(sql: str, args: tuple | None = None) -> list[dict]:
    import aiomysql
    pool = await get_async_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(sql, args or ())
            return await cur.fetchall()


async def async_query_one(sql: str, args: tuple | None = None) -> dict | None:
    rows = await async_query_all(sql, args)
    return rows[0] if rows else None
