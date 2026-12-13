# Projektregeln: Forge

## Architektur & Stack
- **Statische Vanilla-JS-PWA ohne Build-Tool** (kein Bundler, kein Transpiler, kein Modulsystem, keine `package.json`).
- **Service Worker** `sw.js` (Network-First mit Offline-Fallback für die App-Shell). Bei Änderungen an `app.js`, `drive-sync.js` oder `gemini-coach.js` die `?v=`-Parameter in `index.html` hochzählen und bei Code-Änderungen immer **`APP_VERSION` in `app.js`** sowie **`SHELL_CACHE` in `sw.js`** (`forge-shell-vYYYYMMDD-NNN`) synchron auf denselben Stand setzen (sonst bleibt der Update-Hinweis im Header dauerhaft aktiv).
- Dateien im Projekt-Root:
  - `index.html` (Tailwind CSS via CDN)
  - `app.js` (Kernlogik, State, Rendering, Import/Export, Supabase-Sync, Versions-Check)
  - `drive-sync.js` (Google Drive Smart Sync)
  - `gemini-coach.js` (Forge AI Coach)
  - `sw.js` (Service Worker & App-Shell-Cache)
- Kein `npm`/Build-Schritt erforderlich; Änderungen müssen direkt im Browser lauffähig sein (Syntaxprüfung per `node --check app.js; node --check sw.js; node --check drive-sync.js; node --check gemini-coach.js`).
- UI-Texte sind auf **Deutsch**, Styling nutzt das Tailwind-Farbschema (`bg`, `card`, `cardHover`, `border`, `zinc`, `amber`).

## Hosting & Git
- **GitHub-Repository:** `alexanderdomurath-creator/forge`, Branch `main`
- **Hosting / Deployment:** GitHub Pages (statisches Hosting über `main`)
- **Versionsnummer nach Commit & Push:** Nach jedem Commit und Push immer die aktuellste `APP_VERSION` (aus `app.js` / `SHELL_CACHE` in `sw.js`) in der Antwort nennen, damit sie direkt mit der Anzeige im Header neben dem Forge-Schriftzug verglichen werden kann.

## Shell & Umgebung
- **Betriebssystem / Shell:** Windows PowerShell 5.1
- **Befehlsketten:** Befehle immer mit `;` verketten, **niemals** `&&` verwenden (PowerShell 5.1 unterstützt `&&` nicht).

## Datenhaltung & Sync
- **`localStorage`-Schema:** Key `forge_backlog_v1` – bestehende Datenstrukturen abwärtskompatibel halten.
- **Cloud-Sync:** Supabase (`backlog_items` via `schema.sql`) und Google Drive (`drive-sync.js`).
