// GET /api/news/hot-topics
// 调用 yingmi-skill SearchHotTopic
import { NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function GET() {
  try {
    const res = await callMcp('SearchHotTopic', { size: 10 });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
