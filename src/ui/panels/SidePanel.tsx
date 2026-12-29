import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ColorField, Segmented, Slider, Toggle } from '../controls/controls';
import { HitLineArt, ParticleArt, VisualPicker } from '../controls/VisualPicker';
import { percent } from '../controls/format';
import { useStyleStore } from '../../store/styleStore';
import { useSongStore } from '../../store/songStore';
import { useSettingsStore } from '../../store/settingsStore';
import { defaultStyle, type BoolKey, type ColorKey, type NumKey, type Style } from '../../core/style/schema';
import type { HitLineStyle, ParticleType } from '../../core/style/schema';
import { PRESET_GROUPS, PRESETS, type PresetGroup, type PresetId } from '../../core/style/presets';
import { PresetPreview } from './PresetCard';
import { TABS, useUiStore, type Tab } from '../../store/uiStore';
import { exportPreset, importPreset, sanitizeStyle } from '../../core/style/presetIO';
import { ChevronIcon, GearIcon } from '../TopbarIcons';
import { Modal } from '../Modal';
import { notify, useNoticeStore } from '../../store/noticeStore';
import { t } from '../../i18n';

/** Minúsculas y sin tildes, para que «oceano» encuentre «Océano». */
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

type StyleKey = keyof Style;
type PresetItem = (typeof PRESETS)[number];

/** Campos de estilo que pertenecen a cada sección; sirven para marcar cambios y pestañas modificadas. */
const KEYS = {
  notesColor: ['colorMode', 'noteColor', 'noteColor2'],
  notesShape: ['noteRadius', 'noteGap', 'noteOpacity', 'velocityOpacity'],
  notesLabels: ['noteLabels', 'noteLabelSize', 'noteLabelOpacity'],
  notesFinish: ['noteFill', 'outlineWidth'],
  keysColors: ['whiteKey', 'blackKey'],
  keysPressed: ['keySync', 'pressedColor'],
  keysSize: ['keyboardRatio', 'keyPress'],
  keysLine: ['showHitLine', 'hitLineSync', 'hitLineColor', 'hitLineStyle', 'hitLineIntensity', 'hitPulse', 'hitFlash', 'hitFlashSync', 'hitFlashColor'],
  lineAdvanced: ['hitPulse', 'hitFlash', 'hitFlashSync', 'hitFlashColor'],
  sceneBg: ['background', 'fallSeconds'],
  octaves: ['showOctaveLines', 'octaveLineAuto', 'octaveLineColor', 'octaveLineOpacity'],
  glow: ['glow', 'glowSync', 'glowColor', 'glowStrength', 'glowRadius', 'relief'],
  particles: ['particles', 'particleType', 'particleAmount', 'particleSize', 'particleSpeed', 'particleLife', 'particleSpread', 'particleGlow', 'particleSync', 'particleColor'],
  particleAdvanced: ['particleSize', 'particleSpeed', 'particleLife', 'particleSpread', 'particleGlow'],
} satisfies Record<string, StyleKey[]>;

const TAB_KEYS: Record<Tab, StyleKey[]> = {
  notes: [...KEYS.notesColor, ...KEYS.notesShape, ...KEYS.notesLabels, ...KEYS.notesFinish],
  keyboard: [...KEYS.keysColors, ...KEYS.keysPressed, ...KEYS.keysSize, ...KEYS.keysLine],
  scene: [...KEYS.sceneBg, ...KEYS.octaves, ...KEYS.glow, ...KEYS.particles],
  presets: [],
};

const HIT_LINE_STYLES: readonly HitLineStyle[] = ['straight', 'neon', 'mist', 'fog', 'electric', 'static'];
const PARTICLE_TYPES: readonly ParticleType[] = [
  'sparks', 'embers', 'trails', 'stars', 'friction', 'electric',
  'smoke', 'bubbles', 'petals', 'fireflies', 'pixels', 'dust',
];

const RECENT_KEY = 'miditaki:recent-presets';
const readRecent = (): PresetId[] => {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((id): id is PresetId => PRESETS.some((p) => p.id === id)).slice(0, 4);
  } catch {
    return []; // almacenamiento no disponible o dato corrupto
  }
};

/** Marca «M» de modificado: valor distinto del predeterminado (nunca es decoración). */
function ModMark() {
  return <span className="mod-mark" aria-hidden="true">M</span>;
}

