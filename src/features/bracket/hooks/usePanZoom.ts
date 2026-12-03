import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type WheelEvent as ReactWheelEvent,
} from 'react';

export interface PanZoomTransform {
  x: number;
  y: number;
  scale: number;
}

const MIN_SCALE = 0.25;
const MAX_SCALE = 2.5;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/**
 * 60fps transform-driven pan & zoom hook supporting:
 * - Click-drag / 1-finger touch pan
 * - 2-finger touch pinch-zoom
 * - Ctrl/Cmd + wheel zoom (centered on cursor)
 * - Fit-to-screen, zoom +/-, reset, and centerOnRect
 * Writes transform directly to stageRef during gestures to avoid re-rendering 100 match cards on every pixel move.
 */
export function usePanZoom(
  viewportRef: RefObject<HTMLDivElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
) {
  const transformRef = useRef<PanZoomTransform>({ x: 0, y: 0, scale: 1 });
  const [view, setView] = useState<PanZoomTransform>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    scale: number;
    midX: number;
    midY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const dragStartRef = useRef<{
    px: number;
    py: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const lastDragEndRef = useRef<number>(0);
  const syncTimerRef = useRef<number | null>(null);

  const applyImmediate = useCallback((next: PanZoomTransform, syncReact = false) => {
    transformRef.current = next;
    const stage = stageRef.current;
    if (stage) {
      stage.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) scale3d(${next.scale}, ${next.scale}, 1)`;
    }
    if (syncReact) {
      setView(next);
    } else {
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        setView({ ...transformRef.current });
      }, 90);
    }
  }, [stageRef]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const fitToContent = useCallback(
    (contentW: number, contentH: number, minReadableScale = 0.25) => {
      const vp = viewportRef.current;
      if (!vp || contentW <= 0 || contentH <= 0) return;
      const rect = vp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const pad = 28;
      const scaleX = (rect.width - pad * 2) / contentW;
      const scaleY = (rect.height - pad * 2) / contentH;
      const rawScale = Math.min(scaleX, scaleY, 1.15);
      const scale = clamp(Math.max(rawScale, minReadableScale), MIN_SCALE, MAX_SCALE);

      const scaledW = contentW * scale;
      const scaledH = contentH * scale;
      const x = scaledW < rect.width ? Math.round((rect.width - scaledW) / 2) : pad;
      const y = scaledH < rect.height ? Math.round((rect.height - scaledH) / 2) : pad;

      applyImmediate({ x, y, scale }, true);
    },
    [viewportRef, applyImmediate],
  );

  const zoomBy = useCallback(
    (deltaFactor: number, anchorClientX?: number, anchorClientY?: number) => {
      const vp = viewportRef.current;
      const cur = transformRef.current;
      const nextScale = clamp(cur.scale * deltaFactor, MIN_SCALE, MAX_SCALE);
      if (Math.abs(nextScale - cur.scale) < 0.001) return;

      let cx = 0;
      let cy = 0;
      if (vp) {
        const rect = vp.getBoundingClientRect();
        cx = anchorClientX !== undefined ? anchorClientX - rect.left : rect.width / 2;
        cy = anchorClientY !== undefined ? anchorClientY - rect.top : rect.height / 2;
      }

      const ratio = nextScale / cur.scale;
      const nextX = cx - (cx - cur.x) * ratio;
      const nextY = cy - (cy - cur.y) * ratio;

      applyImmediate({ x: Math.round(nextX), y: Math.round(nextY), scale: nextScale }, true);
    },
    [viewportRef, applyImmediate],
  );

  const resetZoom = useCallback(() => {
    applyImmediate({ x: 24, y: 24, scale: 1 }, true);
  }, [applyImmediate]);

  const panBy = useCallback(
    (dx: number, dy: number) => {
      const cur = transformRef.current;
      applyImmediate({ x: cur.x + dx, y: cur.y + dy, scale: cur.scale }, true);
    },
    [applyImmediate],
  );

  const centerOnPoint = useCallback(
    (contentX: number, contentY: number, targetScale?: number) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      const cur = transformRef.current;
      const scale = targetScale !== undefined ? clamp(targetScale, MIN_SCALE, MAX_SCALE) : Math.max(cur.scale, 0.85);
      const x = Math.round(rect.width / 2 - contentX * scale);
      const y = Math.round(rect.height / 2 - contentY * scale);
      applyImmediate({ x, y, scale }, true);
    },
    [viewportRef, applyImmediate],
  );

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    // Do not hijack interactive button/input clicks inside cards
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, select, textarea, a')) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        px: e.clientX,
        py: e.clientY,
        origX: transformRef.current.x,
        origY: transformRef.current.y,
        moved: false,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const vp = viewportRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (vp?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (vp?.top ?? 0);
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        scale: transformRef.current.scale,
        midX,
        midY,
        origX: transformRef.current.x,
        origY: transformRef.current.y,
      };
      dragStartRef.current = null;
      setIsDragging(true);
    }
  }, [viewportRef]);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const start = pinchStartRef.current;
        const nextScale = clamp(start.scale * (dist / start.dist), MIN_SCALE, MAX_SCALE);
        const ratio = nextScale / start.scale;
        const nextX = start.midX - (start.midX - start.origX) * ratio;
        const nextY = start.midY - (start.midY - start.origY) * ratio;
        applyImmediate({ x: Math.round(nextX), y: Math.round(nextY), scale: nextScale }, false);
      } else if (pointersRef.current.size === 1 && dragStartRef.current) {
        const start = dragStartRef.current;
        const dx = e.clientX - start.px;
        const dy = e.clientY - start.py;
        if (!start.moved) {
          if (Math.hypot(dx, dy) < 6) return;
          start.moved = true;
          setIsDragging(true);
          try {
            e.currentTarget.setPointerCapture?.(e.pointerId);
          } catch {
            // ignore
          }
        }
        applyImmediate(
          {
            x: Math.round(start.origX + dx),
            y: Math.round(start.origY + dy),
            scale: transformRef.current.scale,
          },
          false,
        );
      }
    },
    [applyImmediate],
  );

  const onPointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      if (dragStartRef.current?.moved) {
        lastDragEndRef.current = Date.now();
      }
      dragStartRef.current = null;
      setIsDragging(false);
      setView({ ...transformRef.current });
    }
  }, []);

  const recentlyDragged = useCallback(() => {
    return Date.now() - lastDragEndRef.current < 160;
  }, []);

  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        zoomBy(factor, e.clientX, e.clientY);
      }
    },
    [zoomBy],
  );

  return {
    view,
    isDragging,
    recentlyDragged,
    fitToContent,
    zoomBy,
    resetZoom,
    panBy,
    centerOnPoint,
    setTransform: applyImmediate,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onWheel,
    },
  };
}
