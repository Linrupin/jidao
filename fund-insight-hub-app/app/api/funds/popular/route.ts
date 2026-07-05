// GET /api/funds/popular
// 调用 yingmi-skill GetPopularFund，再用返回的 codes 调 BatchGetFundsDetail 补全
import { NextResponse } from 'next/server';
import { callMcp, safeCall } from '@/lib/yingmi';

export async function GET() {
  try {
    const popular: any = await safeCall('GetPopularFund', {}, { fundCodes: [] });
    const codes: string[] = popular?.fundCodes ?? popular?.codes ?? [];
    if (codes.length === 0) {
      return NextResponse.json({ items: [] });
    }
    const detail: any = await safeCall('BatchGetFundsDetail', { fundCodes: codes }, { fundList: [] });
    return NextResponse.json({ items: detail?.fundList ?? [] });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
