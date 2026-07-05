// POST /api/render/echart
// 调用 yingmi-skill RenderEchart —— 注意 option/width/height 均为字符串
import { NextRequest, NextResponse } from 'next/server';
import { callMcp } from '@/lib/yingmi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // ⚠️ option 必须是字符串（JSON.stringify），width/height 也是字符串
    const optionStr = typeof body.option === 'string' ? body.option : JSON.stringify(body.option ?? {});
    const res = await callMcp('RenderEchart', {
      option: optionStr,
      width: String(body.width ?? '800'),
      height: String(body.height ?? '400'),
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
