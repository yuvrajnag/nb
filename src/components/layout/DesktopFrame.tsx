import { useEffect, useId, useState } from 'react';

interface Dimensions {
  w: number;
  h: number;
}

function measureViewport(): Dimensions {
  if (typeof window === 'undefined') {
    return { w: 1920, h: 1080 };
  }
  return {
    w: Math.max(1024, window.innerWidth || 1920),
    h: Math.max(540, window.innerHeight || 1080),
  };
}

/**
 * Fixed sci-fi viewport border for Desktop layout.
 * Computes exact coordinates to hug all 4 viewport edges at any desktop aspect ratio
 * (1920x1080, 1366x768, 1024x768, ultrawide) while keeping the 1920 design geometry exact.
 */
export function DesktopFrame() {
  const [dims, setDims] = useState<Dimensions>(measureViewport);
  const edgeGradId = useId();

  useEffect(() => {
    const onResize = () => setDims(measureViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Coordinate space: at vw <= 1920, W = 1920 and 1 SVG unit === 1 * var(--d).
  // At vw > 1920, scale = 1 so border still fills 100% of viewport width.
  const scale = Math.min(1, dims.w / 1920);
  const W = dims.w / scale;
  const H = dims.h / scale;

  const midX = W / 2;
  const r = (offset: number) => W - offset;
  const b = (offset: number) => H - offset;

  // Inner viewport cutout polygon path (matches nova-blaze-desktop.html exact geometry)
  const cutoutPath = [
    `M70 20H${midX - 370}L${midX - 342} 42H${midX + 342}L${midX + 370} 20H${r(70)}`,
    `L${r(20)} 70V${b(70)}L${r(70)} ${b(20)}H${midX + 290}L${midX + 265} ${b(38)}`,
    `H${midX - 265}L${midX - 290} ${b(20)}H70L20 ${b(70)}V70Z`,
  ].join('');

  const maskPath = `M0 0H${W}V${H}H0Z ${cutoutPath}`;

  // Top-left & top-right slanted green hash ticks (8 each)
  const leftTicks = Array.from({ length: 8 }, (_, idx) => ({
    x: midX - 520 + idx * 16,
    opacity: Number((1 - idx * 0.1).toFixed(2)),
  }));
  const rightTicks = Array.from({ length: 8 }, (_, idx) => ({
    x: midX + 520 - idx * 16,
    opacity: Number((1 - idx * 0.1).toFixed(2)),
  }));

  // Side horizontal micro-ticks (6 each side)
  const sideTicks = Array.from({ length: 6 }, (_, idx) => 450 + idx * 14);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 30,
        display: 'block',
      }}
    >
      <defs>
        <linearGradient id={edgeGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="0.5" stopColor="var(--frame-stroke)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>

      {/* Outer bezel mask obeying global outer background theme */}
      <path d={maskPath} fill="var(--outer)" fillRule="evenodd" />

      {/* Soft green ambient frame glow */}
      <path
        d={cutoutPath}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="7"
        strokeOpacity="0.12"
      />

      {/* Crisp dark-emerald frame stroke */}
      <path d={cutoutPath} fill="none" stroke="var(--frame-stroke)" strokeWidth="1.5" />

      {/* 4 bright green corner L-brackets */}
      <path d="M32 160V75L75 32H400" fill="none" stroke="var(--accent)" strokeWidth="3" />
      <path
        d={`M${r(400)} 32H${r(75)}L${r(32)} 75V160`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
      />
      <path
        d={`M32 ${b(160)}V${b(75)}L75 ${b(32)}H400`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
      />
      <path
        d={`M${r(400)} ${b(32)}H${r(75)}L${r(32)} ${b(75)}V${b(160)}`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
      />

      {/* Top & bottom center bright green trapezoid bars */}
      <path
        d={`M${midX - 320} 20H${midX + 320}L${midX + 302} 32H${midX - 302}Z`}
        fill="var(--accent)"
      />
      <path
        d={`M${midX - 170} ${b(24)}H${midX + 170}L${midX + 158} ${b(32)}H${midX - 158}Z`}
        fill="var(--accent)"
      />

      {/* Header bottom divider line with center notch */}
      <path
        d={`M44 138H${midX - 400}L${midX - 376} 150H${midX + 376}L${midX + 400} 138H${r(44)}`}
        fill="none"
        stroke={`url(#${edgeGradId})`}
        strokeWidth="1.5"
      />
      <path
        d={`M${midX - 100} 150H${midX + 100}L${midX + 88} 158H${midX - 88}Z`}
        fill="var(--accent)"
      />

      {/* Left & right vertical bright green bars */}
      <path
        d={`M20 220V420M20 ${b(420)}V${b(220)}`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="4"
      />
      <path
        d={`M${r(20)} 220V420M${r(20)} ${b(420)}V${b(220)}`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="4"
      />

      {/* Side ticks */}
      {sideTicks.map((y) => (
        <g key={y}>
          <path
            d={`M26 ${y}h8`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeOpacity="0.5"
          />
          <path
            d={`M${r(34)} ${y}h8`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeOpacity="0.5"
          />
        </g>
      ))}

      {/* Top diagonal hash marks */}
      {leftTicks.map((t) => (
        <path
          key={`lt-${t.x}`}
          d={`M${t.x} 26l-8 11`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeOpacity={t.opacity}
        />
      ))}
      {rightTicks.map((t) => (
        <path
          key={`rt-${t.x}`}
          d={`M${t.x} 26l8 11`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeOpacity={t.opacity}
        />
      ))}
    </svg>
  );
}
