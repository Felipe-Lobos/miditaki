import { useEffect, useRef, type ReactNode } from 'react';

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Modal accesible: role="dialog", fondo inerte, foco atrapado, Escape para cerrar y
 * devolución del foco al elemento que lo abrió. Sin `onClose` no se puede descartar
 * (p. ej. mientras se exporta).
 */
export function Modal(p: {
  labelledBy: string;
  onClose?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(p.onClose);
  useEffect(() => { onCloseRef.current = p.onClose; });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const app = document.querySelector<HTMLElement>('.app');
    app?.setAttribute('inert', '');

    const items = () => Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((n) => n.getClientRects().length > 0);

    el.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented || !onCloseRef.current) return;
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = items();
      if (list.length === 0) { e.preventDefault(); el.focus(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || active === el || !el.contains(active)) { e.preventDefault(); last.focus(); }
      } else if (active === last || !el.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);

    return () => {
      document.removeEventListener('keydown', onKey, true);
      app?.removeAttribute('inert');
      previous?.focus();
    };
  }, []);

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onCloseRef.current?.(); }}>
      <div
        ref={ref}
        className={p.className ? `modal ${p.className}` : 'modal'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={p.labelledBy}
        tabIndex={-1}
      >
        {p.children}
      </div>
    </div>
  );
}
