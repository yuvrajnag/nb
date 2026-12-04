import { memo } from 'react';
import type { ChampionNodeLayout, ConnectorLine } from '../engine/types';
import styles from './BracketCanvas.module.css';

interface ConnectorsProps {
  width: number;
  height: number;
  connectors: ConnectorLine[];
  championNode: ChampionNodeLayout | null;
  highlightedPlayerId: string | null;
}

export const Connectors = memo(function Connectors({
  width,
  height,
  connectors,
  championNode,
  highlightedPlayerId,
}: ConnectorsProps) {
  return (
    <svg
      className={styles.connectorsSvg}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        <filter id="nb-connector-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="2.5"
            floodColor="#7D88F3"
            floodOpacity="0.45"
          />
        </filter>
      </defs>

      {/* Idle connectors drawn first so active/highlighted lines layer cleanly on top */}
      {connectors.map((c) => {
        if (c.active) return null;
        return (
          <path
            key={c.id}
            d={c.path}
            fill="none"
            stroke="var(--bracket-stroke)"
            strokeWidth={1.75}
            strokeLinejoin="miter"
            strokeLinecap="square"
          />
        );
      })}

      {/* Active winner connectors */}
      {connectors.map((c) => {
        if (!c.active) return null;
        const isHighlighted =
          Boolean(highlightedPlayerId) && c.winnerId === highlightedPlayerId;
        return (
          <path
            key={c.id}
            d={c.path}
            fill="none"
            stroke={isHighlighted ? 'var(--gold)' : 'var(--green)'}
            strokeWidth={isHighlighted ? 3 : 2.25}
            strokeLinejoin="miter"
            strokeLinecap="square"
            filter={isHighlighted ? undefined : 'url(#nb-connector-glow)'}
          />
        );
      })}

      {/* Final -> Champion connector */}
      {championNode?.connectorPath && (
        <path
          d={championNode.connectorPath}
          fill="none"
          stroke={championNode.championId ? 'var(--gold)' : 'var(--bracket-stroke)'}
          strokeWidth={championNode.championId ? 2.6 : 1.75}
          strokeLinejoin="miter"
          strokeLinecap="square"
        />
      )}
    </svg>
  );
});
