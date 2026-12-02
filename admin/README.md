# Camioane App admin

React, TypeScript, and Vite administrator dashboard connected to the Express API and PostgreSQL. Administrators can list, create, edit, and delete accounts and assign Admin, Operator, Driver, and User roles. Management access requires a currently valid Admin role; the other roles currently have account/profile access.

## Development

Start the backend and provision an administrator using `npm run admin:bootstrap` from `../backend/`; see its README. Then, from `admin/`:

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Development and preview use port 5173 with strict port selection, matching the backend's default CORS origin.

The development API URL defaults to `http://localhost:3000`. To customize it, copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL`. Restart Vite after environment changes. The value is public and can be an HTTP(S) API base URL or a same-origin proxy path; never put private keys or database credentials in it.

For a production build, explicitly set `VITE_API_BASE_URL` to the deployed API URL (or configured same-origin proxy path) before building:

```sh
npm run build
npm run lint
npm run preview
```

Production has no localhost fallback. For a local production preview, build with `VITE_API_BASE_URL=http://localhost:3000` in `.env.local`. Configure the backend's `FRONTEND_ORIGIN` to the actual frontend origin. See [Deploying to Railway](#deploying-to-railway) for production hosting with HTTPS and SPA fallback.

## Deploying to Railway

Deploy the admin app as a second service from the same repository, alongside the
[API service](../backend/README.md#deploying-to-railway). Configure it in Railway's
dashboard using the automatically detected `Dockerfile`; no `railway.toml` is
needed. [Config as Code is deprecated](https://docs.railway.com/config-as-code)
and unavailable to new services.

Add a GitHub service from `Andrei1694/Camioane_Adv` and configure:

| Setting | Value | Reason |
| --- | --- | --- |
| Root Directory | `admin` | Railway automatically builds the admin `Dockerfile` in this directory |
| Watch Paths | `/admin/**` | Only admin changes trigger an admin deployment |
| Healthcheck Path | `/` | Wait for HTTP 200 on the service's `PORT` before accepting the deployment |
| Restart Policy | On Failure | Restart Caddy if its process exits with an error |
| Pre-deploy Command | None | The app has no migrations or runtime setup |
| Volume | None | All served files are built into the image; the service is stateless |

Leave Build and Start Command overrides unset; the Dockerfile supplies both.
Multiple replicas are supported. The image defaults to `PORT=8080`; if you
override it, use the same port for the public domain's target port.

Set these service variables in the dashboard before building:

| Variable | Value and reason |
| --- | --- |
| `VITE_API_BASE_URL` | Required: `https://${{<api service>.RAILWAY_PUBLIC_DOMAIN}}`, replacing `<api service>` with the API service name (for example, `backend`). The browser calls this public API directly; there is no same-origin proxy. The build rejects missing values and values that do not start with `https://` |
| `VITE_MAP_STYLE_URL` (optional) | Public map style URL; unset or empty uses `https://tiles.openfreemap.org/styles/positron` |
| `VITE_ROUTING_API_URL` (optional) | Public OSRM-compatible route URL; unset or empty uses `https://router.project-osrm.org/route/v1`. The default OSRM demo server is not intended for production traffic; configure a suitable provider for production |

All `VITE_*` values are public and baked into the JavaScript at build time; never
put secrets in them. Applying variable changes in Railway triggers a new build
and deployment; restarting an existing image cannot change its API URL.
[Railway requires build variables to be declared as `ARG`s](https://docs.railway.com/builds/dockerfiles#using-variables-at-build-time),
so keep new `VITE_*` variables declared in the Dockerfile's build stage.
Local `.env` files are excluded from the image.

Deploy in this order:

1. Deploy the API, generate its public Railway domain, and bootstrap an
   administrator as described in the [API guide](../backend/README.md#deploying-to-railway).
2. Add the admin service, apply the settings and variables above, and deploy it.
3. Generate the admin service's Railway domain with target port **8080**. Railway's
   edge provides HTTPS; Caddy serves HTTP inside the container.
4. Set the API service's `FRONTEND_ORIGIN` to
   `https://${{<admin service>.RAILWAY_PUBLIC_DOMAIN}}`, replacing `<admin service>`
   with the admin service name (for example, `admin`). Apply the change to redeploy
   the API so CORS allows the admin origin. For a custom admin domain, use that
   exact HTTPS origin instead, without a trailing slash.
5. Open the admin HTTPS URL and sign in with the bootstrapped administrator.

The multi-stage image builds with Node.js 24 and all locked dependencies,
including the development dependencies needed to type-check `tests/`. Its
runtime uses Caddy as a non-root user to serve only `dist/`, with gzip and Zstandard
compression. Application routes such as `/users` and `/files/<id>/edit` fall back
to `index.html`. HTML and other non-hashed files use `Cache-Control: no-cache`;
existing hashed `/assets/*` files are immutable for one year. Removed assets
return 404 instead of HTML, allowing TanStack Router's existing lazy-load
recovery to reload an open tab once after a redeploy.

For a local container check, run from `admin/`:

```sh
docker build --build-arg VITE_API_BASE_URL=https://api.example.test -t camioane-admin .
docker run --rm -p 8080:8080 camioane-admin
```

Open `http://localhost:8080/routes` to check the app's SPA entry point. API calls
will fail against the example URL; use a reachable HTTPS API with the matching
`FRONTEND_ORIGIN` to check sign-in and authenticated pages. Stop the container
with Ctrl+C when finished.

## Authentication and navigation

- `/` redirects to login or the appropriate signed-in view.
- `/login` accepts existing accounts only; account creation is administrator-controlled.
- `/files` lists, uploads, previews, downloads and deletes uploaded images and videos; it requires administrator access.
- `/files/:fileId/edit` opens the administrator-only video editor for one uploaded MP4.
- `/users` requires administrator access.
- `/cars` manages persistent fleet inventory and requires administrator access.
- `/config-variables` manages shared configuration variables and requires administrator access.
- `/routes` opens the administrator-only route builder.
- `/profile` lets every signed-in account, whatever its role, set or remove its own profile picture.
- `/access-denied` explains missing management access and lets Admin accounts retry their access check. Successful revalidation returns to `/users`; sign-out remains available in navigation.

Signed-in views share a sidebar with role-aware navigation, the verified account's picture, email and role, a Profile link, and sign-out. Below 768px, navigation opens in a modal drawer with keyboard focus containment, Escape/backdrop dismissal, and focus restoration. A skip link moves keyboard users directly to the page content. Login and session-verification screens keep their standalone layout.

The assigned role name is separate from verified management access. After `GET /users/me` verifies an Admin account, one shared `GET /users` query checks administrator access and supplies the Users table. `/dashboard`, `/files` (and its video editor), `/users` and `/routes`, including their navigation links, require a successful access check. Non-admin accounts never request the administrator user list.

Access is rechecked on page entry, window focus/tab visibility, reconnect, and manual retry, without polling. A `403` from a list or management mutation discards cached users and redirects to account access without signing out. Inactive, future, and expired Admin roles still allow login/profile access; reactivating the shared role allows access to be restored with the same unexpired session. The UI cannot distinguish the reason for denial because the API exposes role names only, not IDs, active flags, or validity dates. Role changes become visible at the next access check or management API response.

The one-hour bearer token and expiry persist under `camioane.session.v1` in local storage, so refreshes and browser reopening preserve an unexpired session. Every restored session is validated through `GET /users/me`. Browser storage never contains passwords, user lists, or a trusted role.

Expiry or a protected API 401 clears the session and private query cache. Logout and account replacement cancel outstanding requests; other tabs synchronize through storage events. An unavailable local-storage API falls back to in-memory sign-in with a notice. Failed session/access checks show retry without discarding the session and block management views until verification succeeds. There are no refresh tokens.

Email, password, or role changes revoke the affected account's existing sessions. Editing your own email/password signs you out with an explanation. Self-deletion and self-demotion are disabled in the UI and rejected by the backend.

## Action notifications

Action outcomes use the shared in-memory toast system. Toasts appear at the bottom right (across the bottom on phones), survive navigation, and clear on reload or any session change. There is no notification history or backend delivery. Dashboard toasts identify their sample actions.

Components obtain a session-bound callback with `useNotify` from `src/lib/useNotify.ts`:

```tsx
const notify = useNotify()

// Call after the operation succeeds, preserving existing session and access checks.
const id = notify({ variant: 'success', message: 'User updated.' })
notify({ variant: 'error', message: "Couldn't delete the file. Please try again." })
notify({
  variant: 'success',
  message: 'Saved the edited video to Files.',
  action: { label: 'View files', onClick: () => { void navigate({ to: '/files' }) } },
})
```

`NotificationInput` supports `success`, `error`, `warning`, and `info`, a plain-text message, an optional duration in milliseconds (`0` means persistent), and an optional action. Actions always persist until acted on or dismissed. The callback returns an ID, or `undefined` for a stale session or empty message. `dismissNotification(id)` and `clearNotifications()` are available from `src/lib/notifications.ts`; non-component code can call `notifyForSession(input, revision)` with the revision captured when its work began. Do not capture a new revision after an asynchronous operation finishes.

Three toasts display at once, with the rest queued in arrival order. Identical variant/message pairs return the existing ID without restarting its timer. Success/info last five visible seconds and warning/error eight by default. Timers pause on hover, keyboard focus, hidden tabs, and native modal dialogs; queued notifications start their timers only on display. Modal dialogs defer toast presentation and announcements until they close. Notifications announce once without moving focus.

Keep validation, form submission failures, query errors, authentication notices, upload/export progress and retries, and route-builder status inline. Do not also toast those messages. Emit outcomes in action handlers, never in query-state effects or a global API interceptor. Only explicit user cancellations produce info toasts; component cleanup and stale-session requests remain silent.

## Cars

Open **Cars** in the sidebar as an administrator to manage the shared inventory
through `/cars`. The page loads the full fleet and filters it locally by plate,
make/model, driver name, route and administrative status. Data survives navigation
and reloads. The inventory starts empty; fictional sample cars are not imported,
and the dashboard retains its independent sample fleet.

Plate and make/model are required. Driver names are optional text; routes are
Centru, Nord, Vest, Est, Sud or Unassigned, independent of the route builder.
Status is Active, Maintenance or Inactive, not controller connectivity. Plates
are trimmed and uppercased, with duplicates detected without case, whitespace or
hyphens. Limits are 32 characters for normalized plates and 200 for make/model
and driver names; the backend enforces these rules and database uniqueness.

The editor retains its loaded snapshot and version even when the list refreshes.
An outdated save shows a conflict and keeps entered values. **Reload car**
explicitly replaces them with the latest saved details. Ordinary failures remain
inline, and a deleted record explains why it can no longer be saved. Save and
Delete show pending feedback and disable repeated submission. Delete names the
plate in a native dialog, permanently removes the record, and blocks dismissal
while the request is pending. Successful saves clear filters and restore focus.

Loading, empty results, connection errors and Retry are explicit. Shared API
types/limits live in `src/lib/car.ts`, and session-scoped queries start with
`carsKey(revision)`. The existing API client handles cancellation and session
expiry; car queries and mutations send access-denied responses through the shared
admin-access handler. Cars use no browser persistence or polling.

## Configuration variables

Open **Variabile de configurare** in the sidebar to create, edit, search, and
delete shared variables through `/config-variables`. The table shows each name,
value, and description; search matches all three fields. Long content scrolls
inside its cell, and narrow screens stack rows with visible field labels.

Names are required, case-sensitive, unique, and limited to 200 characters after
trimming. Values and descriptions may be empty. Names and descriptions are
trimmed; value whitespace and line breaks are preserved. All fields reject null
characters. The API enforces its 16 KiB request limit and reports oversized
requests inline without discarding the editor.

The inline editor owns the loaded record and version independently of background
refreshes. Conflicts keep entered values until **Reîncarcă variabila** explicitly
loads the latest version. Successful saves clear search so the saved row is visible.
Deletion uses a native confirmation dialog; Cancel has initial focus and pending
actions block repeat submissions and dismissal. A deleted record is removed from
the list, and missing records receive a specific explanation. Session changes or
lost administrator access prevent late responses from publishing private data.

This page manages stored variables only; saving one does not automatically change
existing application settings. Apply the backend's `add_config_variables` migration
and regenerate its Prisma Client before using the page. No new dependencies or
environment settings are needed.

## User management

The table shows each account's picture and email, role, and row actions. Add/Edit uses the existing inline form. Emails are normalized and checked for duplicates; the backend remains authoritative. New passwords are required, while an empty edit password is omitted. Passwords contain 12–128 Unicode characters with spaces preserved.

Save and Delete update the table only after server success and refresh the shared access/users query. Requests show pending feedback and disable repeated submissions. Form values remain after ordinary save failures; losing management access closes the management view. Delete asks for confirmation naming the account. Loading, empty, verification errors, invalid input, and access-denied states are explicit. Role assignment always uses the four enum names, defaults to User for new accounts, and does not filter roles by their validity; the backend resolves assignments.

TanStack Query owns API data, Zustand owns session state, and TanStack Router owns navigation. The API client and shared user types live in `src/lib/`; session behavior lives in `src/auth/`. The Users page and its form remain under `src/pages/UsersPage/`. Styling stays in plain CSS.

The previous `camioane.users-demo.v1` local-storage data is neither read, modified, nor imported. Demo users are not backend accounts.

## Profile pictures

Open **Profile** at the bottom of the sidebar, or visit `/profile`. Every role can use it. Administrators can also change anyone's picture from **Edit** on the Users page; there the picture saves on its own, straight away, apart from the form's Save.

- **Upload picture** (or **Change picture**) opens a picker limited to JPEG, PNG and WebP and uploads the picked file at once with `PUT /users/:id/avatar`, showing the shared upload progress with Cancel. An empty file, another declared type, or a file over 10 MiB is refused before any byte is sent; the API still checks the content. It decodes the image, applies its orientation, crops it to a centred 512×512 square and stores it as WebP without metadata.
- **Remove picture** asks first, then calls `DELETE /users/:id/avatar`.
- A change rewrites the cached signed-in account and the cached user list from the API's reply (`replaceCachedUser` in `src/auth/currentUser.ts`), so the sidebar and the Users table update without a reload. Picture changes don't end any session.

Every user from the API carries `avatar: { url, updatedAt } | null`. The decoder accepts only the user's own `/users/<id>/avatar` path, because the bearer token goes wherever it points. `Avatar` (`src/components/`) fetches the picture with the token, keyed on `updatedAt` so a new upload is a new request and an unchanged picture is fetched once, and shows it through an object URL. Without a picture, or while it loads or if it fails, it shows the email's first letter.

## Files

Open **Files** in the sidebar, or visit `/files` as an administrator. The page uses the backend's `/files` API, so an active admin sees every user's files, newest first, 50 per page with Previous and Next. Each row shows the name and type, the owner's email from the shared users query ("Deleted user" once the account is gone), the local upload day and time, and the size in decimal units.

- **Upload file** opens a picker limited to JPEG, PNG, WebP and MP4, one file at a time. A file whose declared type is something else, or that is empty, is refused before any byte is sent; the API still checks the content of everything else. Uploads go through `XMLHttpRequest` in `src/lib/api.ts`, because `fetch` cannot report upload progress. The block shows "12.4 of 48.0 MB · 26%", then "Checking and saving…" once every byte is sent, with Cancel. Leaving the page during an upload asks first and cancels it. Failures stay in the block; Retry appears only for network, conflict and server errors.
- **Preview** opens a dialog that fetches that one file with the bearer token and shows the image or plays the video, with Download reusing the loaded file. **Download** fetches the file and saves it under its original name. Both load the whole file into memory: the API has no thumbnails or range playback.
- **Edit** (videos only) opens the video editor described below.
- **Delete** asks for confirmation naming the file. The API deletes for its owner too.

Formats, sizes and owners are not filtered or searched: the API supports only `limit` and `offset`.

## Video editor

Open it with **Edit** on a video row in Files, or visit `/files/<file id>/edit` as an administrator. The page is lazy-loaded and cuts one uploaded MP4:

- The preview plays the edit, not the source: it jumps over the cuts. The video loads whole into memory, like Preview, because the API has no range playback.
- The timeline uses [`@xzdarcy/react-timeline-editor`](https://github.com/xzdarcy/react-timeline-editor). Each kept segment is a bar on one row, packed end to end, so the timeline always shows the exported video. Drag a bar's edges to trim it, drag the bar to reorder it, click the ruler or drag the playhead to seek, and use **Split at playhead**, **Delete segment**, **Undo**, **Redo** (also Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z), **Reset** and the zoom buttons.
- The table under the timeline repeats each segment with its source in and out points in seconds, which can be typed, and Earlier, Later and Delete buttons. Together with the **Playhead** slider under the preview, it is the keyboard route through the editor; the timeline itself is pointer-only.
- **Export to Files** renders the edit in the browser with WebCodecs, through [mediabunny](https://mediabunny.dev/) (loaded only when you export). It writes an MP4 with H.264 video and AAC sound, or Opus where the browser can't encode AAC (as in Chromium on Linux). Then it uploads the result through `POST /files` as `<name> (edited).mp4`, with the same progress, Cancel and Retry as an upload. The original file is never changed. Browsers without `VideoEncoder` or an H.264 encoder can edit but not export, and the page says so.
- Leaving with an export running, or with an edit that hasn't been exported, asks first.

The API has no `GET /files/:id`, so the editor finds the file's name and type in the Files pages already cached, or else pages through `GET /files?limit=100` until it finds the ID. A missing or malformed ID shows "This file isn't in Files any more, or the link is wrong."

## Truck-screen simulator

**Simulator ecran** at `/simulator` is for administrators. **Simulează** on an MP4 in
Files opens the same page with that video. It shows the three panels flat and to scale
(left 400 × 200 cm, back 200 × 200 cm, right 300 × 200 cm) at their LED resolution, with
a guide grid of cabinets (50 × 100 cm, 128 × 256 LEDs) or modules (25 × 25 cm, 64 × 64
LEDs). Add several MP4s from Files; they loop muted. The list is not saved, and each
video is downloaded whole because the API has no range playback.

Each clip reaches the panels in one of two ways. **Trei copii** matches the phone
playlist: one copy per panel, with the phone's suggested fill or fit, adjustable per
panel. **1:1** draws the file from the top-left corner of the HDMI frame, as the HDMI
test and **Redare pe ecran** do at their default placement. **Automat** uses 1:1 for
files of exactly 2304 × 512 px and three copies for the rest. The phone playlist would
prepare a 2304 × 512 file again, so each panel would show all three copies, reduced; the
page says so.

**Semnal HDMI** sets the frame the phone sends and where the TB60 reads each panel from
it. LEDs outside the frame stay black and are reported in pixels and centimetres. The
defaults are a 2304 × 512 frame and contiguous panels called Version B. The
[truck LED layout comparison](../hardware_docs/Truck-LED-Screens-and-Signal.md#where-each-pixel-goes)
shows both the simulator geometry and the photographed Version A editor regions. The
[field measurements](../hardware_docs/Phone-HDMI-Playback.md#photo-measurements) support
the physical sizes. The installed LED counts and positions still need verification. Enter the read
positions there once known; they are kept in this browser. Brightness and viewing angle
are not simulated, and the TB60's own scaling only as far as these positions describe it.

**Întinde pe toată imaginea** is available when every resulting panel is 64–4096 px
on each side and starts within 4096 px of the origin on each axis. A frame width
of 288–6144 px and height of 64–4096 px fit these limits. For narrower frames,
the rounded panel edges determine whether the smallest panel still reaches 64 px.

The page is written for people who don't know LED screens: opening steps with a drawing
of the truck (closing them is remembered in this browser), a hint beside every control,
what each fit cuts or leaves black, the live HDMI picture with each screen's part of it,
and **Explicații** at the bottom with common questions, how certain each thing is, and a
dictionary.

## Display playback

**Redare pe ecran** at `/display` is available to every signed-in role. Open a
second window on an extended monitor or the truck's HDMI input, then use its
**Ecran complet** button. Play one MP4 from the computer or Files, or build an
ordered, muted, looping playlist. Files and saved truck-screen conversions link
directly to `/files/<file id>/display`. The file picker shows non-admins only their
own files; the management Files page remains admin-only.

Playlists and copied videos persist in IndexedDB separately for each account in
this browser. Sign-out keeps them; clearing site data removes them, and browsers
may reclaim storage unless persistence is granted. The test video is temporary.
X/Y offsets and 10–400% scale are saved for the browser, with fit/reset controls,
clipping warnings and a temporary calibration grid. At 100%, one video pixel maps
to one output-frame device pixel. Stop clears the grid, returns to item zero and
blacks out the video. List changes require Play again. Closing the page or signing
out closes the output window. A wake-lock warning appears if the browser cannot
keep the output awake.

Screen enumeration and automatic window placement require a browser supporting
Window Management (Chrome or Edge) and permission. Otherwise move the popup by
hand. The operating system chooses the HDMI mode; browsers cannot enumerate it.
Mobile screen dimming and bundled sample videos are omitted. Actual TB60 output,
monitor scaling, and continuity between files need verification on the hardware.

## Route builder

Open **Route builder** in the sidebar, or visit `/routes` while signed in as an administrator. The page lazy-loads MapLibre GL JS 6 and the MapLibre Directions 0.10 plugin, including MapLibre's Vite worker and CSS.

- Click the map to add ordered stops; drag a point to move it, drag the route to insert a stop, or click a point to remove it.
- Add or edit latitude/longitude using the labeled coordinate forms. The stop list also provides keyboard-accessible move-up, move-down, remove, and show-on-map actions.
- Use **Fit route**, **Reverse**, **Undo**, or **Clear** to adjust the plan. **Undo** restores the stops removed by the last clear or removal. Distance and estimated driving time come from the routing response. Editing during a calculation replaces it. A failed calculation clears the previous summary, hides the previous route, names the cause (stop placement, timeout, connection, or a busy or unavailable service), and offers a retry action.
- Stops must be within 1 km of a routable road; the request limits snapping so regional providers cannot silently substitute a distant location.
- **Save route** stores a name and 2–100 ordered stops through `/routes`. Names are trimmed, required, and at most 200 characters; duplicate names are allowed. Saved routes are shared with all active administrators. Saving works without a successful map load or routing calculation.
- **Saved routes** opens a paginated library with Open and Delete actions. Opening fetches the latest saved version and recalculates the road path. Deletes are permanent and require confirmation; deleting the open route retains its contents as an unsaved route. Cars retain their separate fixed route labels.
- An editor keeps its own snapshot. Saving submits its version; a concurrent edit returns a conflict without discarding entered values. **Reload route** explicitly replaces them after confirmation. If the route was deleted, **Save as new** preserves the entered plan. New route and opening another route also confirm before discarding unsaved changes. Background list refreshes never replace the editor.
- Name, stops and the saved comparison snapshot remain in `sessionStorage` under `camioane.route-draft.v1`, tagged with the signed-in user's ID. They survive navigation, refresh, and signing in again in the same tab, and are discarded when the tab closes. Existing waypoint-only drafts restore as unnamed new routes. Drafts are not autosaved to the server.
- **Export GeoJSON** downloads the current calculated road geometry and ordered stop points, with distance in metres and duration in seconds. Geometry and estimates are not stored by the API. Save/delete outcomes use the shared notifications; validation, conflicts and routing failures remain inline. Pending persistence actions disable editing and map gestures.

The map opens over Romania and defaults to [OpenFreeMap Positron](https://openfreemap.org/quick_start/). Routing uses the [Directions plugin](https://github.com/maplibre/maplibre-gl-directions) with the public OSRM demo endpoint and the `driving` profile. These routes do **not** account for truck dimensions, weight, hazardous goods, traffic, breaks, or truck-specific access restrictions.

Optional public configuration (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_MAP_STYLE_URL` | `https://tiles.openfreemap.org/styles/positron` | MapLibre-compatible style JSON URL |
| `VITE_ROUTING_API_URL` | `https://router.project-osrm.org/route/v1` | OSRM-compatible routing base URL, without `/driving` or coordinates |

For production, configure a routing service with suitable capacity and availability rather than relying on the public demo. The browser directly requests map tiles/styles and sends stop coordinates to the configured routing service; that service must allow the frontend's origin through CORS. Never put private credentials in `VITE_*` variables. Map attribution stays visible. Map loading and routing both require internet access; routing times out after 15 seconds and map load failures offer retry. WebGL must be available in the browser.

## Verification

Use Node.js 24+ and install the locked dependencies with `npm ci`. Run these
commands from `admin/`:

```sh
npm test
npm run test:watch
npm run test:coverage
npm run lint
VITE_API_BASE_URL=https://api.example.test npm run build
```

`npm test` runs Vitest once; `test:watch` reruns affected tests interactively.
`test:coverage` writes a terminal summary and an HTML report at
`coverage/index.html`. Coverage is informational: there is no minimum threshold.
Every application TypeScript/TSX module is included, even when unexecuted, except
declarations and the `src/main.tsx` bootstrap. Generated reports are ignored by
Git. The production build also type-checks `tests/` without relaxing the existing
compiler settings.

The separate `vitest.config.ts` uses jsdom and React Testing Library. It does not
load `.env` files and supplies synthetic API, map and routing URLs. Tests require
no backend, database, credentials or external services. Fetch and XHR are blocked
unless explicitly controlled by the test; unexpected requests fail even if the
application catches the rejection. Calendar cases use Europe/Bucharest and fixed
dates around midnight, leap days and both daylight-saving transitions.

The simulator parity test reads the phone profile at runtime. Run the tests with
`mobile/` checked out beside `admin/`. The standalone admin production build
still type-checks the tests using only the admin Docker context.

The suite covers:

| Area | Checks |
| --- | --- |
| Shared logic and transport | Validation, Romanian formatting, currency units, resource decoding, exact request contracts, translated errors, authentication, cancellation, timeout and XHR progress/retry |
| Sessions and access | Restoration, expiry, unavailable storage, cross-tab changes, cache clearing, all four roles, denial/retry and stale asynchronous responses |
| Management workflows | Users and avatars, cars and campaigns, credits, files, pending controls, retained failed edits, explicit conflict reload, pagination and cache refresh |
| Editing and persistence | Video segments/history/time mapping and mocked export, saved-route drafts and user isolation, coordinates, conflicts, GeoJSON, and saving with map services unavailable |
| Truck-screen simulator | Panel geometry and phone parity, canvas drawing, saved calibration and guide, clip selection, playback and framing, accessible help and administrator routes |
| Shared interface | Notifications and paused timers, navigation, the real app's dashboard/profile/logout path, dashboard calculations and local review actions |

Playback tests check that a completed download joins the loop while the current
clip keeps its position and its playing or paused state.

Tests live in `tests/*.test.ts` and `tests/*.test.tsx`. Reuse the typed factories
and controllable responses in `tests/helpers/`, and use `renderPage` for an
in-memory router with the existing auth contexts and query provider. Most page
tests mock typed API methods; API-client tests control fetch/XHR directly. Prefer
accessible queries and `user-event`, then assert what the user sees and what is
submitted. Shared setup resets storage, session, notifications, query caches,
clocks and browser mocks after each test. Register cleanup for subscriptions
started outside a component. Session module-initialization tests remain in a
separate file so resetting modules cannot split the React/store module graph.

Map rendering/routing, media playback and video encoding are mocked at their
boundaries. Tests verify the surrounding workflows, not WebGL, actual MP4 output,
external service behavior or the timeline library's drag rendering. jsdom's
dialog shim supports application interactions but does not prove browser focus
trapping, layout or native Escape handling. These remain manual browser checks;
there is no browser-automation framework or visual-snapshot suite. If a test
reveals a production defect, report it separately rather than changing the
expected behavior to make the suite pass.

Use disposable development accounts to verify login/logout, refresh and reopening, cross-tab sign-out, expiry, non-admin denial, create/edit/delete and persistence, role changes, self-edit sign-out, duplicate/invalid emails, password boundaries, and API outage/retry. Check keyboard focus, pending controls, cancellation, and desktop/tablet/phone layouts. Do not inspect browser or application logs unless explicitly requested.

Use controlled browser API responses to check all four roles, Admin lifecycle denial and reactivation, denial during edits or route building, access-query failures, focus/reconnect rechecks, and late responses after denial or session replacement. Do not change shared role configuration in the working database for frontend verification.


## Requests submitted from the website

Campaigns now includes a separate read-only "Cereri primite de pe website"
section backed by the active-admin `/campaign-submissions/admin` endpoint.
It lists submitted Start/Plus requests, actual credit/payment status, selected
configuration and billing snapshot. The saved original MP4 can be fetched and
downloaded through the existing authenticated file API. Pagination is 20 rows.
Existing calendar Campaign records/editors are unchanged. This section does not
approve requests, issue invoices, charge payments or allocate fleet capacity.
The backend billing and campaign-submission migrations are required.


Received campaign requests use responsive preview/information cards and an
expandable payment/billing summary. Visible previews fetch the full original
MP4 with authentication; there is no thumbnail or streamed Range endpoint yet.
They do not autoplay and release their blob URLs when no longer visible.
The displayed statuses are read-only; neither website submissions nor calendar
drafts currently implement an approval/rejection/payment-status editing workflow.


General file uploads now allow up to 2 decimal GB (2,000,000,000 bytes), aligned
with the backend default. `uploadSizeError` provides the Files page and upload API
helper's early size check; local playback-only type validation remains unchanged.
Avatar uploads keep their separate backend limit. Update/remove any older
`UPLOAD_MAX_FILE_SIZE_BYTES` override on the deployed API before using the higher
limit. Railway's five-minute request-body window still applies.


## Received website campaign actions

At /campaign, website request cards show vertically stacked Approve, Reject
and Delete actions beneath the status. These call the versioned administrator
PATCH /campaign-submissions/:id/status endpoint. Delete asks for confirmation
and marks the record DELETED while retaining files and history. Approval and
rejection can change that status again. Payment/credit are not altered.
A 409 keeps the action blocked until an explicit Reload data refresh succeeds.
The media caption includes FFprobe duration, original size and READY preview
size, using existing decimal byte formatting; missing/pending/failed metadata
is labeled without fabricated sizes. Apply both backend review migrations
before deploying the updated clients.
