// 统一 API 客户端 —— 所有请求走 FastAPI 后端（http://localhost:8001/api）
// 后端从 MySQL 读取爬虫同步的真实数据（天天基金/东方财富/新浪财经）

import type { PortfolioDiagnosis } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8001/api';

/** 通用请求封装 */
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const resp = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!resp.ok) {
    throw new Error(`API ${resp.status}: ${resp.statusText}`);
  }
  const json = await resp.json();
  // 后端统一返回 { code, message, data }
  if (json.code !== 0) {
    throw new Error(json.message || 'API 返回错误');
  }
  return json.data as T;
}

// ─── 类型定义（与后端返回对齐）───
export interface FundItem {
  code: string;
  name: string;
  type: string;
  typeName: string;
  risk5Level: number | null;
  nav: number | null;
  navDate: string | null;
  dailyReturn: number | null;
  oneYearReturn: number | null;
  setupReturn: number | null;
  netAsset: string | null;
  sharpe: number | null;
  volatility: number | null;
  maxDrawdown: number | null;
  rankPct: number | null;
  url: string | null;
  keywords: string | null;
}

export interface FundSearchResult {
  total: number;
  page: number;
  size: number;
  items: FundItem[];
}

export interface NewsItem {
  id: number;
  title: string;
  summary: string | null;
  source: string | null;
  url: string | null;
  publishTime: string | null;
  category: string | null;
}

export interface NewsSearchResult {
  total: number;
  page: number;
  size: number;
  items: NewsItem[];
}

export interface NewsCategory {
  name: string;
  count: number;
}

export interface MarketIndex {
  code: string;
  name: string;
  price: number | null;
  openPrice: number | null;
  preClose: number | null;
  high: number | null;
  low: number | null;
  changePct: number | null;
  volume: number | null;
  amount: number | null;
  tradeDate: string | null;
  tradeTime: string | null;
}

// ─── API 方法 ───

/** 基金搜索（分页/筛选/排序） */
export async function searchFunds(params: {
  keyword?: string;
  type?: string;
  risk?: string;
  retMin?: number;
  retMax?: number;
  sort?: string;
  order?: string;
  page?: number;
  size?: number;
} = {}): Promise<FundSearchResult> {
  const qs = new URLSearchParams();
  if (params.keyword) qs.set('keyword', params.keyword);
  if (params.type && params.type !== 'all') qs.set('type', params.type);
  if (params.risk && params.risk !== 'all') {
    // 前端 low/mlow/mid/mhigh/high → 数字
    const riskMap: Record<string, string> = { low: '1', mlow: '2', mid: '3', mhigh: '4', high: '5' };
    qs.set('risk', riskMap[params.risk] || params.risk);
  }
  if (params.retMin !== undefined) qs.set('retMin', String(params.retMin));
  if (params.retMax !== undefined) qs.set('retMax', String(params.retMax));
  if (params.sort) qs.set('sort', params.sort);
  if (params.order) qs.set('order', params.order);
  qs.set('page', String(params.page || 1));
  qs.set('size', String(params.size || 20));
  return request<FundSearchResult>(`/funds/search?${qs}`);
}

/** 热门基金 */
export async function getPopularFunds(limit = 10): Promise<{ items: FundItem[] }> {
  return request(`/funds/popular?limit=${limit}`);
}

/** 资讯搜索 */
export async function searchNews(params: {
  keyword?: string;
  category?: string;
  page?: number;
  size?: number;
} = {}): Promise<NewsSearchResult> {
  const qs = new URLSearchParams();
  if (params.keyword) qs.set('keyword', params.keyword);
  if (params.category && params.category !== '全部') qs.set('category', params.category);
  qs.set('page', String(params.page || 1));
  qs.set('size', String(params.size || 20));
  return request<NewsSearchResult>(`/news/search?${qs}`);
}

/** 资讯分类 */
export async function getNewsCategories(): Promise<NewsCategory[]> {
  return request<NewsCategory[]>(`/news/categories`);
}