function Disclosure({ id, label, open, dirty, onToggle, children }: {
  id: string; label: string; open: boolean; dirty?: boolean; onToggle: () => void; children: ReactNode;
}) {
  return (
    <div className="disclosure">
      <button type="button" className="disclosure-btn" aria-expanded={open} aria-controls={id} onClick={onToggle}
        title={dirty ? t.common.modifiedHint : undefined}>
        <ChevronIcon />
        <span>{label}</span>
        {dirty && <><ModMark /><span className="sr-only"> ({t.common.modified})</span></>}
      </button>
      {open && <div id={id} className="disclosure-body">{children}</div>}
    </div>
  );
}

/** Sección grande de una pestaña: se puede plegar y conserva la marca M al estar cerrada. */
function PanelSection({ id, title, open, dirty, onToggle, children }: {
  id: string; title: string; open: boolean; dirty?: boolean; onToggle: () => void; children: ReactNode;
}) {
  return (
    <section className="card section" aria-labelledby={`${id}-title`}>
      <button type="button" className="section-head" aria-expanded={open} aria-controls={id} onClick={onToggle}
        title={dirty ? t.common.modifiedHint : undefined}>
        <span className="group-title" id={`${id}-title`}>
          {title}
          {dirty && <><ModMark /><span className="sr-only"> ({t.common.modified})</span></>}
        </span>
        <ChevronIcon />
      </button>
      {open && <div id={id} className="section-body">{children}</div>}
    </section>
  );
}

