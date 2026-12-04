import { useEffect, useId, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface ZenoDancingRobotProps {
  className?: string;
}

const PERIOD = 1.2; // seconds per floss loop
const FRONT: ReadonlyArray<'L' | 'R'> = ['L', 'L', 'R', 'R'];

// cubic-bezier(0.45, 0.05, 0.55, 0.95)
function ease(x: number): number {
  const b = (t: number, p1: number, p2: number) =>
    3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i += 1) {
    const m = (lo + hi) / 2;
    if (b(m, 0.45, 0.55) < x) lo = m;
    else hi = m;
  }
  return b((lo + hi) / 2, 0.05, 0.95);
}

// side: +1 = arms on screen-right / hips left, -1 = the reverse
function sideAt(p: number): number {
  const q = p * 4;
  const i = Math.floor(q) % 4;
  const from = i % 2 === 0 ? -1 : 1;
  return from * (1 - 2 * ease(q - Math.floor(q)));
}

// Precompute periodic antenna spring wobble once at module load
const SPRING_STEPS = 240;
const ANTENNA_SPRING: number[] = (() => {
  const out: number[] = [];
  let x = 0;
  let v = 0;
  for (let n = 0; n < SPRING_STEPS * 8; n += 1) {
    const target = sideAt((n % SPRING_STEPS) / SPRING_STEPS) * 9;
    v += (420 * (target - x) - 13 * v) * (PERIOD / SPRING_STEPS);
    x += v * (PERIOD / SPRING_STEPS);
    if (n >= SPRING_STEPS * 7) out.push(x - target);
  }
  return out;
})();

