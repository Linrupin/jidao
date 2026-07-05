// POST /api/news/search
// 调用 yingmi-skill SearchFinancialNews
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { keyword, startDate, endDate, page = 1, size = 20 } = body;
    const res = await callMcp('SearchFinancialNews', {
      keyword,
      startTime: startDate,
      endTime: endDate,
      page,
      size,
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
