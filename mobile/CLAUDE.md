# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Read and follow [CLEAN_CODE.md](../CLEAN_CODE.md) when writing or changing code.
It defines the shared JavaScript/TypeScript function conventions; continue
following the package-specific rules as well.

## Overview

This is the **Camioane Driver** mobile app - an Expo (React Native) application for iOS, Android, and web. It serves drivers and operators of LED-screen trucks who run advertising campaigns. The app handles authentication and session management, calibrates the truck's three LED panels, and plays a prepared HDMI playlist on the truck screens. Backend APIs for route assignments, shifts, and fleet management don't exist yet.

**Stack:** Expo SDK 58, React Native 0.88, React 19, TypeScript 6, Zustand, TanStack Query, Expo Router.

## Commands

Run from `mobile/` using Node.js 24+:

```bash
# Setup
npm ci                           # Install dependencies (required after clone or updates)

# Development
npm start                        # Start Metro; open in Expo Go or dev build
npm run web                      # Run driver app in browser at http://localhost:5173
npm run ios                      # Start Metro and open iOS simulator
npm run android                  # Start Metro and open Android emulator

# Native builds (require native toolchains)
npm run build:ios -- --device    # Build & install iOS dev app with HDMI support
npm run build:android -- --device # Build & install Android dev app with HDMI support

# Verification
npm run typecheck                # Type-check with tsc --noEmit
npm run lint                     # Run Oxlint (silent when clean)
npx expo-doctor                  # Check dependency versions and config
npx expo export --platform android --platform ios --output-dir /tmp/test  # Bundle both platforms
npx expo export --platform web --output-dir /tmp/test-web                 # Bundle for web

# Dependencies
npx expo install <package>       # Add Expo/React Native dependencies (use this, not npm install)
npm install <package>            # Add plain JS dependencies only
```

**Important:** There is no test runner. Don't report tests as passing when only build/lint/typecheck ran.

## Development Setup

1. **Backend required:** Native builds use the deployed Railway API. For a local backend, follow `../backend/README.md`. The app can show sign-in without it, but authentication requires a running API, database, and existing account.

2. **API address:**
   - Release embeds `https://camioaneadv-production.up.railway.app` from `.env.production`. This machine’s ignored `.env.local` sets the same address for development.
   - Removing `.env.local` restores the development fallback to Metro’s host on port 3000. Restart Metro after changing the address.
   - Browser development requires `EXPO_PUBLIC_API_BASE_URL` pointing to a backend that allows the exact page origin. Railway does not allow localhost origins.

3. **Preview modes:**
   - **Expo Go:** `npm start`, scan QR code (playlist and calibration unavailable)
   - **Browser:** `npm run web` at port 5173 (conflicts with admin dashboard port)
   - **Development build:** `npm run build:ios|android -- --device` for HDMI playback

4. **Offline preview account:** In every build, Release included, `admin` / `admin` opens a local Operator preview with no backend token, so the app runs without Metro or the API. The phone remembers the preview and its fixed 30-day deadline across restarts. Protected API calls remain blocked. Only dev builds prefill and mention it on the sign-in screen.

## Architecture

### Session & Authentication
- **Session store:** Zustand (`src/auth/session.ts`) persists regular-account credentials and their deadlines, or the offline preview and its deadline, under `camioane.session.v1`
- **Storage:**
  - Native: `expo-secure-store` (iOS Keychain/Android Keystore) via `src/auth/storage.ts`
  - Web: `sessionStorage` via `src/auth/storage.web.ts`
- **Flow:** `POST /users/mobile/login` → verify with `GET /users/me` → renew access as needed until day 30 and recheck on foreground return
- **Sign-out triggers:** Manual sign-out, rejected renewal, or a repeated 401 ends the session. Expiry signs out unless a started playlist holds the screen open. While held after expiry, skip protected requests and foreground rechecks. A network failure after initial verification keeps the screens mounted.
- **Session changes:** Switching accounts or signing out aborts requests, clears the query cache, and bumps `revision`. Silent renewal preserves the current screen.

### API Client
- **Single source:** `src/lib/api.ts` - typed fetch with runtime decoding
- **Features:**
  - 15s timeout via `AbortSignal.timeout`
  - One renewal and retry for a rejected access token
  - Drops responses arriving after session changes
  - Preview mode blocks authenticated requests
- **Endpoints:** Mobile sign-in, renewal, and sign-out use `/users/mobile/login`, `/users/mobile/refresh`, and `/users/mobile/logout`. Account verification uses `/users/me`.

### Routing & State
- **Router:** Expo Router with file-based routes in `src/app/`
  - `_layout.tsx`: Splash → restore session → `Stack.Protected` gate
  - `(app)/_layout.tsx`: Checks session, applies role gate, provides `UserContext`, keyed on `revision`
  - `sign-in.tsx`: Sign-in screen
  - `(app)/index.tsx`: Playlist HDMI home with an account sheet
  - `(app)/playlist.tsx`: compatibility redirect to the playlist home
  - `(app)/calibration.tsx`: Calibrare ecrane (native builds only)

- **Data:** TanStack Query owns server data (never copy to Zustand)
  - `focusManager` rechecks session when app becomes active
  - Queries invalidated on session changes

### Native Integration: HDMI Player

