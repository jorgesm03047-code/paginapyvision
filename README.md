# PyVision — Landing Page

Sitio web informativo de **PyVision**, asistente personal de ergonomía y corrección postural basado en Visión por Computadora (Python, MediaPipe y PySide6), desarrollado en la Facultad de Ciencias de la Computación, BUAP.

## Estructura del proyecto

- `index.html`: Página principal con presentación, simulador interactivo de postura en Canvas, características, problemática ergonómica y alineación con el ODS 3.
- `download.html`: Página de descarga con enlaces al repositorio oficial, comandos de instalación rápida y requisitos del sistema.
- `styles.css`: Sistema de diseño con soporte para modo claro/oscuro, diseño responsivo y accesibilidad.
- `app.js`: Interactividad (cambio de tema, simulador postural HiDPI, scroll-spy, menú móvil accesible y efecto 3D).
- `assets/`: Logotipos en SVG/PNG e insignias institucionales.
- `robots.txt` y `sitemap.xml`: Configuración básica de indexación para buscadores.
- `wrangler.jsonc` y `.assetsignore`: Configuración de despliegue en Cloudflare Workers Static Assets.

## Despliegue en Cloudflare Workers

Sitio publicado en: https://pyvision.jorgesm03047.workers.dev

Para desplegar actualizaciones manualmente desde terminal:

```bash
npx wrangler deploy
```

## Vista previa local

Puedes abrir `index.html` directamente en tu navegador o levantar un servidor local ligero:

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000` en tu navegador.

## Repositorio de la aplicación

El código fuente de la aplicación de escritorio se encuentra en:
https://github.com/DiegoEustaquio12/PyVision-H-bitos-Posturales
