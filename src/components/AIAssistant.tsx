"use client";
import React, { useState } from "react";

type Role = "user" | "assistant";
interface Msg { role: Role; text: string }

function simulateAIResponse(userText: string) {
  return new Promise<string>((resolve) => {
    setTimeout(() => resolve(`AI已收到：${userText}\n这是示例回复。`), 800);
  });
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const safeText = (t: string) => String(t || "").replace(/[\u0000-\u001F\u007F]/g, "").slice(0, 2000);

  const toggle = (show: boolean) => {
    setOpen(show);
    if (show && messages.length === 0) {
      setMessages([{ role: "assistant", text: "您好，我是AI助手，有什么可以帮您？" }]);
    }
  };

  const send = async () => {
    const t = safeText(input);
    if (!t) return;
    setMessages((m) => [...m, { role: "user", text: t }]);
    setInput("");
    setThinking(true);
    try {
      const reply = await simulateAIResponse(t);
      setThinking(false);
      setMessages((m) => [...m, { role: "assistant", text: reply }]);
    } catch (e) {
      setThinking(false);
      setMessages((m) => [...m, { role: "assistant", text: "抱歉，暂时无法回复。" }]);
    }
  };

  return (
    <>
      {!open && (
        <button
          className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-white dark:bg-neutral-500 border border-neutral-200 dark:border-neutral-400 shadow-card flex items-center justify-center hover:bg-white dark:hover:bg-neutral-500 transition-colors"
          id="ai-fab-btn"
          aria-label="打开AI助手"
          onClick={() => toggle(true)}
        >
          <img src="/bot.png" alt="AI助手" className="w-7 h-7" />
        </button>
      )}

      {open && (
        <div id="ai-assistant-panel" className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[85vw] bg-white dark:bg-neutral-500 rounded-xl border border-neutral-200 dark:border-neutral-400 shadow-card overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-neutral-100 dark:border-neutral-400">
            <div className="flex items-center gap-2">
              <img src="/bot.png" alt="AI" className="w-6 h-6" />
            </div>
            <button id="ai-close-btn" className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-400" onClick={() => toggle(false)}>
              <i className="fa fa-times" aria-hidden="true" />
            </button>
          </div>
          <div id="ai-messages" className="h-64 overflow-y-auto p-3 scrollbar-thin bg-white dark:bg-neutral-500/30">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} my-2`}>
                <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm shadow-card ${m.role === "user" ? "bg-primary text-white" : "bg-white dark:bg-neutral-500"}`}>
                  {m.text}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex justify-start my-2">
                <div className="max-w-[75%] rounded-lg px-3 py-2 text-sm shadow-card bg-white dark:bg-neutral-500">思考中…</div>
              </div>
            )}
          </div>
          <div className="p-3 flex gap-2">
            <textarea
              id="ai-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              className="flex-1 p-2 text-sm rounded border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-400/30"
              rows={2}
              placeholder="输入你的问题..."
            />
            <button id="ai-send-btn" onClick={send} className="px-3 py-2 rounded bg-primary text-white text-sm hover:bg-primary/90">
              发送
            </button>
          </div>
        </div>
      )}
    </>
  );
}
