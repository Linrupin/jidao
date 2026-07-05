// yingmi-skill MCP 调用封装（服务端使用）
// 通过 Node 子进程调用 yingmi-skill-cli，避免 apiKey 暴露到前端
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * 调用 yingmi-skill CLI 的 MCP 工具。
 * CLI 会自动读取 ~/.yingmi-skill-cli/config.json 中的 apiKey。
 */
export async function callMcp<T = any>(tool: string, input: object): Promise<T> {
  const inputJson = JSON.stringify(input).replace(/'/g, "'\\''");
  const { stdout } = await execAsync(
    `yingmi-skill-cli mcp call ${tool} --input '${inputJson}'`,
    { maxBuffer: 20 * 1024 * 1024 } // 20MB，金融数据可能较大
  );
  try {
    return JSON.parse(stdout) as T;
  } catch {
    // CLI 可能返回非 JSON 的文本（错误信息等），原样抛出
    throw new Error(`yingmi-skill ${tool} 返回非 JSON 内容: ${stdout.slice(0, 200)}`);
  }
}

// 安全调用：失败时返回 fallback，不抛错，用于 SSR 聚合多个接口
export async function safeCall<T>(tool: string, input: object, fallback: T): Promise<T> {
  try {
    return await callMcp<T>(tool, input);
  } catch (e) {
    console.warn(`[yingmi] ${tool} 调用失败，使用 fallback：`, (e as Error).message);
    return fallback;
  }
}
