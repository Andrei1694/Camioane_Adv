# Mobile agent guidance

These instructions apply to `mobile/` and its descendants. Keep mobile work scoped
here unless the requested feature also requires changes elsewhere. Follow the
repository-wide guidance in `../AGENTS.md` as well.

Read and follow [CLEAN_CODE.md](../CLEAN_CODE.md) when writing or changing code.
It defines the shared JavaScript/TypeScript function conventions; continue
following the package-specific rules as well.

## User workflow preferences

- Do not write new tests or modify existing tests unless the user explicitly
  requests it. Feature implementation, bug fixes, and refactors do not imply a
  request to write tests.
- Do not read, inspect, search, tail, or retrieve logs unless the user explicitly
  requests it. This includes Metro, device, simulator, application, server, and
  system logs.

## Project context

- This is the Camioane Driver app: an Expo (React Native) app for iOS, Android,
  and browsers through React Native Web. All four roles (`ADMIN`, `OPERATOR`,
  `DRIVER`, `USER`) can use it. `appRoles` in `src/lib/user.ts` is the one place
  that decides the mobile role gate; server file authorization stays unchanged.
- It covers sign-in, session restore and sign-out against the existing
  `POST /users/login` and `GET /users/me`. The backend has no route, shift or
  fleet API for those assignments, so the account sheet says so instead of showing invented data.
  Read `../backend/README.md` and its source before connecting a feature; do not
  invent endpoints or response contracts.
