"""FastAPI 依赖：从请求头解析当前登录用户。

依赖：
- get_current_user   必须登录，否则抛 HTTPException(401)
- get_optional_user  可选登录；未登录或 token 无效返回 None
"""
from __future__ import annotations

from fastapi import HTTPException, Request, status

from app.services.auth import decode_token


def _extract_token(request: Request) -> str | None:
    """从 Authorization 头解析 Bearer token。"""
    auth = request.headers.get("Authorization")
    if not auth:
        return None
    parts = auth.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    return parts[1].strip() or None


async def get_current_user(request: Request) -> dict:
    """必须登录的依赖。

    成功返回 {id, username}；失败抛 401。
    """
    token = _extract_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未提供有效的认证信息",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="认证已过期或无效",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("user_id")
    username = payload.get("username")
    if not user_id or not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="认证信息不完整",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {"id": int(user_id), "username": str(username)}


async def get_optional_user(request: Request) -> dict | None:
    """可选登录依赖。

    - 没 token 或 token 无效：返回 None（不抛异常）
    - 登录有效：返回 {id, username}

    适用于允许匿名但登录后会保存历史的接口（如 /report/generate）。
    """
    token = _extract_token(request)
    if not token:
        return None
    payload = decode_token(token)
    if not payload:
        return None
    user_id = payload.get("user_id")
    username = payload.get("username")
    if not user_id or not username:
        return None
    return {"id": int(user_id), "username": str(username)}
