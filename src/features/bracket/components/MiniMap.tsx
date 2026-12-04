import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { BracketLayout, Match } from '../engine/types';
import type { PanZoomTransform } from '../hooks/usePanZoom';
import styles from './BracketCanvas.module.css';

interface MiniMapProps {
  layout: BracketLayout;
  matchesById: Map<string, Match>;
  view: PanZoomTransform;
  viewportSize: { width: number; height: number };
  onNavigateToPoint: (contentX: number, contentY: number) => void;
}

const MAP_W = 196;
const MAP_H = 112;

export function MiniMap({
  layout,
  matchesById,
  view,
  viewportSize,
  onNavigateToPoint,
}: MiniMapProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const scaleX = MAP_W / Math.max(1, layout.width);
  const scaleY = MAP_H / Math.max(1, layout.height);
  const mapScale = Math.min(scaleX, scaleY);
  const offsetX = (MAP_W - layout.width * mapScale) / 2;
  const offsetY = (MAP_H - layout.height * mapScale) / 2;

  // Visible viewport box in world coordinates
  const visX = -view.x / view.scale;
  const visY = -view.y / view.scale;
  const visW = viewportSize.width / view.scale;
  const visH = viewportSize.height / view.scale;

  const vpLeft = Math.max(0, offsetX + visX * mapScale);
  const vpTop = Math.max(0, offsetY + visY * mapScale);
  const vpRight = Math.min(MAP_W, offsetX + (visX + visW) * mapScale);
  const vpBottom = Math.min(MAP_H, offsetY + (visY + visH) * mapScale);
  const vpW = Math.max(14, vpRight - vpLeft);
  const vpH = Math.max(10, vpBottom - vpTop);

  const jumpFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = boxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const worldX = (localX - offsetX) / mapScale;
      const worldY = (localY - offsetY) / mapScale;
      onNavigateToPoint(
        Math.min(layout.width, Math.max(0, worldX)),
        Math.min(layout.height, Math.max(0, worldY)),
      );
    },
    [layout.width, layout.height, mapScale, offsetX, offsetY, onNavigateToPoint],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    jumpFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    jumpFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    draggingRef.current = false;
  };

  return (
    <div
      ref={boxRef}
      className={styles.miniMap}
      role="region"
      aria-label="Bracket overview minimap"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <svg width={MAP_W} height={MAP_H} viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">
        {layout.rects.map((r) => {
          const m = matchesById.get(r.matchId);
          let fill = 'rgba(149, 160, 204, 0.25)';
          if (m?.status === 'done') fill = 'rgba(125, 136, 243, 0.72)';
          else if (m?.status === 'live') fill = 'rgba(61, 224, 255, 0.85)';
          else if (m?.status === 'ready') fill = 'rgba(255, 184, 77, 0.72)';
          else if (m?.status === 'bye') fill = 'rgba(149, 160, 204, 0.14)';
          return (
            <rect
              key={r.matchId}
              x={offsetX + r.x * mapScale}
              y={offsetY + r.y * mapScale}
              width={Math.max(2.5, r.w * mapScale)}
              height={Math.max(2, r.h * mapScale)}
              fill={fill}
              rx={1}
            />
          );
        })}

        <rect
          x={vpLeft}
          y={vpTop}
          width={vpW}
          height={vpH}
          fill="rgba(125, 136, 243, 0.12)"
          stroke="#7D88F3"
          strokeWidth={1.4}
        />
      </svg>
    </div>
  );
}
