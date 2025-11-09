export interface BackendConversation {
  title: string;
  content: string;
  id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
}

// API 根地址：优先读取环境变量，其次默认使用你的后端地址
// 说明：你的后端按如下约定暴露接口：
// - 列出用户的项目：GET `${API_ROOT}/{user_id}`
// - 项目详情/更新/删除：`${PROJECT_BASE}/{project_id}`
// - 阶段1提交与流式输出：`${PROJECT_BASE}/{project_id}/stage/1[ /stream ]`
export const API_ROOT =
  process.env.NEXT_PUBLIC_API_ROOT ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://intematrix.tech/api/v1";

// 兼容旧代码中的引用：保持一个非空的基准常量用于页面判断
export const API_BASE = API_ROOT;

export const PROJECT_BASE = `${API_ROOT}/project`;

interface ApiErrorShape {
  code?: string;
  message?: string;
  detail?: string | any;
  error?: string | { code?: string; message?: string; detail?: string };
}

function truncate(msg: string, max = 300): string {
  return String(msg || "").replace(/[\u0000-\u001F\u007F]/g, "").slice(0, max);
}

async function extractErrorMessage(res: Response): Promise<string> {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    try {
      const data = (await res.json()) as ApiErrorShape;
      const nested = typeof data.error === "object" ? data.error : undefined;
      const msg =
        (nested && (nested.message || nested.detail)) ||
        (typeof data.error === "string" ? data.error : undefined) ||
        data.message ||
        (typeof data.detail === "string" ? data.detail : undefined);
      // FastAPI 等 422 验证错误: detail 为数组，提取 msg
      if (!msg && Array.isArray((data as any).detail)) {
        const items = ((data as any).detail as any[]).map((i) => i?.msg || JSON.stringify(i));
        if (items.length) return truncate(items.join("; "));
      }
      if (msg) return truncate(msg);
      return truncate(JSON.stringify(data));
    } catch {
      // fall through to text
    }
  }
  try {
    const text = await res.text();
    return truncate(text || `HTTP ${res.status} ${res.statusText}`);
  } catch {
    return `HTTP ${res.status} ${res.statusText}`;
  }
}

// 列出某用户的项目（对话列表）
// 约定：访问 `${API_ROOT}/{user_id}`
// 后端返回的结构可能为数组或对象，这里尽量做兼容映射为前端所需形态。
export async function fetchConversations(userId: number): Promise<BackendConversation[]> {
  // 规范化为：GET /project/all?user_id=<id>
  const url = `${PROJECT_BASE}/all?user_id=${encodeURIComponent(userId)}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const message = await extractErrorMessage(res);
      throw new Error(`请求失败 [${res.status}]: ${message}`);
    }
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const data = await res.json();
      // 兼容多种返回：数组或对象
      const list: any[] = Array.isArray(data)
        ? data
        : typeof data === "object" && data
        ? Object.values(data as Record<string, any>)
        : [];
      return list.map((item: any, idx: number) => ({
        id: Number(item.id ?? item.project_id ?? item.name ?? idx),
        title: String(item.title ?? item.name ?? `对话 ${idx + 1}`),
        content: String(item.content ?? item.summary ?? ""),
        user_id: Number(item.user_id ?? userId),
        created_at: String(item.created_at ?? ""),
        updated_at: String(item.updated_at ?? ""),
      }));
    }
    // 非 JSON 的兜底（例如目录列表 HTML）：返回空列表并提示
    throw new Error("返回数据非 JSON，无法解析用户项目列表");
  } catch (err: any) {
    const msg = err?.message ? String(err.message) : String(err);
    throw new Error(`网络或解析错误: ${truncate(msg)}`);
  }
}

export async function fetchProject(projectId: number): Promise<BackendConversation> {
  const url = `${PROJECT_BASE}/${encodeURIComponent(projectId)}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const message = await extractErrorMessage(res);
      throw new Error(`请求失败 [${res.status}]: ${message}`);
    }
    return res.json();
  } catch (err: any) {
    const msg = err?.message ? String(err.message) : String(err);
    throw new Error(`网络或解析错误: ${truncate(msg)}`);
  }
}

export interface UpdateProjectRequest {
  title: string;
}

export async function updateProjectTitle(
  projectId: number,
  payload: UpdateProjectRequest
): Promise<BackendConversation> {
  const url = `${PROJECT_BASE}/${encodeURIComponent(projectId)}`;
  try {
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    if (!res.ok) {
      const message = await extractErrorMessage(res);
      throw new Error(`请求失败 [${res.status}]: ${message}`);
    }
    return res.json();
  } catch (err: any) {
    const msg = err?.message ? String(err.message) : String(err);
    throw new Error(`网络或解析错误: ${truncate(msg)}`);
  }
}

/**
 * DELETE /api/v1/project/{project_id}
 * 成功返回 204，无响应体；422 返回校验错误 JSON。
 */
