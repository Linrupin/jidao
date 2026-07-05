// POST /api/portfolio/diagnose
// 调用 yingmi-skill DiagnoseFundPortfolio —— 字段名是 fundList（不是 funds）
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const holdings: { code: string; amount: number }[] = body.holdings ?? [];
    if (holdings.length === 0) {
      return NextResponse.json({ error: 'holdings 不能为空' }, { status: 400 });
    }
    // ⚠️ 字段名陷阱：DiagnoseFundPortfolio 入参是 fundList
    const res = await callMcp('DiagnoseFundPortfolio', {
      fundList: holdings.map((h) => ({ fundCode: h.code, amount: h.amount })),
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
