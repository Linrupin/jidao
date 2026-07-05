"""用户认证路由：注册 / 登录 / 当前用户信息。

前缀 /api/auth：
- POST /api/auth/register  注册并自动签发 token
- POST /api/auth/login     登录
- GET  /api/auth/me        获取当前登录用户（需 Bearer）
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.deps import get_current_user
from app.schemas.models import ApiResponse
from app.services.auth import (
    create_token,
    create_user,
    get_user_by_username,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])


# ─── 请求模型 ─────────────────────────────────────────────
class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=32, description="用户名 3-32 字符")
    password: str = Field(..., min_length=6, max_length=128, description="密码至少 6 位")


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=32)
    password: str = Field(..., min_length=1, max_length=128)


# ─── 路由 ─────────────────────────────────────────────────
@router.post("/register", summary="注册新用户")
async def register(req: RegisterRequest) -> ApiResponse:
    """注册新用户：
    - 用户名重复返回 400「用户名已存在」
    - 注册成功后自动签发 token
    """
    # 用户名重复检查
    existing = await get_user_by_username(req.username)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="用户名已存在",
        )

    # 插入用户
    pw_hash = hash_password(req.password)
    user = await create_user(req.username, pw_hash)

    token = create_token(user["id"], user["username"])
    return ApiResponse(
        data={
            "token": token,
            "user": {"id": user["id"], "username": user["username"]},
        }
    )


@router.post("/login", summary="用户登录")
async def login(req: LoginRequest) -> ApiResponse:
    """用户登录：
    - 用户不存在或密码错误统一返回 401「用户名或密码错误」
    """
    user = await get_user_by_username(req.username)
    if not user or not verify_password(req.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误",
        )

    token = create_token(user["id"], user["username"])
    return ApiResponse(
        data={
            "token": token,
            "user": {"id": user["id"], "username": user["username"]},
        }
    )


@router.get("/me", summary="获取当前登录用户")
async def me(current: dict = Depends(get_current_user)) -> ApiResponse:
    """需 Bearer token，返回 {id, username}。"""
    return ApiResponse(data={"id": current["id"], "username": current["username"]})
