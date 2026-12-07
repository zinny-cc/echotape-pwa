"use client";

import { useEffect, useRef, useState } from "react";

interface SwipeToDismissResult {
  scrollRef: React.RefObject<HTMLDivElement>;
  dragY: number;
  isDragging: boolean;
  isClosing: boolean;
  backdropStyle?: React.CSSProperties;
  sheetStyle?: React.CSSProperties;
  sheetTouchProps: {
    onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchEnd: () => void;
    onTouchCancel: () => void;
  };
  handlePointerProps: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  };
}

/**
 * Native iOS-style pull-down-to-dismiss gesture for mobile bottom sheets.
 * - Keeps inline styles completely undefined when idle (prevents WebKit/iOS Safari
 *   fixed-layer + backdrop-filter compositing glitches).
 * - Unconditionally resets drag/closing state whenever `isOpen` or `resetKey` changes
 *   so the sheet can never get stuck invisible off-screen.
 */
export function useSwipeToDismiss(
  isOpen: boolean,
  onClose: () => void,
  resetKey?: unknown
): SwipeToDismissResult {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    canDrag: boolean;
    active: boolean;
    lastY: number;
  } | null>(null);

  const mouseStateRef = useRef<{
    pointerId: number;
    startY: number;
    startTime: number;
    lastY: number;
  } | null>(null);

  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDragY(0);
    setIsDragging(false);
    setIsClosing(false);
    touchStateRef.current = null;
    mouseStateRef.current = null;

    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen, resetKey]);

  const finishDrag = (dy: number, startTime: number) => {
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = dy / elapsed;
    setIsDragging(false);
    if (dy > 82 || (dy > 34 && velocity > 0.4)) {
      setIsClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        setIsClosing(false);
        setDragY(0);
        onClose();
      }, 160);
    } else {
      setDragY(0);
    }
  };

  // Touch handlers (sheet-wide, scroll-aware)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isClosing || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, textarea, select")) return;

    const touch = e.touches[0];
    const inHandle = Boolean(target?.closest("[data-sheet-handle='true']"));
    const atScrollTop = (scrollRef.current?.scrollTop ?? 0) <= 1;

    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      canDrag: inHandle || atScrollTop,
      active: false,
      lastY: 0,
    };
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchStateRef.current;
    if (!st || !st.canDrag || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - st.startX;
    const dy = touch.clientY - st.startY;

    if (!st.active) {
      if (dy < -6 || Math.abs(dx) > Math.abs(dy) + 6) {
        st.canDrag = false;
        return;
      }
      if (dy > 8 && dy > Math.abs(dx) * 1.1) {
        const target = e.target as HTMLElement | null;
        const inHandle = Boolean(target?.closest("[data-sheet-handle='true']"));
        if (!inHandle && (scrollRef.current?.scrollTop ?? 0) > 1) {
          st.canDrag = false;
          return;
        }
        st.active = true;
        setIsDragging(true);
      } else {
        return;
      }
    }

    const clamped = Math.max(0, dy);
    st.lastY = clamped;
    setDragY(clamped);
  };

  const onTouchEndOrCancel = () => {
    const st = touchStateRef.current;
    touchStateRef.current = null;
    if (!st || !st.active) return;
    finishDrag(st.lastY, st.startTime);
  };

  // Mouse/trackpad pointer drag on the top handle/header
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isClosing || e.pointerType === "touch") return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    mouseStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startTime: Date.now(),
      lastY: 0,
    };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = mouseStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const dy = Math.max(0, e.clientY - st.startY);
    st.lastY = dy;
    setDragY(dy);
  };

  const onPointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = mouseStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    mouseStateRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    finishDrag(st.lastY, st.startTime);
  };

  const activeTransform = isDragging || isClosing || dragY > 0;
  const fadeRatio = isClosing ? 0 : Math.max(0.2, 1 - dragY / 360);

  return {
    scrollRef,
    dragY,
    isDragging,
    isClosing,
    backdropStyle: activeTransform
      ? {
          opacity: fadeRatio,
          transition: isDragging ? "none" : "opacity 160ms ease-out",
        }
      : undefined,
    sheetStyle: isClosing
      ? {
          transform: "translateY(100%)",
          transition: "transform 160ms ease-in",
        }
      : dragY > 0
      ? {
          transform: `translateY(${dragY}px)`,
          transition: isDragging
            ? "none"
            : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        }
      : undefined,
    sheetTouchProps: {
      onTouchStart,
      onTouchMove,
      onTouchEnd: onTouchEndOrCancel,
      onTouchCancel: onTouchEndOrCancel,
    },
    handlePointerProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerUpOrCancel,
      onPointerCancel: onPointerUpOrCancel,
    },
  };
}
