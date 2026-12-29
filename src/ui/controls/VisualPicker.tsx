import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { HitLineStyle, ParticleType } from '../../core/style/schema';

/** Grupo de opciones con vista previa visual (patrón ARIA radiogroup con roving tabindex). */
export function VisualPicker<T extends string>(p: {
  label: string; value: T; options: { value: T; text: string; art: ReactNode }[];
  columns?: 2 | 3; hint?: string; onChange: (v: T) => void;
}) {
  const id = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = p.options.length;
    let next: number;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % n;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    else return;
    e.preventDefault();
    p.onChange(p.options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className="ctl">
      <div className="ctl-head"><span id={id}>{p.label}</span></div>
      <div className={`vis-grid cols-${p.columns ?? 3}`} role="radiogroup" aria-labelledby={id}>
        {p.options.map((o, i) => {
          const on = o.value === p.value;
          return (
            <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on}
              tabIndex={on ? 0 : -1} className={on ? 'vis-opt on' : 'vis-opt'}
              onClick={() => { if (!on) p.onChange(o.value); }} onKeyDown={(e) => onKeyDown(e, i)}>
              <span className="vis-art" aria-hidden="true">{o.art}</span>
              <span className="vis-name">{o.text}</span>
            </button>
          );
        })}
      </div>
      {p.hint && <p className="hint">{p.hint}</p>}
    </div>
  );
}

/** Mini vista previa de cada estilo de línea de impacto. Usa `currentColor` y la clase `hl-*`. */
export function HitLineArt({ kind }: { kind: HitLineStyle }) {
  return (
    <svg className={`hl-art hl-${kind}`} viewBox="0 0 72 32" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {kind === 'straight' && (
        <line x1="6" y1="16" x2="66" y2="16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {kind === 'neon' && (<>
        <line x1="6" y1="16" x2="66" y2="16" stroke="currentColor" strokeWidth="7" strokeLinecap="round" opacity=".4" className="hl-blur" />
        <line x1="6" y1="16" x2="66" y2="16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <line x1="6" y1="16" x2="66" y2="16" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".9" />
      </>)}
      {kind === 'mist' && (<>
        <ellipse cx="36" cy="16" rx="32" ry="5" fill="currentColor" opacity=".4" className="hl-blur" />
        <line x1="8" y1="16" x2="64" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".75" />
      </>)}
      {kind === 'fog' && (<>
        <ellipse cx="36" cy="16" rx="33" ry="9" fill="currentColor" opacity=".45" className="hl-blur" />
        <ellipse cx="36" cy="16" rx="27" ry="4" fill="currentColor" opacity=".65" className="hl-blur" />
        <line x1="8" y1="16" x2="64" y2="16" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".35" />
      </>)}
      {kind === 'electric' && (<>
        <path d="M6 16 L14 12 L20 19 L28 10 L36 20 L44 12 L52 18 L60 11 L66 16" fill="none" stroke="currentColor"
          strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" opacity=".4" className="hl-blur" />
        <path d="M6 16 L14 12 L20 19 L28 10 L36 20 L44 12 L52 18 L60 11 L66 16" fill="none" stroke="#fff"
          strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      </>)}
      {kind === 'static' && (<>
        <line x1="8" y1="16" x2="64" y2="16" stroke="currentColor" strokeWidth="1" opacity=".22" />
        <line x1="8" y1="13" x2="24" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".9" />
        <line x1="30" y1="19" x2="42" y2="19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".6" />
        <line x1="47" y1="12" x2="58" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".85" />
        <line x1="54" y1="20" x2="66" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".55" />
        <rect x="25" y="8" width="2" height="2" fill="currentColor" opacity=".7" />
        <rect x="62" y="15" width="2" height="2" fill="currentColor" opacity=".6" />
      </>)}
    </svg>
  );
}

