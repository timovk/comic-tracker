import type { Category, SealShape } from '../achievements/definitions';

const FILL: Record<Category, string> = {
  milestone: 'var(--red)',
  completion: 'var(--blue)',
  character: 'var(--yellow)',
  era: 'var(--red)',
  habit: 'var(--blue)',
  secret: 'var(--yellow)',
};

function burst(cx: number, cy: number, r1: number, r2: number, points: number) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

interface Props {
  shape: SealShape;
  category: Category;
  mark: string;
  locked?: boolean;
  /** Fixed colours for use on the yellow toast regardless of theme. */
  onToast?: boolean;
}

/** Printed trophy seal. Locked seals are uninked dashed outlines. */
export function Seal({ shape, category, mark, locked, onToast }: Props) {
  const ink = onToast ? '#161311' : locked ? 'var(--ink-soft)' : 'var(--ink)';
  const paper = onToast ? '#F2EADB' : 'var(--paper)';
  const fill = locked ? 'none' : onToast ? '#D3271D' : FILL[category];
  const dash = locked ? '5 4' : undefined;
  const sw = 2.5;
  const fontSize = mark.length > 4 ? 15 : mark.length > 3 ? 19 : 26;
  const text = (
    <text x="60" y={62 + fontSize * 0.35} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={fontSize} fill={locked ? 'var(--ink-soft)' : ink}>
      {mark}
    </text>
  );

  switch (shape) {
    case 'burst':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <polygon points={burst(60, 60, 54, 42, 14)} fill={fill} stroke={ink} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" />
          <circle cx="60" cy="60" r="33" fill={locked ? 'none' : paper} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
          {!locked && <circle cx="60" cy="60" r="28" fill="none" stroke={ink} strokeWidth="1" />}
          {text}
        </svg>
      );
    case 'frame':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <g transform="rotate(-6 60 60)">
            <rect x="12" y="20" width="96" height="80" fill={fill} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
            <rect x="21" y="29" width="78" height="62" fill={locked ? 'none' : paper} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
            {text}
          </g>
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <polygon points="60,6 114,60 60,114 6,60" fill={fill} stroke={ink} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" />
          <polygon points="60,24 96,60 60,96 24,60" fill={locked ? 'none' : paper} stroke={ink} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" />
          {text}
        </svg>
      );
    case 'ring':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill={fill} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
          <circle cx="60" cy="60" r="40" fill={locked ? 'none' : paper} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
          {!locked && <circle cx="60" cy="60" r="46" fill="none" stroke={ink} strokeWidth="1" strokeDasharray="2 3" />}
          {text}
        </svg>
      );
    case 'ticket':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M10 28 H110 V48 a12 12 0 0 0 0 24 V92 H10 V72 a12 12 0 0 0 0 -24 Z" fill={fill} stroke={ink} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" />
          <rect x="26" y="38" width="68" height="44" fill={locked ? 'none' : paper} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
          {text}
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <polygon points={burst(60, 62, 56, 26, 5)} fill={fill} stroke={ink} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" />
          <circle cx="60" cy="63" r="24" fill={locked ? 'none' : paper} stroke={ink} strokeWidth={sw} strokeDasharray={dash} />
          <text x="60" y={63 + Math.min(fontSize, 17) * 0.35} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={Math.min(fontSize, 17) - (mark.length > 4 ? 4 : 0)} fill={locked ? 'var(--ink-soft)' : ink}>
            {locked ? '?' : mark}
          </text>
        </svg>
      );
  }
}
