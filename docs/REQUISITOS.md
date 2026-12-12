# Armario — Requisitos (MVP)

App web personal para inventariar el clóset, generar outfits y previsualizarlos sobre un maniquí.

## Alcance
- **Usuarios:** 2 cuentas (Jose y su novia), uso personal. Cada cuenta elige maniquí masculino o femenino.
- **Plataforma:** web responsive mobile-first, PWA instalable (Android + iOS: standalone, apple-touch-icon, splash screens, safe-area insets). Idioma español.
- **Costo:** cero. Sin APIs de pago. Toda la IA corre en el navegador.

## Stack
| Capa | Elección |
|---|---|
| Frontend | React + Vite + TypeScript, HashRouter |
| PWA | vite-plugin-pwa (Workbox) + @vite-pwa/assets-generator |
| Backend | Supabase free tier: Auth (email/contraseña), Postgres con RLS, Storage privado |
| Hosting | GitHub Pages, deploy con GitHub Actions |
| Remoción de fondo | @imgly/background-removal (WASM, en el navegador) |
| Clasificación | CLIP zero-shot (transformers.js) con embeddings de etiquetas precalculados; fallback heurístico por forma |

## Flujo de captura
1. Foto de la prenda en el suelo (flat lay) con la cámara o galería.
2. Remoción de fondo en el navegador y recorte al contorno.
3. La app propone **categoría**, **color dominante** y **estilos**.
4. El usuario confirma o corrige. Etiquetas editables tipo pill.

## Modelo de datos
- **Categorías:** superior, pantalón, calzado, abrigo, vestido. Sin accesorios.
- **Estilos/ocasiones:** casual, formal, deportivo, playa, noche. Temporada no aplica.
- **Prenda:** imagen recortada, categoría, color (hex + nombre), estilos[], etiquetas libres[], disponible (falso = lavandería).
- **Outfit:** prendas[], ocasión, favorito.
- **Historial:** outfit/prendas usadas y fecha.

## Generación de outfits
- Estructura: (superior + pantalón) o vestido, + calzado, + abrigo opcional.
- Modos: **por ocasión**, **desde una prenda base**, **aleatorio**.
- Reglas: todas las prendas comparten la ocasión; solo prendas disponibles; armonía de color (neutros combinan con todo; monocromático, análogo, complementario, triádico; máximo un color saturado fuera de armonía); penalizar prendas usadas recientemente.
- Acciones: guardar como favorito, marcar "usado hoy".

## Preview
Maniquí 2D estilizado blanco (silueta de tienda), masculino o femenino. Las prendas recortadas se colocan automáticamente por zona (torso, piernas, pies, cuerpo completo). Sin edición manual.

## Fuera de alcance (MVP)
Accesorios, temporada/clima, compartir outfits entre cuentas, edición manual del preview.
