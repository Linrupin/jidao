// POST /api/funds/detail
// 调用 yingmi-skill BatchGetFundsDetail —— 批量获取基金详情
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const codes: string[] = body.codes ?? [];
    if (codes.length === 0) {
      return NextResponse.json({ error: 'codes 不能为空' }, { status: 400 });
    }
    const res = await callMcp('BatchGetFundsDetail', { fundCodes: codes });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
