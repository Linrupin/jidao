// POST /api/funds/search
// 调用 yingmi-skill SearchFunds —— 注意：一次最多返回约 20 条
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { keyword, sortField, sortOrder, page = 1, size = 20 } = body;
    // 注意：使用了 keyword 就不要使用「分类」参数
    const res = await callMcp('SearchFunds', {
      keyword,
      sortField,
      sortOrder,
      page,
      size,
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