- The [truck LED reference](../hardware_docs/Truck-LED-Screens-and-Signal.md#phone-playlist) explains the geometry used by prepared playlists.
- Sign-in opens **Playlist HDMI**. Its calibration row pushes **Calibrare ecrane** onto the native stack. The direct
  HDMI test and the **Ecrane camioane** editor were removed on 2026-12-03. HDMI
  needs a development or Release build; Expo Go and web show an unavailable state. Native source and the iOS config plugin
  live in `modules/hdmi-player/`, not the generated app folders.
- **Playlist HDMI** is the signed-in home at `/` (`/playlist` redirects there), implemented in `src/features/playlist/`.
  One ordered MP4 list per account lives at `Paths.document/hdmi-playlist/<userId>/`:
  `playlist.json` stores metadata, `videos/<id>.<mp4|mov|m4v>` the untouched originals
  and `prepared/<id>-<n>.mp4` the copies composed for the truck. Only prepared copies
  are played. Imports come from Photos (`expo-image-picker`), the document picker and
  the server Files; all three then run `prepareClip`, which reuses `renderVideo`.
  `preparationKey` ties a copy to the calibration and fits: after either changes the
  clip is pending until prepared again. Replaced copies are swept by `open()`, before
  native readers exist. Fits start as `suggestFits` (cover while at most 25% is lost).
  The runtime decoder drops missing files; writes are serialized and the manifest
  is replaced through a temporary file. Phone imports use picker cache copies;
  server imports use the existing authenticated `/files` download flow and are
  disabled in local preview and after token expiry. Session/revision changes abort transfers.
  While the playlist is focused and the app is active, `useServerWatch` lists the 10 newest server files every 5 s.
  iOS cancels preparation in background, so a locked phone catches up on return; a clip whose preparation
  was interrupted is prepared again, not downloaded twice. Playback holds keep-awake on both platforms, so
  the operator dims the phone (Întunecă) instead of locking it.
  The first check only sets a starting point; MP4s uploaded after it are downloaded, prepared
  and appended one per check, oldest first, with up to 3 attempts each. Outside repeat-one mode each then plays at once
  (`startWith` makes the reload start on it), even before the first Play, unless Pause or Stop was pressed. Uploads made while
  the screen was closed are added by hand. Non-admins only see their own uploads.
- HDMI's native API is `start(id, expiresAt)`, `prepare(id, uris, startIndex?)`,
  `setRepeatMode(id, mode)`, `skip(id, index)`, `play/pause/stop/release(id)`. Status includes `index` and
  `count`; an empty list clears playback, and Stop rewinds the repeated clip (otherwise item zero) with black
  output. Calibration passes the native login deadline. Playlists pass null.
  First playing/buffering holds the session until the playlist loses focus, including
  across pauses, Stop, HDMI removal and calls. Expiry blocks server access and
  leaving then signs out. A rejected renewal or a repeated 401 ends playback. List edits preserve the
  current item where possible. Edits and imports no longer pause: the truck keeps playing while clips download
  and render, native rebuilds only when the prepared files change, and a rebuild made while playing resumes
  at the start of the current clip. After Pause or Stop, Play is still required. Removal must await prepare
  or its detached error codes before deleting the permanent file. Session cleanup
  never deletes playlist files.
- HDMI placement defaults to top-left 1:1, with explicit pixel offsets and uniform
  scale; crop outside the frame, never auto-fit or centre. `setPlacement(id,x,y,scale)`
  validates integer offsets −4096…4096 and finite scale 0.1…4, and `setPattern(id,pattern,panels)`
  shows a native test picture in HDMI pixels (`grid`, `panels`, `white`, or `off`);
  `setMode(id,w,h)` picks an offered mode on iOS only. All reject stale/expired sessions.
  Status includes `video`, `placement`, `modes`, and `pattern`. Observe video display size
  across playlist changes, keeping the last size until the next item reports one: zero
  would flash black. iOS disables overscan compensation and converts pixels to
  points, Android accounts for pixel aspect ratio and uses fixed pixel layout.
- **Calibrare ecrane** opens `/calibration`, implemented in `src/features/truck-screen/`.
  A per-phone profile (`Paths.document/truck-screen.json`) holds the HDMI frame and one
  rectangle per physical panel: where that whole LED panel reads the frame. Fitting uses
  the measured panel sizes in cm, so proportions stay right even if the TB60 scales the
  axes differently. A panel cut by the frame is fitted into its visible part and reported.
  `confirmed` is set only on the truck, with the current frame and the panels pattern
  showing; every change clears it. Never present an unconfirmed profile as verified.
  `useProfileMode` asks iOS once per connection for the calibrated HDMI mode.
- Expo and React Native pick any foreground-active scene when they present pickers or
  alerts, and the HDMI scene is one. `HdmiVideoController.present` sends them to the phone;
  keep that override, or the photo library can open on the truck.
- Playlists always call `setPlacement` with 0,0 and 100% after start, because prepared
  clips are already in HDMI pixels. The calibration grid stays in HDMI coordinates,
  hides video, is never persisted, and clears on Stop/error/expiry.
- Repeat settings are stored per account in `repeat.json`. Repeat-one saves the selected clip ID
  and its successors, so removal advances in playlist order. Server imports keep the repeated clip playing.
  iOS preflights each asset, uses `AVPlayerLooper` for a single repeating item, and maintains
  the `AVQueuePlayer` tail for the selected repeat mode. Playlist files are readable after first unlock and
  their directory is excluded from backup during preparation. Android uses
  the selected Media3 repeat mode, a local wake lock, and `HdmiPlaybackService` (mediaPlayback
  foreground service with an ongoing notification). API 30+ uses an independent
  display window context so switching apps can continue playback; older Android
  pauses in background. Pause, Stop, errors, display removal and release stop the
  service. No notification permission prompt is shown; Android 13+ may hide the
  notification in the drawer if permission is denied. Locking Android may still
  blank HDMI: use the dim control and verify the actual phone/adapter combination.
- Shared controls include the measured `VanStrip`, grouped lists, notices, page sheets and segmented choices. The playlist owns its progress bar and action lists. Calibration uses HDMI mode choices and numeric steppers. Account, fit, file and preview sheets keep the playlist focused.
- `src/features/screen/` keeps only the rendering the playlist reuses: `renderVideo`
  (native through the local `modules/screen-video/` module, canvas/mediabunny on web),
  `screenLayout.ts` (centred contain/cover `placement` and `resolutionLimits`), `Preview`
  and `videoFiles`. `resolutionLimits` (even sides, 64–4096) and the playlist's
  `outputSize` must match the checks in `ScreenComposition.swift` and `ScreenEffect.kt`.
  Keep native videos on disk and use session/job IDs to reject stale events. Release
  readers before deleting files.
- Use npm. `package.json` and `package-lock.json` are authoritative for versions.
  Keep them in sync.
- In every build, Release included, `admin` / `admin` signs in offline to a
  local Operator preview (`signInOffline`), so the app works without Metro or
  the API. It has no access token, skips the server session check, blocks
  protected API calls, and persists its original 30-day deadline across reloads. Sign-out clears it. Only development
  builds prefill and mention these values on the sign-in screen. Never turn them
  into real backend credentials.
  Playlist phone imports and HDMI work in this preview; server Files access does not.

## Local setup and running the app

- Use Node.js 24 or newer. Check the active Node version before installing or
  running commands; a shell may default to an older installed version.
- Run `npm ci` when dependencies are missing or out of date. Preserve existing
  environment files and settings.
- Follow `../backend/README.md` for the API and database prerequisites. The app
  can display its sign-in screen without a working API, but authentication needs
  the API, the current database schema, and an existing account. Do not describe
  a visible sign-in screen as a verified sign-in flow.
- Browser preview: run `npm run web`, then open `http://localhost:5173`.
  This is the driver app; the separate admin dashboard lives in `../admin/`.
  Both default to port 5173. Check for an existing server before starting another,
  and do not terminate an unrelated process to free the port.
- Native preview: run `npm start`, then open the project in Expo Go or a
  compatible development build. A phone must be able to reach both Metro and
  the API. `localhost` on a physical phone refers to the phone itself.
- If Expo's automatic simulator-window activation fails, keep Metro running
  separately and open the project from the available Simulator or Device Hub.
  Verify the app is visible before reporting that it launched.

## Expo changes between SDKs — check the installed version

Expo ships breaking changes in every SDK release, and APIs you remember may be
renamed, moved or removed. Before writing code against an Expo, EAS or React
Native API:

1. Read the major version of `expo` in `package.json` (currently SDK 58).
2. Check the installed package's type definitions in `node_modules`, and the
   matching versioned docs at `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, start from `https://docs.expo.dev/llms.txt`.

React Native differs from the browser in ways the web client's code relies on:

- React Native's `URL` class doesn't validate its input. Check URL shapes with a
  regex, as `apiBase` in `src/lib/api.ts` does.
- There is no global `DOMException`. Cancellations throw an `Error` named
  `AbortError`.
- The `fetch` polyfill appends `_=<time>` to the URL when given a `cache` option,
  so don't pass one.
- `AbortSignal.timeout` and `AbortSignal.any` exist in React Native 0.88; recheck
  this if React Native changes major version.

## Commands

Run these from `mobile/`:

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from the lockfile |
| `npx expo install <package>` | Add a dependency at the version matching the SDK. Use it instead of `npm install` for anything Expo or React Native |
| `npm install <package>` | Add a plain JavaScript dependency with no native code |
| `npm start` | Start Metro; open the app in Expo Go or a development build |
| `npm run web` | Run the driver app in a browser on port 5173; stop the admin dashboard first if it uses that port |
| `npm run ios` | Start Metro and open the iOS simulator |
| `npm run android` | Start Metro and open an Android device or emulator |
| `npm run build:ios -- --device` | Build and install the iOS development app with native HDMI support |
| `npm run build:android -- --device` | Build and install the Android development app with native HDMI support |
| `npm run typecheck` | Type-check with `tsc --noEmit` |
| `npm run lint` | Run Oxlint using `.oxlintrc.json`; it prints nothing when clean |
| `npx expo-doctor` | Check dependency versions and the app config |
| `npx expo export --platform android --platform ios --output-dir <tmp>` | Bundle both platforms with Metro without a device |
| `npx expo export --platform web --output-dir <tmp>` | Produce a browser bundle |

There is no test runner. Do not report tests as passing when only the checks
above ran.

## Browser support

- Keep `web` in `app.json`'s platforms and use Metro for web. Install browser
  dependencies through `npx expo install` so `react-dom`, `react-native-web`, and
  `@expo/metro-runtime` stay compatible with the installed SDK.
- Keep browser-specific code outside route files when possible. Metro resolves
  `.web.ts` modules for the browser; the base module must remain usable on native.
- SecureStore is a native API. Use `src/auth/storage.web.ts` for browser storage
  and `src/auth/storage.ts` for secure device storage. Keep their exports aligned.
  Browser sessions use the tab's `sessionStorage`, not persistent `localStorage`.
- Browser requests use CORS. The page's exact origin must match the backend's
  `FRONTEND_ORIGIN` (normally `http://localhost:5173`). Native requests have no
  browser-origin restriction. Do not disable CORS to make a preview work.
- Guard access to `window` or other browser globals when code can run outside
  the browser. Keep shared components and API helpers compatible with all three
  platforms.

## Native code and builds

- `ios/` and `android/` are generated (Continuous Native Generation) and ignored
  by Git. Never create or edit them by hand; configure native behaviour in
  `app.json` and config plugins. Run `npx expo prebuild` or EAS Build to produce them.
- Expo Go includes only its bundled native modules. After adding a library with
  native code, the app needs a development build: `npx expo run:ios|android`
  locally, or `npx eas-cli@latest build --profile development`.
- `ios.bundleIdentifier` and `android.package` (`com.camioane.driver`) are
  placeholders. Confirm them before the first store build: they can't change
  after publishing.
- Prefer Expo modules over third-party libraries, and reuse the installed stack
  before adding overlapping dependencies.

## Code conventions

- Match the frontend: TypeScript function components with hooks, two-space
  indentation, single quotes, no semicolons, `import type` for type-only
  imports, and relative imports only.
- `tsconfig.json` enables `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`
  and the unused-code checks. Avoid enums and parameter properties. Do not weaken
  checks to make code compile.
- `src/env.d.ts` references `expo/types` so a fresh checkout type-checks without
  the untracked `expo-env.d.ts` that `expo start` writes.

## Structure

- `src/app/` holds Expo Router routes only: every file there is a screen, and
  `_layout.tsx` files define navigators. Keep everything else outside it.
  - `_layout.tsx` holds the splash screen until the saved session loads,
    and uses `Stack.Protected` to show `(app)` when signed in and `sign-in`
    otherwise.
  - `(app)/_layout.tsx` checks every session with `GET /users/me`, applies the
    role gate, and provides `UserContext`. It is keyed on the session `revision`.
- `src/auth/` holds session state, platform storage, and the current-user context;
  `src/lib/` holds the API client, query client, user types and validation, and
  theme tokens.
- `src/components/` holds components used by more than one screen. A small
  component used by one screen stays in that route file, unexported, as `Field`
  does in `sign-in.tsx`. Move it to `src/components/` once a second screen needs it.

## State and data

- Zustand (`src/auth/session.ts`) owns session state. Regular accounts persist short-lived access, a renewal credential and the fixed 30-day deadline. Preview persists only its mode and deadline under the same key, `camioane.session.v1`. `src/auth/storage.ts` uses
  `expo-secure-store` on native; `storage.web.ts` uses the browser tab's
  `sessionStorage`. Account switches and sign-out go through `replaceSession`, which
  aborts the global request signal, clears the TanStack Query cache, bumps
  `revision`, and persists the change. Storage writes are chained so they land
  in order on every platform.
- `startSessionSync` checks expiry at the deadline and on foreground return. A
  started playlist defers sign-out until it loses focus. Silent access renewal preserves the session revision and ongoing playback.
- TanStack Query owns server data. Don't copy it into Zustand. `focusManager`
  treats the app becoming active as focus, so the session check refetches while the token is valid.
  Keep verified screens mounted on a failed network recheck. A rejected renewal or a repeated 401 signs the user out.
- `src/lib/api.ts` is the single typed fetch client. It runtime-decodes every
  response, times out after 15 s (10 minutes for file transfers), drops responses that arrive after a session
  change, and signs out if renewal is rejected or the retried read still returns 401. Mirror changes to the web client's shared
  logic (`../admin/src/lib/api.ts`, `../admin/src/auth/session.ts`) when
  they apply here.
- `EXPO_PUBLIC_API_BASE_URL` points to `https://camioaneadv-production.up.railway.app`
  in tracked `.env.production` and this machine's ignored `.env.local`. Removing the
  local override restores the development fallback to Metro's or the page's host
  on port 3000. For browser development, select a backend that allows the page's
  origin. Release requires HTTPS. Never put secrets in
  `EXPO_PUBLIC_*` variables.

## UI and verification

- Follow the mobile [design system](DESIGN.md). Update it alongside semantic roles and system text styles in `src/lib/theme.ts`.
- Tappable elements are at least 44 points tall. Input text is 16px. Label every
  control for screen readers, and announce errors (`accessibilityRole="alert"`
  or `accessibilityLiveRegion`).
- After changing code, dependencies or config, run `npm run typecheck`,
  `npm run lint`, and the Android/iOS `expo export` bundle check. Include the web
  export for browser or shared-code changes.
- Verify browser changes in the browser. Check the changed interactions and
  reload behavior; check sign-in, restore, and sign-out when changing session
  handling and a usable backend/account is available. When a device or simulator
  is available, also check changed native interactions there.
- Report failures, checks that could not run, and backend prerequisites that
  block verification. Do not create accounts or change their roles just to make
  a check pass unless the user requests it.
- For documentation-only changes, review accuracy and run `git diff --check`;
  builds, servers, and database changes are unnecessary.
