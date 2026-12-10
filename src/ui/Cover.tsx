import { useState } from 'react';

const PALETTES: [string, string][] = [
  ['#1D6BAE', '#D3271D'], ['#D3271D', '#F2C12E'], ['#F2C12E', '#1D6BAE'], ['#2E2A26', '#D3271D'],
  ['#7C3B8F', '#F2C12E'], ['#1F8A70', '#F2EADB'], ['#E36414', '#161311'], ['#3A4E9C', '#E9C46A'],
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

interface Props {
  seed: string;
  title: string;
  label?: string;
  src?: string;
  large?: boolean;
  /** Caption above the number in the corner box. */
  boxLabel?: string;
  children?: React.ReactNode;
}

/** A real cover image when the catalog has one, otherwise generated flat-colour art that is stable per issue. */
export function Cover({ seed, title, label, src, large, boxLabel = 'NO.', children }: Props) {
  const [failed, setFailed] = useState(false);
  const h = hash(seed);
  const [c1, c2] = PALETTES[h % PALETTES.length];
  const style = { '--c1': c1, '--c2': c2, '--ang': `${100 + ((h >> 8) % 160)}deg` } as React.CSSProperties;
  const showImg = src && !failed;
  return (
    <div className={`cover${showImg ? '' : ' art'}${large ? ' lg' : ''}`} style={style}>
      {showImg ? (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <>
          <div className="title-band">{title}</div>
          {label !== undefined && (
            <div className="pricebox">
              {boxLabel}
              <b>{label}</b>
            </div>
          )}
        </>
      )}
      {children}
    </div>
  );
}
