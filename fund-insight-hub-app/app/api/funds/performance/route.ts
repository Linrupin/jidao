// POST /api/funds/performance
// 调用 yingmi-skill GetBatchFundPerformance —— 字段名 fundCodes，每次最多 20 只
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const codes: string[] = body.codes ?? [];
    if (codes.length === 0) {
      return NextResponse.json({ error: 'codes 不能为空' }, { status: 400 });
    }
    if (codes.length > 20) {
      return NextResponse.json({ error: '每次最多 20 只基金' }, { status: 400 });
    }
    const res = await callMcp('GetBatchFundPerformance', { fundCodes: codes });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
