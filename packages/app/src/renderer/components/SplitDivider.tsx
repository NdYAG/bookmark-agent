import React, { useRef, useState } from "react";

interface SplitDividerProps {
  /** The split container; its `--grid-min` / `--chat-min` / `--divider-w` CSS vars bound the drag. */
  containerRef: React.RefObject<HTMLElement | null>;
  /** Width of the right (chat) column as a fraction of the container. */
  fraction: number;
  defaultFraction: number;
  onChange: (fraction: number) => void;
  /** Called once a drag or key press settles, e.g. to persist the value. */
  onCommit: (fraction: number) => void;
}

const KEY_STEP = 0.02;

function readPx(el: HTMLElement, name: string, fallback: number): number {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
}

/** Clamp a right-column fraction so both columns keep their CSS min widths. */
export function clampSplitFraction(container: HTMLElement | null, fraction: number): number {
  if (!container) return fraction;
  const total = container.clientWidth;
  if (total <= 0) return fraction;
  const gridMin = readPx(container, "--grid-min", 360);
  const chatMin = readPx(container, "--chat-min", 380);
  const divider = readPx(container, "--divider-w", 6);
  const minFrac = chatMin / total;
  const maxFrac = (total - gridMin - divider) / total;
  // If the window is too narrow for both mins, keep the chat min (matches the CSS clamp()).
  return maxFrac < minFrac ? minFrac : Math.min(maxFrac, Math.max(minFrac, fraction));
}

/** Vertical drag handle between the bookmark grid (left) and the chat (right). */
export const SplitDivider: React.FC<SplitDividerProps> = ({
  containerRef,
  fraction,
  defaultFraction,
  onChange,
  onCommit,
}) => {
  const [dragging, setDragging] = useState(false);
  // Ref mirror: lostpointercapture fires right after pointerup, before React re-renders.
  const draggingRef = useRef(false);
  const latest = useRef(fraction);
  latest.current = fraction;

  const fractionAt = (clientX: number): number => {
    const el = containerRef.current;
    if (!el) return latest.current;
    const rect = el.getBoundingClientRect();
    return clampSplitFraction(el, (rect.right - clientX) / rect.width);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer already gone (or synthetic): drag still works while it stays over the handle.
    }
    draggingRef.current = true;
    setDragging(true);
    document.body.classList.add("split-resizing");
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    onChange(fractionAt(e.clientX));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Nothing to release.
    }
    setDragging(false);
    document.body.classList.remove("split-resizing");
    onCommit(latest.current);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // The handle sits left of the chat: ArrowLeft widens the chat, ArrowRight narrows it.
    let next: number | null = null;
    if (e.key === "ArrowLeft") next = latest.current + KEY_STEP;
    else if (e.key === "ArrowRight") next = latest.current - KEY_STEP;
    else if (e.key === "Home" || e.key === "Enter") next = defaultFraction;
    if (next === null) return;
    e.preventDefault();
    const clamped = clampSplitFraction(containerRef.current, next);
    onChange(clamped);
    onCommit(clamped);
  };

  const reset = () => {
    const clamped = clampSplitFraction(containerRef.current, defaultFraction);
    onChange(clamped);
    onCommit(clamped);
  };

  return (
    <div
      className={`split-divider ${dragging ? "dragging" : ""}`}
      role="separator"
      aria-orientation="vertical"
      aria-label="调整收藏与对话的宽度"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((1 - fraction) * 100)}
      tabIndex={0}
      title="拖动调整宽度，双击恢复默认"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDoubleClick={reset}
      onKeyDown={onKeyDown}
    />
  );
};
