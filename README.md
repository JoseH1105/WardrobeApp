# Armario

PWA personal para inventariar el clóset, generar outfits con teoría del color y verlos sobre un maniquí.

- Foto de la prenda en el suelo → fondo removido en el navegador → la app sugiere categoría, color y ocasión.
- Outfits por ocasión, desde una prenda base o "Sorpréndeme". Favoritos, historial y modo lavandería.
- Instalable en iPhone y Android (Compartir → Añadir a pantalla de inicio).

Requisitos: [docs/REQUISITOS.md](docs/REQUISITOS.md).

## Desarrollo

```bash
npm install
cp .env.example .env.local   # pon tu URL y anon key de Supabase
npm run dev
npm test
```

## Supabase (una vez)

1. Crea un proyecto en https://supabase.com (plan Free).
2. SQL Editor → pega y ejecuta [`supabase/setup.sql`](supabase/setup.sql).
3. Authentication → Sign In / Providers → Email: desactiva "Confirm email" si no quieres confirmar por correo.
4. Crea las dos cuentas desde la app y luego, si quieres, desactiva "Allow new users to sign up".
5. Project Settings → API: copia `Project URL` y la `anon public` key.

## Deploy (GitHub Pages)

1. Settings → Pages → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → **Variables**: `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. Push a `main`. URL: `https://joseh1105.github.io/WardrobeApp/`.

La anon key es pública por diseño; la seguridad la dan las políticas RLS del SQL.

## Notas técnicas

- Remoción de fondo: `@imgly/background-removal` (modelo `isnet_quint8`, WASM). Licencia AGPL-3.0, por eso este repo también lo es.
- Clasificación: CLIP ViT-B/32 (transformers.js, q8). Los embeddings de texto están precalculados en `src/lib/labelEmbeddings.json` (`npm run embed-labels`), así el teléfono solo descarga el modelo de visión.
- Los modelos se cachean con el service worker tras la primera descarga.
