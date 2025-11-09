"use client";
import { useEffect, useState } from "react";
import StageContent from "@/components/StageContent";
import AIAssistant from "@/components/AIAssistant";
import ConversationList from "@/components/ConversationList";
import StagePanel from "@/components/StagePanel";
import UserMenu from "@/components/UserMenu";
import { createInitialState, Status, type AppState } from "@/lib/state";
import { fetchConversations, fetchProject, updateProjectTitle, deleteProject, API_BASE, submitStage1Requirement, submitStage1RequirementStream, type DocType } from "@/lib/api";

export default function Home() {
  const [activeStage, setActiveStage] = useState<number>(1);
  const [isDark, setIsDark] = useState(false);
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newRequirement, setNewRequirement] = useState<string>("");

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDark]);

  const processStage = async (stageIdx: number) => {
    // 标记处理状态
    setState((s) => ({ ...s, isProcessing: true }));
    if (stageIdx === 1) {
      // 阶段 1：提交需求
      setState((s) => {
        const idx = s.currentConversation;
        const conv = s.conversations[idx];
        const stages = { ...conv.stages, 1: { ...conv.stages[1], status: Status.PROCESSING, input: newRequirement } };
        const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, status: Status.PROCESSING, stages } : c));
        return { ...s, conversations };
      });
      let ok = true;
      const currentIdx = state.currentConversation;
      const currentConv = state.conversations[currentIdx];
      const projectId = currentConv?.id;

      // 为阶段1初始化 files 与 docDone，用于接收流式内容与控制展示顺序
      setState((s) => {
        const idx = s.currentConversation;
        const conv = s.conversations[idx];
        const stages = {
          ...conv.stages,
          1: { ...conv.stages[1], files: { ASR: "", FR: "", NFR: "" }, docDone: { ASR: false, FR: false, NFR: false } },
        };
        const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
        return { ...s, conversations };
      });

      const ended = new Set<DocType>();
      const markError = (msg: string) => {
        setState((s) => {
          const idx = s.currentConversation;
          const conv = s.conversations[idx];
          const stages = { ...conv.stages, 1: { ...conv.stages[1], status: Status.ERROR, output: `<p>提交失败：${msg}</p>` } };
          const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
          return { ...s, conversations };
        });
      };

      try {
        await submitStage1RequirementStream(projectId ?? -1, newRequirement, {
          onChunk: (type, chunk) => {
            setState((s) => {
              const idx = s.currentConversation;
              const conv = s.conversations[idx];
              const prevFiles = (conv.stages[1]?.files as any) || { ASR: "", FR: "", NFR: "" };
              const files = { ...prevFiles, [type]: String(prevFiles[type] || "") + String(chunk) };
              const stages = { ...conv.stages, 1: { ...conv.stages[1], status: Status.PROCESSING, files } };
              const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
              return { ...s, conversations };
            });
          },
          onEnd: (type) => {
            ended.add(type);
            // 标记文档结束，用于前端顺序展示
            setState((s) => {
              const idx = s.currentConversation;
              const conv = s.conversations[idx];
              const prev = conv.stages[1] || {} as any;
              const docDone = { ...(prev.docDone || {}), [type]: true };
              const stages = { ...conv.stages, 1: { ...prev, docDone } };
              const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
              return { ...s, conversations };
            });
            if (ended.size >= 3) {
              setState((s) => {
                const idx = s.currentConversation;
                const conv = s.conversations[idx];
                const stages = {
                  ...conv.stages,
                  1: { ...conv.stages[1], status: Status.DONE, output: `<p>需求已提交，生成 ASR/FR/NFR。</p>` },
                };
                const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
                return { ...s, conversations };
              });
            }
          },
        });
      } catch (e: any) {
        ok = false;
        markError(String(e?.message || e));
      }
      setState((s) => ({ ...s, isProcessing: false }));
      return ok;
    } else {
      // 其他阶段：模拟处理
      setState((s) => {
        const idx = s.currentConversation;
        const conv = s.conversations[idx];
        const stages = { ...conv.stages, [stageIdx]: { ...conv.stages[stageIdx], status: Status.PROCESSING } } as any;
        const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
        return { ...s, conversations };
      });
      await new Promise((r) => setTimeout(r, 800));
      setState((s) => {
        const idx = s.currentConversation;
        const conv = s.conversations[idx];
        const stages = {
          ...conv.stages,
          [stageIdx]: { ...conv.stages[stageIdx], status: Status.DONE, output: `<p>阶段 ${stageIdx} 处理完成：这是模拟的结果内容。</p>` },
        } as any;
        const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages } : c));
        return { ...s, conversations };
      });
      setState((s) => ({ ...s, isProcessing: false }));
      return true;
    }
  };

  const startProcess = async () => {
    await processStage(1);
  };

  const continueProcess = async () => {
    const next = Math.min(activeStage + 1, 6);
    // 先切换到下一阶段视图，随后开始处理以便显示处理进度
    setActiveStage(next);
    await processStage(next);
  };

  // 登录后按用户ID加载历史对话（示例：使用 111）
  useEffect(() => {
    if (!API_BASE) return; // 未配置后端地址则跳过加载
    const userId = 11;
    (async () => {
      setLoadError(null);
      try {
        const data = await fetchConversations(userId);
        setState((s) => ({
          ...s,
          conversations: data.map((d) => ({
            id: d.id,
            title: d.title || `对话 ${d.id}`,
            status: Status.DONE,
            content: d.content,
            stages: {},
          })),
          currentConversation: 0,
        }));
      } catch (err) {
        console.error("加载历史对话失败:", err);
        const msg = err instanceof Error ? err.message : String(err);
        setLoadError(msg);
      }
    })();
  }, []);

  const createConversation = () => {
    setState((s) => ({
      ...s,
      conversations: [{ title: "未命名对话", status: Status.WAITING, stages: {} }, ...s.conversations],
      currentConversation: 0,
    }));
  };

  const selectConversation = async (idx: number) => {
    // 切换当前会话索引
    setState((s) => ({ ...s, currentConversation: idx }));

    // 未配置后端或无会话ID则跳过远程加载
    const conv = state.conversations[idx];
    if (!API_BASE || !conv?.id) return;

    setLoadError(null);
    try {
      const detail = await fetchProject(conv.id);
      setState((s) => {
        const conversations = s.conversations.map((c, i) =>
          i === idx ? { ...c, title: detail.title || c.title, content: detail.content, status: Status.DONE } : c
        );
        return { ...s, conversations };
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLoadError(`读取对话失败：${msg}`);
    }
  };

  const renameConversation = async (idx: number, newTitle: string) => {
    // 乐观更新本地标题，并且从最新 state 中捕获会话 id，避免闭包读取到旧值
    let convId: number | undefined;
    setState((s) => {
      convId = s.conversations[idx]?.id;
      const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, title: newTitle } : c));
      return { ...s, conversations };
    });

    // 未配置后端或无ID，仅本地更新即可
    if (!API_BASE || !convId) return;
    setLoadError(null);
    try {
      const updated = await updateProjectTitle(convId, { title: newTitle });
      setState((s) => {
        const conversations = s.conversations.map((c, i) =>
          i === idx ? { ...c, title: updated.title || newTitle, content: updated.content } : c
        );
        return { ...s, conversations };
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLoadError(`重命名失败：${msg}`);
    }
  };

  const deleteConversation = async (idx: number) => {
    const conv = state.conversations[idx];
    const convId = conv?.id;
    // 先尝试远程删除（有后端地址且有ID时）
    if (API_BASE && convId) {
      setLoadError(null);
      try {
        await deleteProject(convId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setLoadError(`删除失败：${msg}`);
        return; // 远程失败则不更新本地列表
      }
    }
    // 本地移除该会话并调整当前索引
    setState((s) => {
      const conversations = s.conversations.filter((_, i) => i !== idx);
      let newCurrent = s.currentConversation;
      if (s.currentConversation === idx) {
        newCurrent = Math.max(0, idx - 1);
      } else if (s.currentConversation > idx) {
        newCurrent = Math.max(0, s.currentConversation - 1);
      }
      if (conversations.length === 0) {
        newCurrent = 0;
      } else if (newCurrent > conversations.length - 1) {
        newCurrent = conversations.length - 1;
      }
      return { ...s, conversations, currentConversation: newCurrent };
    });
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-white dark:bg-gradient-to-b dark:from-neutral-600 dark:to-neutral-700">
      {/* 顶部导航栏 */}
      <header className="h-16 bg-[#EAF2FF] dark:bg-neutral-500 border-b border-neutral-100 dark:border-neutral-500 flex items-center justify-between px-6 shadow-sm z-10">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white mr-3">
            <i className="fa fa-cogs text-xl" aria-hidden="true"></i>
          </div>
          <h1 className="text-xl font-bold text-neutral-600 dark:text-white">端到端应用生成工具</h1>
        </div>
        <div className="flex items-center space-x-4">
          <button className="hidden md:flex items-center px-3 py-1.5 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
            <i className="fa fa-download mr-2" aria-hidden="true"></i>
            下载报告
          </button>
          <button
            className="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-400 transition-colors"
            title="切换主题"
            onClick={() => setIsDark((v) => !v)}
          >
            <i className="fa fa-moon-o dark:hidden text-neutral-400" aria-hidden="true"></i>
            <i className="fa fa-sun-o hidden dark:block text-neutral-300" aria-hidden="true"></i>
          </button>
          {/* 账户菜单 */}
          {/** 替换静态头像为可交互菜单 **/}
          <UserMenu />
        </div>
      </header>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden font-sans">
        {/* 左侧面板 - 两列布局 */}
        <div className="w-[22rem] md:w-[24rem] flex h-full border-r border-neutral-200 dark:border-neutral-500 bg-white dark:bg-neutral-500">
          <ConversationList
            conversations={state.conversations}
            currentIndex={state.currentConversation}
            onSelect={selectConversation}
            onCreate={createConversation}
            onRename={renameConversation}
            onDelete={deleteConversation}
          />
          <StagePanel
            activeStage={activeStage}
            stages={{
              1: { status: state.conversations[state.currentConversation]?.stages[1]?.status ?? Status.WAITING },
              2: { status: state.conversations[state.currentConversation]?.stages[2]?.status ?? Status.WAITING },
              3: { status: state.conversations[state.currentConversation]?.stages[3]?.status ?? Status.WAITING },
              4: { status: state.conversations[state.currentConversation]?.stages[4]?.status ?? Status.WAITING },
              5: { status: state.conversations[state.currentConversation]?.stages[5]?.status ?? Status.WAITING },
              6: { status: state.conversations[state.currentConversation]?.stages[6]?.status ?? Status.WAITING },
            }}
            onSelect={setActiveStage}
            onReset={() => {
              setState((s) => {
                const idx = s.currentConversation;
                const conversations = s.conversations.map((c, i) => (i === idx ? { ...c, stages: {} } : c));
                return { ...s, isProcessing: false, conversations };
              });
            }}
          />
        </div>

        {/* 右侧面板 - 处理结果展示 */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <div className="flex-1 overflow-y-auto p-0 bg-transparent dark:bg-neutral-600">
            {loadError && (
              <div className="w-full">
                <div className="rounded-lg border border-red-400 bg-red-50 dark:bg-red-800/20 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
                  历史对话加载失败：{loadError}
                </div>
              </div>
            )}
            {/* 阶段1的输入框已移动至 StageContent 底部，仅在等待时显示 */}

            {/* Stage 内容区 */}
            <div className={activeStage >= 2 ? "w-full h-full flex flex-col" : "w-full"}>
              <StageContent
                index={activeStage}
                stage={{
                  status:
                    state.conversations[state.currentConversation]?.stages[activeStage]?.status ?? Status.WAITING,
                  input:
                    state.conversations[state.currentConversation]?.stages[activeStage]?.input ?? "",
                  output:
                    state.conversations[state.currentConversation]?.stages[activeStage]?.output ?? "",
                  files:
                    state.conversations[state.currentConversation]?.stages[activeStage]?.files,
                }}
                requirementText={newRequirement}
                onRequirementChange={(v) => setNewRequirement(v)}
                onStartStage1={startProcess}
                canContinue={
                  activeStage < 6 &&
                  (state.conversations[state.currentConversation]?.stages[activeStage]?.status === Status.DONE)
                }
                onContinue={continueProcess}
              />
            </div>
          </div>
        </div>
      </div>
      <AIAssistant />
    </div>
  );
}
