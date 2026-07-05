// POST /api/render/pdf
// 调用 yingmi-skill RenderHtmlToPdf —— 返回的是 OSS URL，注意时效性
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await callMcp('RenderHtmlToPdf', {
      html: body.html ?? '',
      format: body.format ?? 'A4',
      printBackground: body.printBackground ?? true,
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
