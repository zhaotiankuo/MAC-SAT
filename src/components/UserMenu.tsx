"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function UserMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const onLogout = () => {
    try {
      // 清理常见本地凭证键
      localStorage.removeItem("authToken");
      localStorage.removeItem("userId");
      sessionStorage.removeItem("authToken");
      sessionStorage.removeItem("userId");
    } catch {}
    // 简单反馈与刷新（若后续有登录页可改为 router.push("/login")）
    alert("已退出登录");
    router.refresh();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        className="w-8 h-8 rounded-full bg-white dark:bg-neutral-500 border border-neutral-200 dark:border-neutral-600 shadow-card flex items-center justify-center hover:bg-white dark:hover:bg-neutral-500 transition-colors"
        aria-haspopup="menu"
        aria-expanded={open}
        title="账户"
        onClick={() => setOpen((v) => !v)}
      >
        <i className="fa fa-user text-neutral-600 dark:text-neutral-600" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 rounded-md border border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-700 shadow-lg z-50"
        >
          <div className="py-1 text-sm">
            <button className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2" onClick={() => alert("个人中心（占位）")}> 
              <i className="fa fa-id-badge" aria-hidden="true" /> 个人中心
            </button>
            <button className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2" onClick={() => alert("系统设置（占位）")}> 
              <i className="fa fa-cog" aria-hidden="true" /> 系统设置
            </button>
            <button className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2" onClick={() => alert("查看日志（占位）")}> 
              <i className="fa fa-file-text-o" aria-hidden="true" /> 查看日志
            </button>
            <button className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2" onClick={() => alert("下载报告（占位）")}> 
              <i className="fa fa-download" aria-hidden="true" /> 下载报告
            </button>
            <button className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2" onClick={() => { try { localStorage.clear(); sessionStorage.clear(); } catch {}; alert("缓存已清理"); }}> 
              <i className="fa fa-trash" aria-hidden="true" /> 清理缓存
            </button>
            <button className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2" onClick={() => alert("版本：v1.0.0（占位）\n构建时间：自动注入（占位）")}> 
              <i className="fa fa-info-circle" aria-hidden="true" /> 版本信息
            </button>
            <div className="my-1 border-t border-neutral-200 dark:border-neutral-600" />
            <button className="w-full text-left px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2" onClick={onLogout}>
              <i className="fa fa-sign-out" aria-hidden="true" /> 退出登录
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