export async function deleteProject(projectId: number): Promise<void> {
  const url = `${PROJECT_BASE}/${encodeURIComponent(projectId)}`;
  try {
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const message = await extractErrorMessage(res);
      throw new Error(`请求失败 [${res.status}]: ${message}`);
    }
    // 204 无内容，直接返回
    return;
  } catch (err: any) {
    const msg = err?.message ? String(err.message) : String(err);
    throw new Error(`网络或解析错误: ${truncate(msg)}`);
  }
}

// 阶段 1：提交需求，返回 ASR/FR/NFR 三项
export interface Stage1Result {
  ASR: string;
  FR: string;
  NFR: string;
}

/**
 * 提交第一阶段需求。
 * 注意：具体后端路径可能不同，可根据实际服务调整。
 * 这里约定为 POST /api/v1/project/{project_id}/stage/1
 */
export async function submitStage1Requirement(projectId: number, requirement: string): Promise<Stage1Result> {
  const url = `${PROJECT_BASE}/${encodeURIComponent(projectId)}/stage/1`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ requirement }),
      cache: "no-store",
    });
    if (!res.ok) {
      const message = await extractErrorMessage(res);
      throw new Error(`请求失败 [${res.status}]: ${message}`);
    }
    const data = (await res.json()) as any;
    // 兼容不同字段名，尽力映射为 ASR/FR/NFR
    return {
      ASR: String(data.ASR ?? data.asr ?? data["ASR"] ?? ""),
      FR: String(data.FR ?? data.fr ?? data["FR"] ?? ""),
      NFR: String(data.NFR ?? data.nfr ?? data["NFR"] ?? ""),
    };
  } catch (err: any) {
    const msg = err?.message ? String(err.message) : String(err);
    throw new Error(`网络或解析错误: ${truncate(msg)}`);
  }
}

export type DocType = "ASR" | "FR" | "NFR";

export interface Stage1StreamHandlers {
  onChunk: (docType: DocType, chunk: string) => void;
  onEnd: (docType: DocType) => void;
}

/**
 * 阶段1流式提交，逐步接收 ASR/FR/NFR 文档内容。
 * 后端可使用 SSE(text/event-stream)或按行 NDJSON，每段包含 doc_type 与 chunk；
 * 当 chunk == "[END-DOC]" 或 is_end=true 时，认为该文档结束。
 * 约定路径：POST /api/v1/project/{project_id}/stage/1/stream
 */
export async function submitStage1RequirementStream(
  projectId: number,
  requirement: string,
  handlers: Stage1StreamHandlers
): Promise<void> {
  if (!API_BASE) {
    // 无后端时的本地模拟流：分批次推送 ASR/FR/NFR，并发送 END-DOC
    const simulate = async (type: DocType, content: string) => {
      const chunks = content.match(/.{1,60}/g) || [content];
      for (const c of chunks) {
        await new Promise((r) => setTimeout(r, 120));
        handlers.onChunk(type, c);
      }
      handlers.onEnd(type);
    };
    await simulate("ASR", "# ASR\n系统需求文档（示例）\n- 目标用户\n- 系统约束\n- 业务流程\n...");
    await simulate("FR", "# FR\n功能性需求（示例）\n- 用户注册登录\n- 商品浏览搜索\n- 购物车与支付\n...");
    await simulate("NFR", "# NFR\n非功能性需求（示例）\n- 性能目标\n- 安全合规\n- 可用性与可维护性\n...");
    return;
  }

  const url = `${PROJECT_BASE}/${encodeURIComponent(projectId)}/stage/1/stream`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "text/event-stream, application/x-ndjson, text/plain",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ requirement }),
    cache: "no-store",
  });
  if (!res.ok) {
    const message = await extractErrorMessage(res);
    throw new Error(`请求失败 [${res.status}]: ${message}`);
  }
  const reader = res.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // 逐行解析（兼容 SSE 的 data: 与普通行文本）
    let nlIdx = buffer.indexOf("\n");
    while (nlIdx >= 0) {
      const line = buffer.slice(0, nlIdx).trim();
      buffer = buffer.slice(nlIdx + 1);
      // 解析一行
      if (!line) {
        nlIdx = buffer.indexOf("\n");
        continue;
      }
      let docType: DocType | undefined;
      let chunk = "";
      let isEnd = false;
      try {
        const ssePrefix = line.startsWith("data:") ? line.slice(5).trim() : line;
        // 优先尝试 JSON
        const obj = JSON.parse(ssePrefix);
        docType = (obj.doc_type || obj.docType || obj.type || obj.doc) as DocType;
        const raw = obj.chunk ?? obj.data ?? obj.text ?? obj.content ?? "";
        chunk = String(raw);
        isEnd = chunk === "[END-DOC]" || !!obj.is_end || !!obj.end;
      } catch {
        // 退化：尝试形如 "ASR: 内容..." 或 "ASR:[END-DOC]"
        const m = /^([A-Z]{2,3})\s*:\s*(.*)$/.exec(line);
        if (m) {
          docType = m[1] as DocType;
          chunk = m[2];
          isEnd = chunk === "[END-DOC]";
        }
      }
      if (docType) {
        if (isEnd) handlers.onEnd(docType);
        else handlers.onChunk(docType, chunk);
      }
      nlIdx = buffer.indexOf("\n");
    }
  }
}