/** Animated chibi Zeno robot doing the floss dance (from robot-floss.html) */
export function ZenoDancingRobot({ className }: ZenoDancingRobotProps) {
  const uid = useId().replace(/:/g, '');
  const armId = `zarm-${uid}`;
  const pxId = `zpx-${uid}`;
  const auraId = `zaura-${uid}`;

  const reducedMotion = usePrefersReducedMotion();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const torsoRef = useRef<SVGGElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const antLRef = useRef<SVGGElement | null>(null);
  const antRRef = useRef<SVGGElement | null>(null);
  const frontLRef = useRef<SVGGElement | null>(null);
  const frontRRef = useRef<SVGGElement | null>(null);
  const backLRef = useRef<SVGGElement | null>(null);
  const backRRef = useRef<SVGGElement | null>(null);
  const legLRef = useRef<SVGGElement | null>(null);
  const legRRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const leds = Array.from(svg.querySelectorAll<SVGElement>('[data-zeno-led]'));
    const notes = Array.from(svg.querySelectorAll<SVGGElement>('[data-zeno-note]'));

    const draw = (p: number, rest: boolean) => {
      const s = rest ? 0 : sideAt(p);
      const pop = rest ? 0 : Math.abs(s);
      const beat = rest ? 0 : 1;
      const dx = -s * 52;
      const dy = beat * (pop * 14 - (1 - pop) * 14);
      const sy = 1 + beat * (0.045 * (1 - pop) - 0.035 * pop);
      const lean = s * 6;

      torsoRef.current?.setAttribute(
        'transform',
        `translate(${637 + dx} ${1140 + dy}) rotate(${lean}) scale(${2 - sy} ${sy}) translate(-637 -1140)`,
      );

      const a = (lean * Math.PI) / 180;
      const world = (px: number, py: number): [number, number] => {
        const X = (px - 637) * (2 - sy);
        const Y = (py - 1140) * sy;
        return [
          637 + dx + X * Math.cos(a) - Y * Math.sin(a),
          1140 + dy + X * Math.sin(a) + Y * Math.cos(a),
        ];
      };

      const [nx, ny] = world(637, 905);
      headRef.current?.setAttribute(
        'transform',
        `translate(${nx} ${ny - beat * (1 - pop) * 8}) rotate(${s * 5}) translate(-637 -905)`,
      );

      const wob = rest
        ? 0
        : ANTENNA_SPRING[Math.floor(p * SPRING_STEPS) % SPRING_STEPS] * 1.8;
      antLRef.current?.setAttribute('transform', `rotate(${wob} 220 420)`);
      antRRef.current?.setAttribute('transform', `rotate(${wob} 1054 420)`);

      const front = FRONT[Math.round(p * 4) % 4];
      const armPairs: Array<
        ['L' | 'R', number, SVGGElement | null, SVGGElement | null]
      > = [
        ['L', -1, frontLRef.current, backLRef.current],
        ['R', 1, frontRRef.current, backRRef.current],
      ];

      for (const [k, dir, fEl, bEl] of armPairs) {
        const [ax, ay] = world(637 + dir * 122, 945);
        const isFront = rest || front === k;
        const ang = rest
          ? -dir * 37
          : -s * (s * dir > 0 ? 82 : 62) - dir * 14 * (1 - pop);
        const t = `translate(${ax} ${ay}) rotate(${ang}) scale(1 ${1 + 0.18 * pop})`;
        fEl?.setAttribute('transform', t);
        bEl?.setAttribute('transform', t);
        fEl?.setAttribute('display', isFront ? 'inline' : 'none');
        bEl?.setAttribute('display', isFront ? 'none' : 'inline');
      }

      const legPairs: Array<[number, SVGGElement | null]> = [
        [-1, legLRef.current],
        [1, legRRef.current],
      ];

      for (const [dir, legEl] of legPairs) {
        const [hx, hy] = world(637 + dir * 75, 1125);
        const ex = hx - (637 + dir * 75);
        const ey = hy - 1125;
        const h = 1282 - 1125;
        const c = -ex / h;
        const d = 1 - ey / h;
        const lift = Math.max(0, s * dir);
        legEl?.setAttribute(
          'transform',
          `rotate(${-dir * 9 * lift} ${637 + dir * 200} 1282) matrix(1 0 ${c} ${d} ${-c * 1282} ${(1 - d) * 1282})`,
        );
      }

      const glow = rest ? 1 : 0.6 + 0.4 * pop;
      for (const el of leds) {
        el.style.opacity = String(glow);
      }
    };

    const drawNotes = (p: number) => {
      notes.forEach((el, i) => {
        const x = Number(el.dataset.x ?? 0);
        const y = Number(el.dataset.y ?? 0);
        const k = Number(el.dataset.k ?? 1);
        const ph = Number(el.dataset.ph ?? 0);
        const t = (p + ph) % 1;
        const wave = Math.sin(t * Math.PI * 2 + i);
        const size = k * (0.6 + 0.4 * Math.min(1, t * 4));
        el.setAttribute(
          'transform',
          `translate(${x + wave * 18} ${y + 70 - t * 140}) rotate(${wave * 14}) scale(${size})`,
        );
        el.style.opacity = String(Math.min(1, Math.sin(t * Math.PI) * 1.8));
      });
    };

    if (reducedMotion) {
      draw(0, true);
      drawNotes(0.25);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = ((((now - start) / 1000) % PERIOD) + PERIOD) % PERIOD / PERIOD;
      draw(p, false);
      drawNotes(p);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <svg
      ref={svgRef}
      viewBox="-210 30 1694 1330"
      className={className}
      role="img"
      aria-label="Zeno AI bot dancing"
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="56%" r="48%">
          <stop offset="0%" stopColor="#3474F7" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#4E4BDD" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#010615" stopOpacity="0" />
        </radialGradient>
        <g id={armId}>
          <path
            d="M-45 62 C-48 15 -40 -30 0 -32 C40 -30 48 15 45 62 L50 118 L-50 118Z"
            fill="#F4F6FF"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            d="M-42 25 C-40 -15 -25 -32 0 -32 C25 -32 40 -15 42 25 Q0 48 -42 25Z"
            fill="#3B486B"
          />
          <path
            d="M-52 112 Q0 98 52 112 C66 165 48 214 0 214 C-48 214 -66 165 -52 112Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
        </g>
        <pattern id={pxId} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#2144D2" />
          <rect width="9" height="9" rx="2" fill="#74AEF8" />
        </pattern>
      </defs>

      {/* Subtle Nova Blaze electric-blue halo behind Zeno */}
      <circle cx="637" cy="720" r="640" fill={`url(#${auraId})`} aria-hidden="true" />

      {/* Floating notes & sparkles harmonized with Zeno 2.0 palette */}
      <g aria-hidden="true">
        <g data-zeno-note data-x="-95" data-y="330" data-k="1.25" data-ph="0">
          <g fill="#74AEF8">
            <ellipse cx="-34" cy="34" rx="22" ry="17" transform="rotate(-20 -34 34)" />
            <ellipse cx="36" cy="22" rx="22" ry="17" transform="rotate(-20 36 22)" />
          </g>
          <path
            d="M-18 32V-32L52-46V20"
            fill="none"
            stroke="#74AEF8"
            strokeWidth="11"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path d="M-18-30L52-44" stroke="#74AEF8" strokeWidth="22" />
        </g>

        <g data-zeno-note data-x="1375" data-y="300" data-k="1.2" data-ph="0.12">
          <ellipse cx="-12" cy="32" rx="24" ry="18" transform="rotate(-20 -12 32)" fill="#8D89F1" />
          <path
            d="M8 28V-48Q46-36 42 0Q32-22 8-24"
            fill="#8D89F1"
            stroke="#8D89F1"
            strokeWidth="10"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>

        <g data-zeno-note data-x="-70" data-y="720" data-k="1.1" data-ph="0.5">
          <ellipse cx="-12" cy="32" rx="24" ry="18" transform="rotate(-20 -12 32)" fill="#C4C9FB" />
          <path
            d="M8 28V-48Q46-36 42 0Q32-22 8-24"
            fill="#C4C9FB"
            stroke="#C4C9FB"
            strokeWidth="10"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>

        <g data-zeno-note data-x="1345" data-y="700" data-k="1.2" data-ph="0.62">
          <g fill="#6F77F0">
            <ellipse cx="-34" cy="34" rx="22" ry="17" transform="rotate(-20 -34 34)" />
            <ellipse cx="36" cy="22" rx="22" ry="17" transform="rotate(-20 36 22)" />
          </g>
          <path
            d="M-18 32V-32L52-46V20"
            fill="none"
            stroke="#6F77F0"
            strokeWidth="11"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path d="M-18-30L52-44" stroke="#6F77F0" strokeWidth="22" />
        </g>

        <g data-zeno-note data-x="90" data-y="1100" data-k="1.15" data-ph="0.25">
          <g fill="#3474F7">
            <ellipse cx="-34" cy="34" rx="22" ry="17" transform="rotate(-20 -34 34)" />
            <ellipse cx="36" cy="22" rx="22" ry="17" transform="rotate(-20 36 22)" />
          </g>
          <path
            d="M-18 32V-32L52-46V20"
            fill="none"
            stroke="#3474F7"
            strokeWidth="11"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path d="M-18-30L52-44" stroke="#3474F7" strokeWidth="22" />
        </g>

        <g data-zeno-note data-x="1190" data-y="1110" data-k="1.15" data-ph="0.75">
          <ellipse cx="-12" cy="32" rx="24" ry="18" transform="rotate(-20 -12 32)" fill="#74AEF8" />
          <path
            d="M8 28V-48Q46-36 42 0Q32-22 8-24"
            fill="#74AEF8"
            stroke="#74AEF8"
            strokeWidth="10"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>

        <g data-zeno-note data-x="240" data-y="150" data-k="0.8" data-ph="0.7">
          <path d="M0 30C-52-4-36-42-14-38Q-3-36 0-24Q3-36 14-38C36-42 52-4 0 30Z" fill="#74AEF8" />
        </g>

        <g data-zeno-note data-x="1040" data-y="140" data-k="0.9" data-ph="0.37">
          <path d="M0-34Q6-6 34 0Q6 6 0 34Q-6 6-34 0Q-6-6 0-34Z" fill="#C4C9FB" />
        </g>

        <g data-zeno-note data-x="-110" data-y="980" data-k="0.8" data-ph="0.85">
          <path d="M0-34Q6-6 34 0Q6 6 0 34Q-6 6-34 0Q-6-6 0-34Z" fill="#3474F7" />
        </g>

        <g data-zeno-note data-x="1385" data-y="960" data-k="0.75" data-ph="0.35">
          <path d="M0 30C-52-4-36-42-14-38Q-3-36 0-24Q3-36 14-38C36-42 52-4 0 30Z" fill="#8D89F1" />
        </g>
      </g>

      <g ref={backLRef}>
        <use href={`#${armId}`} />
      </g>
      <g ref={backRRef}>
        <use href={`#${armId}`} />
      </g>

      <g ref={legLRef}>
        <path
          d="M522 1080 C470 1100 425 1180 418 1245 Q414 1282 460 1282 L572 1282 Q602 1280 605 1245 L615 1175 Q620 1148 645 1148 L645 1080Z"
          fill="#F4F6FF"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <path
          d="M420 1238 Q500 1226 605 1236 Q606 1282 570 1282 L460 1282 Q416 1282 420 1238Z"
          fill="#3B486B"
        />
        <path
          d="M508 1090 C468 1110 428 1178 421 1232 Q450 1246 478 1224 C522 1188 540 1135 528 1095Z"
          fill="#3B486B"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <ellipse
          data-zeno-led
          cx="468"
          cy="1167"
          rx="24"
          ry="43"
          transform="rotate(32 468 1167)"
          fill="#74AEF8"
        />
      </g>

      <g ref={legRRef}>
        <g transform="translate(1274 0) scale(-1 1)">
          <path
            d="M522 1080 C470 1100 425 1180 418 1245 Q414 1282 460 1282 L572 1282 Q602 1280 605 1245 L615 1175 Q620 1148 645 1148 L645 1080Z"
            fill="#F4F6FF"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            d="M420 1238 Q500 1226 605 1236 Q606 1282 570 1282 L460 1282 Q416 1282 420 1238Z"
            fill="#3B486B"
          />
          <path
            d="M508 1090 C468 1110 428 1178 421 1232 Q450 1246 478 1224 C522 1188 540 1135 528 1095Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <ellipse
            data-zeno-led
            cx="468"
            cy="1167"
            rx="24"
            ry="43"
            transform="rotate(32 468 1167)"
            fill="#74AEF8"
          />
        </g>
      </g>

      <g ref={torsoRef}>
        <path
          d="M545 885 L729 885 C765 940 775 1010 782 1065 L792 1125 C750 1135 720 1170 668 1160 Q650 1148 637 1148 Q624 1148 606 1160 C554 1170 524 1135 482 1125 L492 1065 C499 1010 509 940 545 885Z"
          fill="#F4F6FF"
        />
        <path
          d="M482 1125 L492 1065 C499 1010 509 940 545 885 L729 885 C765 940 775 1010 782 1065 L792 1125"
          fill="none"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <path
          d="M532 1000 C528 1105 746 1105 742 1000"
          fill="none"
          stroke="#C4C9FB"
          strokeWidth="5"
        />
        <path
          d="M552 890 C556 990 718 990 722 890Z"
          fill="#3B486B"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <path
          data-zeno-led
          d="M585 920 Q637 960 689 920"
          fill="none"
          stroke="#74AEF8"
          strokeWidth="15"
          strokeLinecap="round"
        />
      </g>

      <g ref={frontLRef}>
        <use href={`#${armId}`} />
      </g>
      <g ref={frontRRef}>
        <use href={`#${armId}`} />
      </g>

      <g ref={headRef}>
        <g ref={antLRef}>
          <path
            d="M137 215 C130 160 215 145 228 200 L272 405 L170 440 Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            data-zeno-led
            d="M159 232 L173 348"
            stroke="#74AEF8"
            strokeWidth="21"
            strokeLinecap="round"
          />
        </g>
        <g ref={antRRef}>
          <g transform="translate(1274 0) scale(-1 1)">
            <path
              d="M137 215 C130 160 215 145 228 200 L272 405 L170 440 Z"
              fill="#3B486B"
              stroke="#1B2866"
              strokeWidth="5"
            />
            <path
              data-zeno-led
              d="M159 232 L173 348"
              stroke="#74AEF8"
              strokeWidth="21"
              strokeLinecap="round"
            />
          </g>
        </g>

        <path
          d="M637 130 C860 130 1022 300 1022 560 C1022 790 900 905 637 905 C374 905 252 790 252 560 C252 300 414 130 637 130Z"
          fill="#3B486B"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <path
          d="M443 181 C500 146 560 130 637 130 C715 130 780 148 835 182 C812 250 815 320 840 365 C852 400 848 420 838 428 Q640 415 445 424 C440 395 448 370 460 335 C472 285 465 235 443 181Z"
          fill="#F4F6FF"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <g fill="none" stroke="#1B2866" strokeWidth="5">
          <path d="M450 355 C360 420 300 460 285 560 C274 650 280 730 306 790" />
          <path d="M838 355 C920 420 975 460 990 560 C1001 650 994 730 968 790" />
        </g>
        <path
          d="M392 798 C400 860 500 902 640 902 C780 902 880 860 888 798 Q640 825 392 798Z"
          fill="#F4F6FF"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <path
          d="M470 428 Q640 416 805 428 C912 438 972 520 972 620 C972 740 940 805 850 811 Q640 822 425 811 C335 805 305 740 305 620 C305 520 365 438 470 428Z"
          fill="#F4F6FF"
          stroke="#1B2866"
          strokeWidth="5"
        />
        <path
          d="M475 449 Q640 438 800 449 C892 457 948 530 946 630 C944 740 915 794 840 798 Q640 808 438 798 C360 794 334 740 332 630 C330 530 385 457 475 449Z"
          fill="#010615"
        />
        <g fill={`url(#${pxId})`}>
          <ellipse data-zeno-led cx="494" cy="660" rx="48" ry="72" />
          <ellipse data-zeno-led cx="774" cy="660" rx="48" ry="72" />
        </g>
        <path
          d="M381 731l17-19M408 732l17-19M845 732l17-19M872 731l17-19"
          stroke="#8D89F1"
          strokeWidth="12"
          strokeLinecap="round"
        />

        <g transform="translate(0 0)">
          <path
            d="M225 374 C262 362 280 385 280 440 L282 720 C278 780 255 800 222 790 Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            d="M235 378 C150 392 74 480 68 590 C74 700 140 775 222 790 C262 720 268 460 235 378Z"
            fill="#F4F6FF"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            d="M133 445 C78 462 52 525 52 590 C54 660 78 710 126 726 C175 665 180 515 133 445Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            data-zeno-led
            d="M137 442 C193 505 190 665 128 727"
            fill="none"
            stroke="#74AEF8"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <ellipse cx="76" cy="590" rx="24" ry="76" fill="#C4C9FB" />
        </g>

        <g transform="translate(1274 0) scale(-1 1)">
          <path
            d="M225 374 C262 362 280 385 280 440 L282 720 C278 780 255 800 222 790 Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            d="M235 378 C150 392 74 480 68 590 C74 700 140 775 222 790 C262 720 268 460 235 378Z"
            fill="#F4F6FF"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            d="M133 445 C78 462 52 525 52 590 C54 660 78 710 126 726 C175 665 180 515 133 445Z"
            fill="#3B486B"
            stroke="#1B2866"
            strokeWidth="5"
          />
          <path
            data-zeno-led
            d="M137 442 C193 505 190 665 128 727"
            fill="none"
            stroke="#74AEF8"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <ellipse cx="76" cy="590" rx="24" ry="76" fill="#C4C9FB" />
        </g>
      </g>
    </svg>
  );
}
