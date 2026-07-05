"""用户认证服务：密码哈希 + JWT token 生成/校验。

依赖：
- bcrypt：密码哈希
- pyjwt：JWT 签发与解析

核心函数：
- hash_password(pw)            对明文密码做 bcrypt 哈希，返回可存储的字符串
- verify_password(pw, hash)    校验明文密码是否匹配哈希
- create_token(user_id, username)  签发 JWT
- decode_token(token)          解析 JWT，失败返回 None
"""
from __future__ import annotations

import time
from typing import Any

import bcrypt
import jwt

from app.core.config import settings

# JWT 算法
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    """对明文密码做 bcrypt 哈希，返回可存储的字符串。"""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    """校验明文密码是否与已存储的哈希匹配。"""
    if not password_hash:
        return False
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def create_token(user_id: int, username: str) -> str:
    """生成 JWT token。

    payload 包含：user_id / username / exp（过期时间戳）。
    过期时间由 settings.JWT_EXPIRE_HOURS 控制（默认 7 天）。
    """
    now = int(time.time())
    payload: dict[str, Any] = {
        "user_id": user_id,
        "username": username,
        "iat": now,
        "exp": now + settings.JWT_EXPIRE_HOURS * 3600,
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=ALGORITHM)


def decode_token(token: str) -> dict | None:
    """解析 JWT token。

    成功返回 payload 字典；任何异常（过期、签名错误、格式错误）均返回 None。
    """
    if not token:
        return None
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None


# ─── user 表异步访问（路由层用） ─────────────────────────
async def get_user_by_username(username: str) -> dict | None:
    """按用户名查询用户。"""
    from app.core.db import async_query_one
    return await async_query_one(
        "SELECT id, username, password_hash, created_at FROM user WHERE username=%s LIMIT 1",
        (username,),
    )


async def get_user_by_id(user_id: int) -> dict | None:
    """按主键查询用户。"""
    from app.core.db import async_query_one
    return await async_query_one(
        "SELECT id, username, created_at FROM user WHERE id=%s LIMIT 1",
        (user_id,),
    )


async def create_user(username: str, password_hash: str) -> dict:
    """插入新用户并返回 {id, username}。

    使用 aiomysql 直接拿到自增 id（async_query_one 不支持 lastrowid 回传）。
    """
    import aiomysql
    from app.core.db import get_async_pool

    pool = await get_async_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "INSERT INTO user (username, password_hash) VALUES (%s, %s)",
                (username, password_hash),
            )
            new_id = cur.lastrowid
    return {"id": new_id, "username": username}
