// POST /api/portfolio/backtest
// 调用 yingmi-skill GetFundsBackTest —— 只需提供基金列表
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const funds: { code: string; amount?: number }[] = body.funds ?? [];
    if (funds.length === 0) {
      return NextResponse.json({ error: 'funds 不能为空' }, { status: 400 });
    }
    // GetFundsBackTest 入参为 fundList，注意不要提供 fundName
    const res = await callMcp('GetFundsBackTest', {
      fundList: funds.map((f) => ({ fundCode: f.code, amount: f.amount ?? 0 })),
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
