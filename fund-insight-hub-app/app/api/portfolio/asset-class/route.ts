// POST /api/portfolio/asset-class
// 调用 yingmi-skill GetFundAssetClassAnalysis —— 字段名是 holdingList
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const holdings: { code: string; amount: number }[] = body.holdings ?? [];
    // ⚠️ 字段名陷阱：GetFundAssetClassAnalysis 入参是 holdingList
    const res = await callMcp('GetFundAssetClassAnalysis', {
      holdingList: holdings.map((h) => ({ fundCode: h.code, amount: h.amount })),
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
