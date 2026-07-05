// GET /api/market/quotations
// 调用 yingmi-skill GetLatestQuotations —— 市场行情/温度计
import { NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function GET() {
  try {
    const res = await callMcp('GetLatestQuotations', {});
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