export function SidePanel() {
  const { tab, setTab, panelOpen, setPanelOpen } = useUiStore();
  const [importError, setImportError] = useState<{ tab: Tab; message: string } | null>(null);
  const [query, setQuery] = useState('');
  const [confirmResetTab, setConfirmResetTab] = useState<Tab | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false); // en móvil, Exportar/Importar se pliegan tras «⋯»
  const [generalOpen, setGeneralOpen] = useState(false); // diálogo de ajustes generales (fuera de pestañas)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [recent, setRecent] = useState<PresetId[]>(readRecent);
  const [lineAdvOpen, setLineAdvOpen] = useState(false);
  const [particleAdvOpen, setParticleAdvOpen] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const { style, patch, apply } = useStyleStore();
  const { song, range, setRangeKey } = useSongStore();
  const { volume, setVolume, previewLeadTail, setPreviewLeadTail, previewFx, setPreviewFx } = useSettingsStore();

  useEffect(() => { panelRef.current?.scrollTo({ top: 0 }); }, [tab]);

  const visibleImportError = importError?.tab === tab ? importError.message : null;
  const confirmingReset = confirmResetTab === tab;

  const changeTab = (next: Tab) => {
    setImportError(null);
    setConfirmResetTab(null);
    setTab(next);
  };
  const closePanel = () => {
    setImportError(null);
    setConfirmResetTab(null);
    setPanelOpen(false);
  };

  const q = norm(query.trim());
  const groups = PRESET_GROUPS
    .map((g) => ({
      g,
      items: PRESETS.filter((p) => p.group === g && (!q || norm(t.presetNames[p.id]).includes(q) || norm(t.presetGroups[g]).includes(q))),
    }))
    .filter((x) => x.items.length > 0);
  const recentItems = q ? [] : recent
    .map((id) => PRESETS.find((p) => p.id === id))
    .filter((p): p is PresetItem => Boolean(p));

  // Pestañas: flechas, Inicio y Fin mueven el foco y cambian de pestaña (patrón ARIA tabs)
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let next: number;
    if (e.key === 'ArrowRight') next = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    else return;
    e.preventDefault();
    changeTab(TABS[next]);
    tabRefs.current[next]?.focus();
  };

  const hasChanges = (keys: readonly StyleKey[]) => keys.some((k) => style[k] !== defaultStyle[k]);
  const tabDirty = (id: Tab) => hasChanges(TAB_KEYS[id]);
  const generalDirty = volume !== 1 || previewLeadTail;
  const lineColor = style.hitLineSync ? style.noteColor : style.hitLineColor;
  const particleColor = style.particleSync ? style.noteColor : style.particleColor;

  const sectionOpen = (id: string) => openSections[id] === true;
  const toggleSection = (id: string) => setOpenSections((s) => ({ ...s, [id]: !s[id] }));
  const section = (id: string, label: string, keys: readonly StyleKey[], children: ReactNode) => (
    <PanelSection id={id} title={label} open={sectionOpen(id)} dirty={hasChanges(keys)} onToggle={() => toggleSection(id)}>
      {children}
    </PanelSection>
  );

  const num = (k: NumKey, label: string, min: number, max: number,
    opts: { step?: number; unit?: string; hint?: string; format?: (v: number) => string } = {}) => (
    <Slider label={label} value={style[k]} def={defaultStyle[k]} min={min} max={max} step={opts.step} unit={opts.unit}
      hint={opts.hint} format={opts.format} onChange={(v) => patch({ [k]: v })} />
  );
  const color = (k: ColorKey, label: string, hint?: string) => (
    <ColorField label={label} value={style[k]} def={defaultStyle[k]} hint={hint} onChange={(v) => patch({ [k]: v })} />
  );
  const bool = (k: BoolKey, label: string, hint?: string) => (
    <Toggle label={label} value={style[k]} hint={hint} onChange={(v) => patch({ [k]: v })} />
  );

  /** Aplica un estilo completo y ofrece «Deshacer» en el aviso flotante. */
  const applyWithUndo = (next: Partial<Style>, text: string) => {
    const prev = style;
    apply(next);
    notify({
      id: 'style-undo', level: 'info', text, timeoutMs: 8000,
      action: {
        label: t.notices.undo,
        run: () => {
          apply(prev);
          useNoticeStore.getState().dismiss('style-undo');
        },
      },
    });
  };

  const applyPreset = (p: PresetItem) => {
    applyWithUndo(p.style, t.notices.presetApplied(t.presetNames[p.id]));
    setRecent((prev) => {
      const next = [p.id, ...prev.filter((id) => id !== p.id)].slice(0, 4);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* sin persistencia */ }
      return next;
    });
  };

  const confirmStyleReset = () => {
    applyWithUndo(defaultStyle, t.notices.styleReset);
    setConfirmResetTab(null);
    setImportError(null);
  };

  const toggleGroup = (g: PresetGroup) => setOpenGroups((s) => ({ ...s, [g]: !(s[g] ?? false) }));
  const groupOpen = (g: PresetGroup) => !!q || openGroups[g] === true;

  const presetButton = (p: PresetItem) => {
    const full = sanitizeStyle({ ...defaultStyle, ...p.style });
    const on = JSON.stringify(full) === JSON.stringify(style); // el preset aplicado y sin cambios
    return (
      <button key={p.id} type="button" className={on ? 'preset on' : 'preset'} aria-pressed={on}
        onClick={() => { if (!on) applyPreset(p); }}>
        <PresetPreview style={full} />
        <span>{t.presetNames[p.id]}</span>
      </button>
    );
  };

  const outside = song ? song.notes.filter((n) => n.midi < range.low || n.midi > range.high).length : 0;

  return (
    <>
    <aside className={panelOpen ? 'side' : 'side closed'} aria-label={t.top.settings}>
      <div className="side-head">
        <span className="side-title">{t.top.settings}</span>
        <div className="side-actions">
          <button type="button" className={generalDirty ? 'icon-btn side-gear has-changes' : 'icon-btn side-gear'}
            title={generalDirty ? `${t.general.title} — ${t.common.modifiedHint}` : t.general.title}
            aria-label={`${t.general.title}${generalDirty ? ` (${t.common.modified})` : ''}`}
            aria-haspopup="dialog" onClick={() => setGeneralOpen(true)}>
            <GearIcon />
            {generalDirty && <ModMark />}
          </button>
          <button type="button" className="icon-btn side-collapse" title={t.top.hideSettings} aria-label={t.top.hideSettings} onClick={closePanel}><ChevronIcon /></button>
        </div>
      </div>

      <div className="side-preview">
        <label className="preview-toggle" title={t.effects.previewFx}>
          <span>{t.effects.previewFx}</span>
          <input type="checkbox" checked={previewFx} onChange={(e) => setPreviewFx(e.target.checked)} />
        </label>
        <p className="hint">{t.effects.previewFxHint}</p>
      </div>

      <nav className="tabs" role="tablist" aria-label={t.top.settings}>
        {TABS.map((id, i) => {
          const dirty = tabDirty(id);
          return (
            <button key={id} id={`tab-${id}`} role="tab" aria-selected={id === tab} aria-controls="side-panel"
              tabIndex={id === tab ? 0 : -1}
              aria-label={`${t.tabs[id]}${dirty ? ` (${t.common.modified})` : ''}`}
              title={dirty ? `${t.tabs[id]} — ${t.common.modifiedHint}` : undefined}
              ref={(el) => { tabRefs.current[i] = el; }}
              className={`${id === tab ? 'on' : ''}${dirty ? ' has-changes' : ''}`.trim()}
              onClick={() => changeTab(id)} onKeyDown={(e) => onTabKey(e, i)}>
              {t.tabs[id]}
              {dirty && <ModMark />}
            </button>
          );
        })}
      </nav>

      <div className="panel" id="side-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} ref={panelRef}>
        {tab === 'notes' && <>
          {section('notes-color', t.sections.notesColor, KEYS.notesColor, <>
            <Segmented label={t.notes.colorType} hint={t.notes.colorHint} value={style.colorMode} onChange={(v) => patch({ colorMode: v })}
              options={[{ value: 'solid', text: t.notes.solid }, { value: 'pitch', text: t.notes.byPitch }]} />
            {color('noteColor', style.colorMode === 'pitch' ? t.notes.bass : t.notes.color)}
            {style.colorMode === 'pitch' && color('noteColor2', t.notes.treble)}
          </>)}
          {section('notes-shape', t.sections.notesShape, KEYS.notesShape, <>
            {num('noteRadius', t.notes.radius, 0, 24, { step: 1, unit: ' px' })}
            {num('noteGap', t.notes.gap, 0, 8, { step: 1, unit: ' px' })}
            {num('noteOpacity', t.notes.opacity, 0.2, 1, { format: percent })}
            {bool('velocityOpacity', t.notes.velocity)}
          </>)}
          {section('notes-labels', t.sections.notesLabels, KEYS.notesLabels, <>
            <Segmented label={t.notes.labelFormat} value={style.noteLabels} onChange={(v) => patch({ noteLabels: v })}
              options={[{ value: 'off', text: t.notes.labelsOff }, { value: 'solfege', text: t.notes.solfege }, { value: 'letters', text: t.notes.letters }]} />
            {style.noteLabels !== 'off' && <>
              {num('noteLabelSize', t.notes.labelSize, 0.5, 1.2, { step: 0.05, format: percent })}
              {num('noteLabelOpacity', t.notes.labelOpacity, 0.2, 1, { format: percent })}
            </>}
          </>)}
          {section('notes-finish', t.sections.notesFinish, KEYS.notesFinish, <>
            <Segmented label={t.notes.fill} value={style.noteFill} onChange={(v) => patch({ noteFill: v })}
              options={[{ value: 'solid', text: t.notes.fillSolid }, { value: 'outline', text: t.notes.hollow }]} />
            {style.noteFill === 'outline' && num('outlineWidth', t.notes.outline, 1, 8, { step: 1, unit: ' px' })}
          </>)}
        </>}

        {tab === 'keyboard' && <>
          {outside > 0 && (
            <div className="warn">
              <p>{t.keyboard.outside(outside)}</p>
              <button className="btn" onClick={() => setRangeKey('auto')}>{t.keyboard.fit}</button>
            </div>
          )}
          {section('keys-colors', t.sections.keysColors, KEYS.keysColors, <>
            {color('whiteKey', t.keyboard.white)}
            {color('blackKey', t.keyboard.black)}
          </>)}
          {section('keys-pressed', t.sections.keysPressed, KEYS.keysPressed, <>
            {bool('keySync', t.keyboard.pressedUseNote)}
            {!style.keySync && color('pressedColor', t.keyboard.pressedColor)}
          </>)}
          {section('keys-size', t.sections.keysSize, KEYS.keysSize, <>
            {num('keyboardRatio', t.keyboard.height, 0.08, 0.3, { format: percent })}
            {num('keyPress', t.keyboard.press, 0, 12, { step: 1, unit: ' px' })}
          </>)}
          {section('keys-line', t.sections.keysLine, KEYS.keysLine, <>
            {bool('showHitLine', t.keyboard.hitLine)}
            {style.showHitLine && <div className="indent" role="group" aria-label={t.keyboard.lineScope}>
              {bool('hitLineSync', t.keyboard.lineUseNote)}
              {!style.hitLineSync && color('hitLineColor', t.keyboard.hitColor)}
              {style.hitLineSync && style.colorMode === 'pitch' && <p className="hint">{t.keyboard.lineSyncNote}</p>}
              <VisualPicker label={t.keyboard.lineStyle} columns={3} value={style.hitLineStyle} onChange={(v) => patch({ hitLineStyle: v })}
                options={HIT_LINE_STYLES.map((v) => ({
                  value: v, text: t.hitStyles[v],
                  art: <span className="vis-tint" style={{ color: lineColor, background: style.background }}><HitLineArt kind={v} /></span>,
                }))} />
              {style.hitLineStyle !== 'straight' && num('hitLineIntensity', t.keyboard.lineIntensity, 0, 2, { step: 0.05, format: percent })}
              <Disclosure id="line-advanced" label={t.common.advanced} open={lineAdvOpen} dirty={hasChanges(KEYS.lineAdvanced)}
                onToggle={() => setLineAdvOpen((o) => !o)}>
                {bool('hitPulse', t.keyboard.pulse)}
                {bool('hitFlash', t.keyboard.flash)}
                {style.hitFlash && <div className="indent" role="group" aria-label={t.keyboard.flash}>
                  {bool('hitFlashSync', t.keyboard.flashUseNote)}
                  {!style.hitFlashSync && color('hitFlashColor', t.keyboard.flashColor)}
                </div>}
              </Disclosure>
            </div>}
          </>)}
        </>}

        {tab === 'scene' && <>
          {section('scene-bg', t.sections.sceneBg, KEYS.sceneBg, <>
            {color('background', t.scene.background)}
            {num('fallSeconds', t.scene.fall, 1, 8, { step: 0.1, unit: ' s', hint: t.scene.fallHint })}
          </>)}
          {section('scene-octaves', t.sections.sceneOctaves, KEYS.octaves, <>
            {bool('showOctaveLines', t.scene.octaveLines)}
            {style.showOctaveLines && <div className="indent" role="group" aria-label={t.sections.sceneOctaves}>
              {bool('octaveLineAuto', t.scene.octaveAuto)}
              {!style.octaveLineAuto && color('octaveLineColor', t.scene.octaveColor)}
              {num('octaveLineOpacity', t.scene.octaveOpacity, 0.05, 1, { format: percent })}
            </div>}
          </>)}
          {section('scene-glow', t.sections.effectsGlow, KEYS.glow, <>
            {bool('glow', t.effects.glow)}
            {style.glow && <div className="indent" role="group" aria-label={t.effects.glow}>
              {bool('glowSync', t.effects.glowUseNote)}
              {!style.glowSync && color('glowColor', t.effects.glowColor)}
              {num('glowStrength', t.effects.glowStrength, 0, 3, { step: 0.05, format: percent })}
              {num('glowRadius', t.effects.glowRadius, 2, 24, { step: 1, unit: ' px' })}
            </div>}
            {num('relief', t.effects.relief, 0, 1, { format: percent, hint: t.effects.reliefHint })}
          </>)}
          {section('scene-particles', t.sections.effectsParticles, KEYS.particles, <>
            {bool('particles', t.particles.enable)}
            {style.particles && <div className="indent" role="group" aria-label={t.sections.effectsParticles}>
              <VisualPicker label={t.particles.type} columns={2} value={style.particleType} onChange={(v) => patch({ particleType: v })}
                options={PARTICLE_TYPES.map((v) => ({
                  value: v, text: t.particles[v],
                  art: <span className={style.particleGlow ? 'vis-tint has-glow' : 'vis-tint'} style={{ color: particleColor, background: style.background }}>
                    <ParticleArt type={v} />
                  </span>,
                }))} />
              {num('particleAmount', t.particles.amount, 2, 120, { step: 1, unit: ' /s', hint: t.particles.amountHint })}
              {bool('particleSync', t.particles.useNote)}
              {!style.particleSync && color('particleColor', t.particles.color)}
              <Disclosure id="particle-advanced" label={t.common.advanced} open={particleAdvOpen}
                dirty={hasChanges(KEYS.particleAdvanced)} onToggle={() => setParticleAdvOpen((o) => !o)}>
                {num('particleSize', t.particles.size, 1, 12, { step: 0.5, unit: ' px' })}
                {num('particleSpeed', t.particles.speed, 40, 600, { step: 10, unit: ' px/s' })}
                {num('particleLife', t.particles.life, 0.2, 3, { step: 0.1, unit: ' s' })}
                {num('particleSpread', t.particles.spread, 0, 1, { format: percent, hint: t.particles.spreadHint })}
                {bool('particleGlow', t.particles.glow)}
              </Disclosure>
            </div>}
          </>)}
        </>}

        {tab === 'presets' && <>
          <div className="preset-tools">
            <div className="preset-search">
              <input className="search" type="search" value={query} placeholder={t.presets.search} aria-label={t.presets.search}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape' && query) { e.stopPropagation(); setQuery(''); } }} />
              <button type="button" className="icon-btn preset-more" title={t.presets.moreActions} aria-label={t.presets.moreActions}
                aria-expanded={toolsOpen} aria-controls="preset-actions" onClick={() => setToolsOpen((o) => !o)}>
                <span aria-hidden="true">⋯</span>
              </button>
            </div>
            <div id="preset-actions" className={toolsOpen ? 'preset-actions open' : 'preset-actions'}>
              <button className="btn" onClick={() => exportPreset(style)}>{t.presets.exportJson}</button>
              <label className="btn file-btn">
                {t.presets.importJson}
                <input className="file-input" type="file" accept=".json,application/json" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  try { applyWithUndo(await importPreset(f), t.notices.styleImported); setImportError(null); }
                  catch (err) { setImportError({ tab: 'presets', message: err instanceof Error ? err.message : t.presets.importFailed }); }
                }} />
              </label>
            </div>
          </div>
          {visibleImportError && (
            <div className="warn import-error" role="alert">
              <p>{visibleImportError}</p>
              <button type="button" className="warn-x" title={t.common.close} aria-label={t.common.close} onClick={() => setImportError(null)}>×</button>
            </div>
          )}
          {recentItems.length > 0 && (
            <section className="preset-group">
              <p className="group-title">{t.presets.recent}</p>
              <div className="preset-grid">{recentItems.map(presetButton)}</div>
            </section>
          )}
          {groups.map(({ g, items }) => {
            const open = groupOpen(g);
            return (
              <section key={g} className="preset-group">
                <button type="button" className="group-head" aria-expanded={open} aria-controls={`preset-grid-${g}`}
                  disabled={!!q} onClick={() => toggleGroup(g)}>
                  <span className="group-title">{t.presetGroups[g]}</span>
                  <span className="group-count muted num">{items.length}</span>
                  <ChevronIcon />
                </button>
                {open && <div id={`preset-grid-${g}`} className="preset-grid">{items.map(presetButton)}</div>}
              </section>
            );
          })}
          {groups.length === 0 && <p className="muted">{t.presets.noResults(query.trim())}</p>}
          <div className="preset-danger">
            {confirmingReset ? (
              <>
                <p className="muted" role="status">{t.presets.resetConfirm}</p>
                <div className="preset-danger-actions">
                  <button type="button" className="btn" onClick={() => setConfirmResetTab(null)}>{t.common.cancel}</button>
                  <button type="button" className="btn danger" onClick={confirmStyleReset}>{t.presets.resetYes}</button>
                </div>
              </>
            ) : (
              <button type="button" className="btn danger-quiet" title={t.presets.resetTitle} onClick={() => setConfirmResetTab(tab)}>{t.presets.resetStyle}</button>
            )}
          </div>
        </>}
      </div>
    </aside>
    {generalOpen && createPortal(
      <Modal labelledBy="general-title" onClose={() => setGeneralOpen(false)} className="general-modal">
        <h2 id="general-title">{t.general.title}</h2>
        <div className="card">
          <p className="group-title">{t.sections.generalSound}</p>
          <Slider label={t.general.volume} value={volume} def={1} min={0} max={1.5} step={0.05} format={percent}
            hint={t.general.volumeHint} onChange={setVolume} />
        </div>
        <div className="card">
          <p className="group-title">{t.sections.generalPreview}</p>
          <Toggle label={t.general.leadTail} value={previewLeadTail} hint={t.general.leadTailHint} onChange={setPreviewLeadTail} />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn primary" onClick={() => setGeneralOpen(false)}>{t.common.close}</button>
        </div>
      </Modal>,
      document.body,
    )}
    </>
  );
}