/** Mini vista previa de cada tipo de partícula (silueta; el color y el brillo vienen del estilo real). */
export function ParticleArt({ type }: { type: ParticleType }) {
  return (
    <svg className="pa-art" viewBox="0 0 44 28" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {type === 'sparks' && (<g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M22 24 L11 6" /><path d="M22 24 L22 3" /><path d="M22 24 L33 6" /><path d="M22 24 L6 15" opacity=".6" /><path d="M22 24 L38 15" opacity=".6" />
        <circle cx="11" cy="6" r="1.2" fill="currentColor" stroke="none" /><circle cx="33" cy="6" r="1.2" fill="currentColor" stroke="none" />
      </g>)}
      {type === 'embers' && (<g fill="currentColor">
        <circle cx="12" cy="19" r="2.5" opacity=".85" /><circle cx="24" cy="10" r="3" /><circle cx="34" cy="17" r="2" opacity=".7" />
        <circle cx="19" cy="5" r="1.4" opacity=".55" /><circle cx="31" cy="24" r="1.5" opacity=".6" />
      </g>)}
      {type === 'trails' && (<g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M10 25 L19 5" opacity=".45" /><path d="M21 26 L30 4" opacity=".9" /><path d="M32 25 L38 9" opacity=".65" />
      </g>)}
      {type === 'stars' && (<g fill="currentColor">
        <path d="M20 4 L22.4 12 L30 14.5 L22.4 17 L20 25 L17.6 17 L10 14.5 L17.6 12 Z" />
        <path d="M35 5 L36 8 L39 9 L36 10 L35 13 L34 10 L31 9 L34 8 Z" opacity=".7" />
      </g>)}
      {type === 'friction' && (<g stroke="currentColor" strokeLinecap="round" fill="none">
        <path d="M5 20 L16 14" strokeWidth="2.2" /><path d="M8 24 L21 17" strokeWidth="1.6" opacity=".75" />
        <path d="M7 15 L15 11" strokeWidth="1.4" opacity=".55" />
        <circle cx="22" cy="13" r="1.4" fill="currentColor" stroke="none" /><circle cx="27" cy="9" r="1.1" fill="currentColor" stroke="none" opacity=".7" />
      </g>)}
      {type === 'electric' && (<g fill="currentColor">
        <path d="M25 3 L14 15 L21 15 L18 25 L31 11 L23 11 Z" />
      </g>)}
      {type === 'smoke' && (<g fill="currentColor" className="pa-blur">
        <circle cx="15" cy="20" r="5" opacity=".45" /><circle cx="24" cy="14" r="6" opacity=".5" /><circle cx="30" cy="7" r="4" opacity=".4" />
        <circle cx="33" cy="20" r="3" opacity=".3" />
      </g>)}
      {type === 'bubbles' && (<g stroke="currentColor" fill="none" strokeWidth="1.5">
        <circle cx="14" cy="18" r="5" /><circle cx="28" cy="11" r="6.5" opacity=".85" /><circle cx="34" cy="22" r="2.6" opacity=".7" />
        <circle cx="12" cy="16" r="1.1" fill="currentColor" stroke="none" opacity=".7" /><circle cx="26" cy="8.5" r="1.2" fill="currentColor" stroke="none" opacity=".7" />
      </g>)}
      {type === 'petals' && (<g fill="currentColor">
        <ellipse cx="14" cy="15" rx="3" ry="6" transform="rotate(-35 14 15)" opacity=".9" />
        <ellipse cx="27" cy="11" rx="2.7" ry="5.5" transform="rotate(25 27 11)" opacity=".7" />
        <ellipse cx="33" cy="21" rx="2.4" ry="5" transform="rotate(-60 33 21)" opacity=".55" />
      </g>)}
      {type === 'fireflies' && (<g fill="currentColor">
        <circle cx="12" cy="16" r="4.5" opacity=".22" /><circle cx="12" cy="16" r="1.7" />
        <circle cx="27" cy="9" r="5" opacity=".22" /><circle cx="27" cy="9" r="1.9" />
        <circle cx="34" cy="21" r="4" opacity=".2" /><circle cx="34" cy="21" r="1.5" opacity=".9" />
      </g>)}
      {type === 'pixels' && (<g fill="currentColor">
        {[
          [12, 14, 1], [18, 14, .8], [24, 14, .55], [12, 8, .7], [24, 8, .9],
          [18, 20, .65], [30, 14, .75], [30, 20, .5], [6, 20, .45],
        ].map(([x, y, o]) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" opacity={o} />)}
      </g>)}
      {type === 'dust' && (<g fill="currentColor">
        {[
          [6, 7, .7], [13, 19, .5], [17, 9, .45], [22, 22, .7], [26, 13, .8], [31, 6, .5],
          [35, 18, .65], [39, 11, .4], [10, 24, .4], [29, 23, .5], [19, 4, .35], [38, 24, .45],
        ].map(([x, y, o]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" opacity={o} />)}
      </g>)}
    </svg>
  );
}
