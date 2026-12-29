import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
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
  const popId = `${id}-pop`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // texto en edición; null = mostrar el valor real
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const shown = draft ?? p.value;
  const bad = draft !== null && normalizeHex(draft) === null;

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    setPos(null);
    if (restoreFocus) btnRef.current?.focus({ preventScroll: true });
  }, []);

  // Clic fuera o Escape cierran el popover; Escape devuelve el foco al botón que lo abrió
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (target && (popRef.current?.contains(target) || btnRef.current?.contains(target))) return;
      close(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      close(true);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, close]);

  // Posición fija junto al botón: debajo si cabe, encima si no; siempre dentro de la ventana
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const btn = btnRef.current;
      const pop = popRef.current;
      if (!btn || !pop) return;
      const r = btn.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      const w = pop.offsetWidth, h = pop.offsetHeight;
      const margin = 8, gap = 6;
      // Si el botón salió de la ventana o del panel con scroll, el popover se cierra
      const scroller = btn.closest('.panel');
      const sr = scroller?.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw
        && (!sr || (r.bottom > sr.top && r.top < sr.bottom && r.right > sr.left && r.left < sr.right));
      if (!visible) { close(false); return; }
      const left = Math.min(Math.max(margin, r.left), Math.max(margin, vw - margin - w));
      let top = r.bottom + gap;
      if (top + h > vh - margin) top = Math.max(margin, r.top - gap - h);
      setPos((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, close]);

  // Ya visible (tras calcular la posición), el foco entra en el popover para poder cerrarlo con Escape
  useEffect(() => {
    if (!open || !pos) return;
    const pop = popRef.current;
    if (pop && !pop.contains(document.activeElement)) pop.focus({ preventScroll: true });
  }, [open, pos]);

  return (
    <div className="ctl">
      <Head id={id} label={p.label} changed={p.value !== p.def} onReset={() => { setDraft(null); p.onChange(p.def); }} />
      <div className={bad ? 'swatch bad' : 'swatch'}>
        <button ref={btnRef} type="button" className="sw-btn" title={t.common.pickColor} aria-label={`${t.common.pickColor}: ${p.label}`}
          aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popId : undefined}
          onClick={() => { if (open) close(true); else setOpen(true); }}>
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
      {open && createPortal(
        <div ref={popRef} id={popId} className="color-pop" role="dialog" aria-label={`${t.common.pickColor}: ${p.label}`}
          tabIndex={-1} style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}>
          <HexColorPicker color={p.value} onChange={(v) => { setDraft(null); p.onChange(v); }} />
          <div className="color-pop-foot">
            <i style={{ background: p.value }} aria-hidden="true" />
            <span className="num">{p.value}</span>
            <button type="button" className="btn color-pop-done" onClick={() => close(true)}>{t.common.done}</button>
          </div>
        </div>,
        document.body,
      )}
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
