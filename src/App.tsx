import { useEffect, useState } from 'react';
import { PreviewCanvas } from './ui/canvas/PreviewCanvas';
import { SidePanel } from './ui/panels/SidePanel';
import { NoticeBar } from './ui/NoticeBar.tsx';
import { AboutDialog } from './ui/AboutDialog.tsx';
import { ExportDialog } from './ui/export/ExportDialog';
import { DropOverlay, EmptyCard, pickMidi } from './ui/DropLayer';
import { useMidiDrop } from './ui/useMidiDrop';
import { useShortcuts } from './ui/useShortcuts';
import { Timeline } from './ui/Timeline';
import { Footer } from './ui/Footer';
import { ChevronIcon, InfoIcon, SlidersIcon } from './ui/TopbarIcons';
import { Logo } from './ui/Logo';
import { useSongStore } from './store/songStore';
import { usePlaybackStore } from './store/playbackStore';
import { useSettingsStore } from './store/settingsStore';
import { useExportStore } from './store/exportStore';
import { useStyleStore } from './store/styleStore';
import { useUiStore } from './store/uiStore';
import { notify } from './store/noticeStore.ts';
import { previewBounds } from './core/timeline/bounds';
import { compat } from './core/compat.ts';
import { transport } from './playback/Transport';
import { t } from './i18n';

const KEYBOARD_OPTIONS = ['auto', '88', '76', '61', '49'];

function Unsupported() {
  return (
    <div className="unsupported">
      <h1>{t.unsupported.title}</h1>
      <p>{t.unsupported.text}</p>
    </div>
  );
}

function Main() {
  const { song, fileName, rangeKey, setRangeKey } = useSongStore();
  const audioStatus = usePlaybackStore((s) => s.audioStatus);
  const { format, setFormat } = useSettingsStore();
  const leadTail = useSettingsStore((s) => s.previewLeadTail);
  const fall = useStyleStore((s) => s.style.fallSeconds);
  const tail = useExportStore((s) => s.tail);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [welcomeClosed, setWelcomeClosed] = useState(false); // la tarjeta de bienvenida se puede cerrar
  const { panelOpen, setPanelOpen } = useUiStore();
  const dragging = useMidiDrop();
  useShortcuts(!aboutOpen);
  const b = song ? previewBounds(song, leadTail, fall, tail) : { min: 0, max: 1 };

  useEffect(() => {
    document.title = t.app.name;
    document.documentElement.lang = 'es';
    if (!compat.webCodecs) notify({ id: 'compat-codecs', level: 'warn', text: t.notices.webCodecs });
    if (!compat.webAudio) notify({ id: 'compat-audio', level: 'warn', text: t.notices.webAudio });
  }, []);

  // Cuando cambia la canción, el transport la recibe y vuelve al inicio
  useEffect(() => {
    if (song) transport.reset();
  }, [song]);

  return (
    <>
      <div className="app">
        <header className="topbar">
          <div className="brand">
            <Logo />
            <h1 className="brand-name">{t.app.brandMidi}<em>{t.app.brandTaki}</em></h1>
          </div>

          <div className="tb-file">
            <label className="btn file-btn">
              {t.top.loadMidi}
              <input className="file-input" type="file" accept=".mid,.midi" onChange={pickMidi} />
            </label>
            <span className="file-name muted" title={fileName || undefined}>{fileName || t.top.noFile}</span>
            {t.audioStatus[audioStatus] && (
              <span className={`chip ${audioStatus}`} role="status" title={t.audioStatus[audioStatus]}>
                <i /><span>{t.audioStatus[audioStatus]}</span>
              </span>
            )}
          </div>

          <div className="tb-view">
            <select value={rangeKey} title={t.top.keyboardLabel} aria-label={t.top.keyboardLabel} onChange={(e) => setRangeKey(e.target.value)}>
              {KEYBOARD_OPTIONS.map((k) => (
                <option key={k} value={k}>{k === 'auto' ? t.top.keyboardAuto : t.top.keys(Number(k))}</option>
              ))}
            </select>
            <select className="inline" value={format} title={t.export.format} aria-label={t.export.format}
              onChange={(e) => setFormat(e.target.value as 'landscape' | 'portrait')}>
              <option value="landscape">{t.top.landscapeShort}</option>
              <option value="portrait">{t.top.portraitShort}</option>
            </select>
          </div>

          <div className="tb-actions">
            <button className="icon-btn" title={t.top.about} aria-label={t.top.about} onClick={() => setAboutOpen(true)}><InfoIcon /></button>
            <button className="btn primary" disabled={!song || !compat.webCodecs}
              title={compat.webCodecs ? undefined : t.top.exportUnavailable}
              onClick={() => {
                transport.pause();
                useExportStore.getState().openDialog(Math.round(useStyleStore.getState().style.fallSeconds * 2) / 2);
              }}>{t.top.export}</button>
          </div>
        </header>

        <main className={panelOpen ? 'main' : 'main panel-closed'}>
          <div className={`viewer ${format}`}>
            <div className="stage">
              <PreviewCanvas />
              {!song && !welcomeClosed && <EmptyCard onClose={() => setWelcomeClosed(true)} />}
            </div>
            <Timeline min={b.min} max={b.max} />
          </div>
          <SidePanel />
          {!panelOpen && (
            <button className="panel-tab" title={t.top.showSettings} aria-label={t.top.showSettings} onClick={() => setPanelOpen(true)}>
              <span className="pt-chev"><ChevronIcon /></span>
              <span className="pt-sliders"><SlidersIcon /></span>
              <span className="pt-label">{t.top.settings}</span>
            </button>
          )}
        </main>

        <Footer />

        {dragging && <DropOverlay fileName={fileName} />}
      </div>
      <NoticeBar />
      <ExportDialog />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </>
  );
}

export default function App() {
  return compat.webgl ? <Main /> : <Unsupported />;
}
