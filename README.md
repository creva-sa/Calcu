# Calcu · La calculadora de CREVA (React)

Requiere Node 18 o más nuevo.

    npm install
    npm run dev         # abre la página en http://localhost:5173 para trabajar
    npm run build       # genera la carpeta dist/ para subir a Netlify, Vercel o cualquier hosting
    npm run build:html  # genera dist-html/index.html: un único archivo para ver sin servidor

Estructura: src/lib (cálculos, datos de mercado y cartera), src/components (gráficos y controles), src/views (una pantalla por sección).

## Publicación

Cada cambio que se sube a `main` se publica solo en GitHub Pages (ver `.github/workflows/publicar.yml`): https://creva-sa.github.io/Calcu/

## Publicación

Cada cambio que se sube a `main` se publica solo en GitHub Pages (ver `.github/workflows/publicar.yml`): https://creva-sa.github.io/Calcu/

## Historial de precios (análisis de riesgo)

`.github/workflows/historial.yml` corre cada día hábil a las 20:20 (hora argentina), arma el historial con `scripts/historial.mjs` y lo guarda en la rama `datos`. No borrar esa rama: `propio.json` contiene los precios que Calcu junta por su cuenta. Cada publicación copia `historial.json` a `datos/`. Los cálculos están en `src/lib/riesgo.js`.
