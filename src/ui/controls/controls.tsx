import { useId, useState, type CSSProperties } from 'react';
import { HexColorPicker } from 'react-colorful';
import { t } from '../../i18n';

const fmt = (v: number, digits: number) => v.toFixed(digits).replace('.', ',');

function Head({ id, label, shown, changed, onReset }: { id: string; label: string; shown?: string; changed: boolean; onReset: () => void }) {
  return (
    <div className="ctl-head">
      <span id={id}>{label}</span>
      <span className="muted num">{shown}</span>
      <button type="button" className="reset" title={t.common.reset} aria-label={`${t.common.reset}: ${label}`} disabled={!changed} onClick={onReset}>↺</button>
    </div>
  );
}

export function Slider(p: {
  label: string; value: number; def: number; min: number; max: number;
  step?: number; unit?: string; hint?: string; format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const step = p.step ?? 0.01;
  const stepText = String(step);
  const digits = Math.min(2, stepText.includes('.') ? stepText.length - stepText.indexOf('.') - 1 : 0);
  const fill = Math.min(100, Math.max(0, ((p.value - p.min) / (p.max - p.min)) * 100)); // tramo relleno de la pista (solo estilo)
  const shown = p.format ? p.format(p.value) : `${fmt(p.value, digits)}${p.unit ?? ''}`;
  return (
    <div className="ctl">
      <Head id={id} label={p.label} shown={shown} changed={p.value !== p.def} onReset={() => p.onChange(p.def)} />
      <input type="range" min={p.min} max={p.max} step={step} value={p.value} style={{ '--fill': `${fill}%` } as CSSProperties}
        aria-labelledby={id} aria-valuetext={shown}
        onChange={(e) => p.onChange(Number(e.target.value))} />
      {p.hint && <p className="hint">{p.hint}</p>}
    </div>
  );
}

/** Acepta "#rgb", "rgb", "#rrggbb" o "rrggbb" y devuelve "#rrggbb" (minúsculas), o null si no es válido. */
function normalizeHex(raw: string): string | null {
  const v = raw.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) return '#' + v.split('').map((c) => c + c).join('');
  if (/^[0-9a-f]{6}$/.test(v)) return '#' + v;
  return null;
}

export function ColorField(p: { label: string; value: string; def: string; hint?: string; onChange: (v: string) => void }) {
  const id = useId();
  const errId = `${id}-err`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // texto en edición; null = mostrar el valor real
  const shown = draft ?? p.value;
  const bad = draft !== null && normalizeHex(draft) === null;
  return (
    <div className="ctl">
      <Head id={id} label={p.label} changed={p.value !== p.def} onReset={() => { setDraft(null); p.onChange(p.def); }} />
      <div className={bad ? 'swatch bad' : 'swatch'}>
        <button type="button" className="sw-btn" title={t.common.pickColor} aria-label={`${t.common.pickColor}: ${p.label}`}
          aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <i style={{ background: p.value }} />
        </button>
        <input className={bad ? 'hex num bad' : 'hex num'} value={shown} maxLength={7} spellCheck={false}
          aria-label={p.label} aria-invalid={bad || undefined} aria-describedby={bad ? errId : undefined}
          onChange={(e) => {
            setDraft(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex) p.onChange(hex); // solo se aplica cuando el valor ya es válido
          }}
          onBlur={() => setDraft(null)} // si quedó incompleto, vuelve al último valor válido
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      </div>
      {bad && <p id={errId} className="hint err">{t.common.invalidHex}</p>}
      {p.hint && <p className="hint">{p.hint}</p>}
      {open && <HexColorPicker color={p.value} onChange={(v) => { setDraft(null); p.onChange(v); }} />}
    </div>
  );
}

export function Toggle(p: { label: string; value: boolean; hint?: string; onChange: (v: boolean) => void }) {
  return (
    <div className="ctl">
      <label className="toggle">
        <span>{p.label}</span>
        <input type="checkbox" checked={p.value} onChange={(e) => p.onChange(e.target.checked)} />
      </label>
      {p.hint && <p className="hint">{p.hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>(p: {
  label: string; value: T; options: { value: T; text: string }[]; wrap?: boolean; hint?: string; onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <div className="ctl-head"><span id={id}>{p.label}</span></div>
      <div className={p.wrap ? 'seg wrap' : 'seg'} role="group" aria-labelledby={id}>
        {p.options.map((o) => (
          <button type="button" key={o.value} className={o.value === p.value ? 'on' : ''} aria-pressed={o.value === p.value}
            onClick={() => p.onChange(o.value)}>
            {o.text}
          </button>
        ))}
      </div>
      {p.hint && <p className="hint">{p.hint}</p>}
    </div>
  );
}
