"use client";
import React, { useState } from "react";
import type { ConversationState } from "@/lib/state";

export interface ConversationListProps {
  conversations: ConversationState[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onCreate?: () => void;
  onRename?: (index: number, newTitle: string) => Promise<void> | void;
  onDelete?: (index: number) => Promise<void> | void;
}

export default function ConversationList({ conversations, currentIndex, onSelect, onCreate, onRename, onDelete }: ConversationListProps) {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [tempTitle, setTempTitle] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [menu, setMenu] = useState<{ visible: boolean; x: number; y: number; idx: number | null }>({ visible: false, x: 0, y: 0, idx: null });
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);

  const startEdit = (idx: number, current: string) => {
    setEditingIdx(idx);
    setTempTitle(current);
  };

  const cancelEdit = () => {
    setEditingIdx(null);
    setTempTitle("");
    setSaving(false);
  };

  const saveEdit = async (idx: number) => {
    if (!onRename) return cancelEdit();
    const title = String(tempTitle || "").trim();
    if (!title) return cancelEdit();
    try {
      setSaving(true);
      await onRename(idx, title);
    } finally {
      cancelEdit();
    }
  };
  const openMenu = (e: React.MouseEvent, idx: number) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ visible: true, x: e.clientX, y: e.clientY, idx });
  };
  const closeMenu = () => setMenu({ visible: false, x: 0, y: 0, idx: null });
  const requestDelete = (idx: number) => {
    setConfirmDeleteIdx(idx);
    closeMenu();
  };
  const confirmDelete = async () => {
    if (confirmDeleteIdx == null || !onDelete) return setConfirmDeleteIdx(null);
    try {
      await onDelete(confirmDeleteIdx);
    } finally {
      setConfirmDeleteIdx(null);
    }
  };
  return (
    <div className="flex-1 min-w-0 h-full border-r border-neutral-100 dark:border-neutral-500 flex flex-col">
      <div className="p-3 border-b border-neutral-100 dark:border-neutral-500 flex items-center justify-between">
        <h2 className="font-medium text-sm">对话历史</h2>
        <button
          onClick={onCreate}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-500/30 text-neutral-600 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-400/50 hover:border-neutral-300 flex items-center gap-1.5 transition-colors"
          title="新对话"
        >
          <i className="fa fa-plus text-xs" aria-hidden="true" />
          <span>新对话</span>
        </button>
      </div>

      <div id="conversation-list" className="flex-1 overflow-y-auto scrollbar-thin p-0">
        {conversations.map((conv, idx) => (
          <div
            key={conv.id ?? idx}
            className={`conversation-item p-3 rounded-r-lg cursor-pointer transition-colors border border-neutral-100 dark:border-neutral-400 hover:border-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-400/50 ${idx === currentIndex ? "conversation-active shadow" : ""}`}
            onClick={() => onSelect(idx)}
            onContextMenu={(e) => openMenu(e, idx)}
          >
            {editingIdx === idx ? (
              <div className="flex flex-col gap-2">
                <input
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 px-2 py-1 text-sm rounded-md border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-500/30 focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none"
                  placeholder="输入新标题"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); saveEdit(idx); }}
                    disabled={saving}
                    className="px-2 py-1 text-xs rounded-md bg-primary text-white hover:bg-primary/90 disabled:opacity-60"
                  >
                    保存
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); cancelEdit(); }}
                    className="px-2 py-1 text-xs rounded-md border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-500/30"
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" title={conv.title}>{conv.title}</p>
                  <p className="text-xs text-neutral-300 mt-1 truncate">{conv.status}</p>
                </div>
              </div>
            )}
          </div>
        ))}
        {/* 右键菜单 */}
        {menu.visible && (
          <>
            <div className="fixed inset-0 z-40" onClick={closeMenu} />
            <div
              className="fixed z-50 w-36 rounded-md border border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-700 shadow-lg"
              style={{ top: menu.y, left: menu.x }}
            >
              <button
                className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-600 flex items-center gap-2"
                onClick={() => { if (menu.idx != null) startEdit(menu.idx, conversations[menu.idx]?.title || ""); closeMenu(); }}
              >
                <i className="fa fa-pencil" aria-hidden="true" /> 重命名
              </button>
              <button
                className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-600 text-red-600 dark:text-red-400 flex items-center gap-2"
                onClick={() => { if (menu.idx != null) requestDelete(menu.idx); }}
              >
                <i className="fa fa-trash" aria-hidden="true" /> 删除
              </button>
            </div>
          </>
        )}
        {/* 删除确认弹窗 */}
        {confirmDeleteIdx != null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/20 dark:bg-black/40" onClick={() => setConfirmDeleteIdx(null)} />
            <div className="relative z-10 w-[22rem] max-w-[90%] rounded-lg border border-neutral-200 dark:border-neutral-500 bg-white dark:bg-neutral-600 shadow-lg p-4">
              <p className="text-sm mb-4">是否确认删除该对话历史？</p>
              <div className="flex justify-end gap-2">
                <button
                  className="px-3 py-1.5 text-sm rounded-md border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-500/30"
                  onClick={() => setConfirmDeleteIdx(null)}
                >
                  取消
                </button>
                <button
                  className="px-3 py-1.5 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
                  onClick={confirmDelete}
                >
                  确认
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
