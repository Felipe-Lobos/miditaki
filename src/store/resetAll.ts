import { useStyleStore } from './styleStore';
import { useSettingsStore } from './settingsStore';
import { useSongStore } from './songStore';
import { useExportStore } from './exportStore';
import { notify, useNoticeStore } from './noticeStore.ts';
import { t } from '../i18n';

/**
 * Vuelve a los valores de fábrica (estilo, ajustes, teclado y opciones de exportación).
 * Guarda una instantánea para que el aviso ofrezca «Deshacer».
 */
export function resetAll() {
  const prevStyle = useStyleStore.getState().style;
  const { previewFx, format, volume, previewLeadTail } = useSettingsStore.getState();
  const prevRange = useSongStore.getState().rangeKey;
  const { resolution, withAudio, tail } = useExportStore.getState();

  useStyleStore.getState().reset();
  useSettingsStore.getState().reset();
  useSongStore.getState().setRangeKey('auto');
  useExportStore.getState().patch({ resolution: 1080, withAudio: true, tail: 2 });

  notify({
    id: 'reset', level: 'info', text: t.notices.restored, timeoutMs: 10000,
    action: {
      label: t.notices.undo,
      run: () => {
        useStyleStore.getState().apply(prevStyle);
        useSettingsStore.setState({ previewFx, format, volume, previewLeadTail });
        useSongStore.getState().setRangeKey(prevRange);
        useExportStore.getState().patch({ resolution, withAudio, tail });
        useNoticeStore.getState().dismiss('reset');
      },
    },
  });
}