See the [truck LED reference](../hardware_docs/Truck-LED-Screens-and-Signal.md#phone-playlist) for how the negotiated frame and the calibrated playlist reach the physical panels.

- **Location:** `modules/hdmi-player/` (local Expo module, autolinked)
- **Config plugin:** `modules/hdmi-player/app.plugin.js` modifies native projects
- **Platform implementations:**
  - iOS: `AVQueuePlayer` + `AVPlayerLooper` with external `AVPlayerLayer`, separate scene for external display
  - Android: Media3 ExoPlayer in a `Presentation`
  - Web: Unavailable state shown
- **Generated folders:** `ios/` and `android/` are created by `expo prebuild`/EAS Build, not committed
- **Rebuilds required:** After native dependency changes, config changes, or HDMI module updates

### HDMI playlists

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
- `src/features/screen/` keeps only the rendering the playlist reuses (`renderVideo`,
  `screenLayout.ts`, `Preview`, `videoFiles`). The direct HDMI test and the
  **Ecrane camioane** editor were removed on 2026-12-03.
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
- `src/components/FilePicker.tsx` (`selectedIds`) and `DimOverlay.tsx`
  serve the playlist. Web and Expo Go show the unavailable state without attempting
  native playlist operations.

### Cross-Platform Considerations
- **Platform-specific files:** `.web.ts` modules override base `.ts` for browser (e.g., `storage.web.ts`)
- **React Native differences from browser:**
  - `URL` class doesn't validate (use regex checks)
  - No global `DOMException` (cancellations are `Error` with name `AbortError`)
  - `fetch` appends cache-busting params if `cache` option used (don't pass it)
  - `AbortSignal.timeout` and `AbortSignal.any` available in RN 0.88

## Code Conventions

- **Style:** Two-space indent, single quotes, no semicolons, `import type` for types, relative imports only
- **TypeScript:** Strict mode with `verbatimModuleSyntax`, `erasableSyntaxOnly`, unused checks enabled
- **Avoid:** Enums, parameter properties (use object types instead)
- **Component placement:**
  - Single-use: Keep in route file unexported
  - Multi-use: Move to `src/components/`

## File Structure

```
src/
├── app/                    # Expo Router routes (screens + layouts only)
│   ├── _layout.tsx         # Root: splash, session hydration, protected routing
│   ├── sign-in.tsx         # Sign-in screen
│   └── (app)/              # Authenticated routes group
│       ├── _layout.tsx     # Session check, role gate, UserContext provider
│       ├── index.tsx       # Playlist HDMI home
│       ├── playlist.tsx    # Playlist HDMI
│       └── calibration.tsx # Calibrare ecrane
├── auth/                   # Session management
│   ├── session.ts          # Zustand store, sign-in/out, sync logic
│   ├── storage.ts          # Secure store (native)
│   ├── storage.web.ts      # SessionStorage (browser)
│   └── currentUser.tsx     # UserContext provider
├── lib/                    # Shared utilities
│   ├── api.ts              # Typed fetch client with decoders
│   ├── queryClient.ts      # TanStack Query configuration
│   ├── screenBrightness.ts # Native dim/restore; screenBrightness.web.ts disables it on web
│   ├── theme.ts            # Design tokens, type scale (from DESIGN.md)
│   ├── user.ts             # User types, role validation
│   └── useScreenDim.ts     # Dim overlay state and brightness lifecycle
├── components/             # Shared components
│   ├── Button.tsx          # Button component
│   └── Screen.tsx          # Screen layout wrapper
└── env.d.ts                # Expo types reference

modules/hdmi-player/        # Native HDMI module (local Expo module)
├── index.ts                # Native module exports
├── index.web.ts            # Web unavailable state
├── app.plugin.js           # Expo config plugin
├── ios/                    # iOS native code (AVFoundation)
├── android/                # Android native code (Media3)
└── src/                    # TypeScript types

ios/                        # Generated by expo prebuild (not committed)
android/                    # Generated by expo prebuild (not committed)
```

## Verification After Changes

1. **Always run:**
   ```bash
   npm run typecheck
   npm run lint
   npx expo export --platform android --platform ios --output-dir /tmp/test
   ```

2. **For browser/shared code changes:**
   ```bash
   npx expo export --platform web --output-dir /tmp/test-web
   ```

3. **Manual testing:**
   - Browser changes: Verify in browser
   - Native changes: Test on device/simulator when available
   - Session handling: Check sign-in, restore, sign-out if backend available

4. **Report honestly:** State if checks couldn't run or backend prerequisites are missing

## Key Files to Check Before Changes

- `package.json` / `package-lock.json`: Dependency versions (keep in sync)
- `app.json`: Native config (bundle IDs can't change after publish)
- `.oxlintrc.json`: Linting rules
- `tsconfig.json`: TypeScript strict config
- `DESIGN.md`: Indicatoare de drum, native controls, system typography and semantic colours
- `../AGENTS.md`: Repository-wide rules
- `AGENTS.md`: Mobile-specific rules (read before making changes)
- `README.md`: Setup instructions and hardware verification

## Role Gate

Only `DRIVER` and `OPERATOR` roles access app features. Other roles see explanation + sign-out button. The gate is in `src/lib/user.ts` (`appRoles` function).

## Expo SDK Version Awareness

**Critical:** Expo ships breaking changes every SDK release. Before using Expo/EAS/React Native APIs:
1. Check `expo` version in `package.json` (currently SDK 58)
2. Verify API in `node_modules` type definitions
3. Reference versioned docs: `https://docs.expo.dev/versions/v58.0.0/`
4. For general info: `https://docs.expo.dev/llms.txt`

## User Workflow Preferences

- **Don't write tests** unless explicitly requested (feature work doesn't imply test request)
- **Don't read logs** (Metro, device, application, server) unless explicitly requested
- **Don't create accounts** or change roles to make checks pass unless requested
