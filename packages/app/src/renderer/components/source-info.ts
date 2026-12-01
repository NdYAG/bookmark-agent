import type { GridBookmarkItem } from "../../shared/types";

export interface SourceInfo {
  label: string;
  icon: string;
  cls: string;
}

export const SOURCE_INFO: Record<string, SourceInfo> = {
  x: { label: "X", icon: "𝕏", cls: "source-x" },
  xhs: { label: "小红书", icon: "📕", cls: "source-xhs" },
  manual: { label: "手动", icon: "🔗", cls: "source-manual" },
};

export function sourceInfo(source: string): SourceInfo {
  return SOURCE_INFO[source] || { label: source, icon: "📌", cls: "source-manual" };
}

/** MIME type for bookmark cards dragged from the grid into the chat pane. */
export const BOOKMARK_DRAG_MIME = "application/x-bookmark-agent-items";

export function hasBookmarkDrag(dt: DataTransfer | null): boolean {
  return Boolean(dt && Array.from(dt.types).includes(BOOKMARK_DRAG_MIME));
}

export function readBookmarkDrag(dt: DataTransfer | null): GridBookmarkItem[] {
  if (!dt) return [];
  try {
    const parsed = JSON.parse(dt.getData(BOOKMARK_DRAG_MIME) || "[]");
    return Array.isArray(parsed) ? (parsed as GridBookmarkItem[]) : [];
  } catch {
    return [];
  }
}
