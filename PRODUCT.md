# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Creadores de contenido que producen videos de piano para YouTube, Shorts, Reels o TikTok y necesitan un visualizador de notas en cascada rápido, atractivo y listo para publicar.

## Product Purpose

Convertir un archivo MIDI de piano en un video de notas cayendo en cascada sobre un teclado, con sonido de piano real, estilo personalizable y exportación en MP4/WebM a 60 fps. El éxito es que un creador pueda cargar un MIDI, previsualizarlo y ajustar su estilo, y exportar un video publicable sin salir del navegador y sin fricción.

## Positioning

Todo ocurre en el navegador: gratis, de código abierto, privado y sin fricción. No requiere cuentas, no usa servidores ni sube archivos, y aun así exporta video MP4 a 60 fps (720p/1080p, horizontal o vertical, con o sin audio) con un piano de muestras reales.

## Operating Context

Flujo principal: cargar un `.mid`/`.midi` (botón o arrastrar y soltar), reproducir y ajustar el estilo en el panel lateral (notas, teclado, escena, efectos, audio, presets), y exportar el video eligiendo formato, resolución, audio, entrada y cola. Los videos están pensados para publicarse en YouTube, Shorts, Reels o TikTok. La aplicación se usa directamente en el navegador, sin instalación ni servicios externos.

## Capabilities and Constraints

- Carga MIDI de piano (`.mid`/`.midi`, máximo 10 MB) y dibuja las notas en cascada sobre un teclado de tamaño automático o fijo (88, 76, 61 o 49 teclas).
- Reproduce con muestras reales de piano (Salamander Grand Piano V3) y genera audio offline con la misma cadena de sonido.
- Exporta video a 60 fps, 720p o 1080p, en horizontal (16:9) o vertical (9:16), con o sin audio. Usa MP4 (H.264 + AAC) cuando el navegador lo permite y WebM como alternativa.
- Personalización: colores por nota o por altura, forma y relleno de notas, etiquetas de nota, relieve 2.5D, brillo, estilos de línea de impacto, 12 tipos de partículas, 48 presets y presets en JSON.
- Privacidad por diseño: sin cuentas, sin servidores y sin analíticas. Los archivos MIDI nunca se guardan ni se suben; solo los ajustes y el estilo se guardan en `localStorage`.
- Orientado a piano: las pistas de percusión se ignoran y no se dibujan.
- Código bajo licencia AGPL-3.0-or-later. Las muestras de piano son Salamander Grand Piano V3 (CC BY 3.0) y requieren atribución.
- Hechos actuales, no confirmados como restricciones permanentes: la interfaz está solo en español y la exportación de video requiere WebCodecs (hoy Chrome/Edge actualizados).
- Sin definir: estándar de accesibilidad exigido.

## Brand Commitments

- Nombre: MidiTaki. «Taki» (滝) significa cascada en japonés.
- Los créditos del piano (Salamander Grand Piano V3, de Alexander Holm, CC BY 3.0) y la licencia AGPL del código deben mantenerse.
- La aplicación debe seguir siendo gratuita, de código abierto y sin cuentas ni servidores.

## Evidence on Hand

- `README.md` (español e inglés): propósito, características, uso, créditos y licencia.
- `LICENSE`: GNU AGPL v3 o posterior.
- `public/samples/piano/*.ogg`: 30 muestras de piano (cada 3 semitonos, A0–C8).
- `public/THIRD_PARTY_NOTICES.txt` y `public/THIRD_PARTY_LICENSES.txt`: avisos y licencias de terceros.
- `public/og-image.png`, `public/favicon.svg`, `public/apple-touch-icon.png`: identidad visual existente.
- `src/core/style/presets.ts`: 48 presets de estilo en 7 grupos.
- `src/i18n/es.ts`: textos de la interfaz.
- Ausencias: no hay testimonios reales, métricas de uso ni capturas/GIF del editor; no inventarlos.

## Product Principles

1. Todo en el navegador: privacidad real y cero fricción; los archivos del usuario nunca salen de su equipo ni se almacenan.
2. Gratis y abierto: código AGPL y créditos claros de terceros.
3. De MIDI a video publicable en pocos pasos: cargar, previsualizar, ajustar y exportar.
4. Especializado en piano: la percusión y los usos generalistas quedan fuera del alcance.
5. El resultado debe sonar y verse fiel al piano y al MIDI original, tanto en la vista previa como en el video exportado.
