// POST /api/portfolio/correlation
// 调用 yingmi-skill GetFundsCorrelation —— 字段名是 fundCodes
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const codes: string[] = body.codes ?? [];
    if (codes.length === 0) {
      return NextResponse.json({ error: 'codes 不能为空' }, { status: 400 });
    }
    // ⚠️ 字段名陷阱：GetFundsCorrelation 入参是 fundCodes
    const res = await callMcp('GetFundsCorrelation', { fundCodes: codes });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
