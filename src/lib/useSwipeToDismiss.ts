"use client";

import { useEffect, useRef, useState } from "react";

interface SwipeToDismissResult {
  scrollRef: React.RefObject<HTMLDivElement>;
  dragY: number;
  isDragging: boolean;
  isClosing: boolean;
  backdropStyle: React.CSSProperties;
  sheetStyle: React.CSSProperties;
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
 * - Dragging down on the top handle/header always pulls the sheet down (touch & mouse).
 * - Dragging down on the scrollable body engages dismiss cleanly only when scrolled to the top (`scrollTop <= 1`).
 */
export function useSwipeToDismiss(
  isOpen: boolean,
  onClose: () => void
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
    if (!isOpen) {
      setDragY(0);
      setIsDragging(false);
      setIsClosing(false);
      touchStateRef.current = null;
      mouseStateRef.current = null;
    }
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen]);

  const finishDrag = (dy: number, startTime: number) => {
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = dy / elapsed;
    setIsDragging(false);
    if (dy > 82 || (dy > 34 && velocity > 0.4)) {
      setIsClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        onClose();
      }, 175);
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
      // If user scrolls upward or swipes horizontally, yield to native scroll
      if (dy < -6 || Math.abs(dx) > Math.abs(dy) + 6) {
        st.canDrag = false;
        return;
      }
      if (dy > 8 && dy > Math.abs(dx) * 1.1) {
        // Re-verify scrollTop right before engaging dismiss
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

  const fadeRatio = isClosing ? 0 : Math.max(0.15, 1 - dragY / 360);

  return {
    scrollRef,
    dragY,
    isDragging,
    isClosing,
    backdropStyle: {
      opacity: fadeRatio,
      transition: isDragging ? "none" : "opacity 180ms ease-out",
    },
    sheetStyle: {
      transform: isClosing
        ? "translate3d(0, 100%, 0)"
        : dragY > 0
        ? `translate3d(0, ${dragY}px, 0)`
        : "translate3d(0, 0, 0)",
      transition: isDragging
        ? "none"
        : isClosing
        ? "transform 175ms ease-in"
        : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
    },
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