/** 市场行情 */
export async function getMarketQuotations(): Promise<{ items: MarketIndex[] }> {
  return request(`/market/quotations`);
}

// ─── 组合诊断（报告页，走 yingmi MCP 实时）───
export async function diagnosePortfolio(fundCodes: string[]) {
  return request(`/portfolio/diagnose`, {
    method: 'POST',
    body: JSON.stringify({ fundCodes }),
  });
}

// ─── AI 组合分析报告（GLM-5.2 思考型模型，首次调用可能 2-4 分钟）───
// 单独设置 5 分钟超时，避免被浏览器/Next 默认超时中断
// 登录用户带上 Authorization，后端会写入历史并返回 history_id
export async function generateReport(
  holdings: { code: string; amount: number; name?: string }[]
): Promise<PortfolioDiagnosis & { history_id?: number | null }> {
  const controller = new AbortController();
  const timeoutMs = 5 * 60 * 1000; // 5 分钟
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await request<PortfolioDiagnosis & { history_id?: number | null }>(`/report/generate`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ holdings }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// ─── 用户认证 ───
export interface AuthUser {
  id: number;
  username: string;
}
export interface AuthResp {
  token: string;
  user: AuthUser;
}

/** 获取 Authorization header（从 localStorage 读 token） */
export function authHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('fi-token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * 解析 auth 接口的错误响应
 * 后端 auth 400/401 错误返回 FastAPI 默认格式 {detail:"..."}（不是 ApiResponse）
 */
async function parseAuthError(resp: Response, fallback: string): Promise<never> {
  const text = await resp.text();
  try {
    const j = JSON.parse(text);
    throw new Error(j.detail || fallback);
  } catch (e) {
    throw e instanceof Error ? e : new Error(fallback);
  }
}

/** 注册 */
export async function register(username: string, password: string): Promise<AuthResp> {
  const resp = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!resp.ok) {
    return await parseAuthError(resp, '注册失败');
  }
  const json = await resp.json();
  return json.data as AuthResp;
}

/** 登录 */
export async function login(username: string, password: string): Promise<AuthResp> {
  const resp = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!resp.ok) {
    return await parseAuthError(resp, '登录失败');
  }
  const json = await resp.json();
  return json.data as AuthResp;
}

/** 获取当前用户（token 无效返回 null） */
export async function fetchMe(): Promise<AuthUser | null> {
  const h = authHeader();
  if (!h.Authorization) return null;
  try {
    return await request<AuthUser>('/auth/me', { headers: h });
  } catch {
    return null;
  }
}

// ─── 用户持仓（按用户隔离）───
export interface UserHolding {
  code: string;
  name: string;
  amount: number;
}

/** 拉取登录用户的云端持仓 */
export async function getUserPortfolio(): Promise<UserHolding[]> {
  const data = await request<{ holdings: UserHolding[] }>('/my/portfolio', { headers: authHeader() });
  return data.holdings || [];
}

/** 保存登录用户的持仓到云端 */
export async function saveUserPortfolio(holdings: UserHolding[]): Promise<void> {
  await request('/my/portfolio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({ holdings }),
  });
}

// ─── 历史报告 ───
export interface ReportHistoryItem {
  id: number;
  title: string;
  summary: string | null;
  created_at: string;
}
export interface ReportHistoryDetail extends ReportHistoryItem {
  report: PortfolioDiagnosis;
  holdings: UserHolding[];
}

/** 拉取历史报告列表 */
export async function getReportHistory(): Promise<{ items: ReportHistoryItem[]; total: number }> {
  return request('/my/report', { headers: authHeader() });
}

/** 拉取单条历史报告详情 */
export async function getReportHistoryDetail(id: number): Promise<ReportHistoryDetail> {
  return request(`/my/report/${id}`, { headers: authHeader() });
}

/** 删除一条历史报告 */
export async function deleteReportHistory(id: number): Promise<void> {
  await request(`/my/report/${id}`, { method: 'DELETE', headers: authHeader() });
}
