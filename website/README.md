# Camioane App website

## Embedded truck preview

The campaign wizard embeds `/truck-preview/index.html` in a same-origin iframe.
Caddy allows framing only for this document and `/truck-preview/`, using
`Content-Security-Policy: frame-ancestors 'self'`. Other paths retain
`frame-ancestors 'none'`. Applying the latter to the preview document blocks
the animation in production even when it works under Vite locally.
This configuration takes effect after rebuilding and deploying the website image.

The public presentation site for advertisers: one Romanian landing page that explains what a campaign books (routes, slots, cars, dates), how a campaign runs, pricing in credits per car-hour with a worked example, the all-or-nothing confirmation, and how creatives reach the screens. Its call to action is a `mailto:` link.

It is a React, TypeScript and Vite app served as static files, with plain CSS and IBM Plex Sans self-hosted through `@fontsource`. TanStack Router handles `/`, `/login`, `/account`, and `/demo-map-hero`; TanStack Query handles login and verified account data; Zustand holds the session. The public landing page makes no API requests and works without a running backend.

`/demo-map-hero` is an intentionally empty, separate page named “Demo Map Hero”.
It renders no header, footer, map or other content. Open it from the landing
page's desktop navigation or the shared footer link.

## Sign-in and account

“Contul meu” opens the account page, redirecting signed-out visitors to login.
Use an existing administrator-created account. All active roles (`USER`, `ADMIN`,
`OPERATOR`, `DRIVER`) can view their own name, email, phone and role and sign out.
There is no registration, password reset, profile editing, avatar management,
credits, files or campaign booking in the website.

Login calls `POST /users/login`; account verification calls `GET /users/me` with
the bearer token. The client validates both responses. No details are displayed
until the server verifies the session. Verification runs again on account entry,
focus and reconnection. Network failures offer retry; expired or revoked sessions
return to login. Login requests are never retried automatically.

Only the token and expiration persist in `localStorage` under
`camioane.website.session.v1`, separate from admin. User details stay in Query's
memory cache; passwords stay transient. Sign-in, logout and cross-tab changes
abort pending requests, discard cached account data, and prevent old responses
from restoring an earlier session. When storage is unavailable, the session works
in memory and a notice explains that reloading may require another sign-in.

The pages use Romanian feedback and the existing visual system. Missing account
fields display “Necompletat”. Contact links and the landing page remain available
if authentication is unavailable.

## Development

Use Node.js 24+ and npm. From `website/`:

```sh
npm ci
npm run dev
```

Open `http://localhost:5174`. Development and preview use port 5174 with strict port selection, so the site runs beside the admin app on 5173.

## Configuration

| Variable | Required | Use |
| --- | --- | --- |
| `VITE_CONTACT_EMAIL` | For builds | The address behind "Planifică o campanie" and "Scrie-ne", and shown as text in the contact section. `vite build` fails when it's missing or not an address. Development falls back to `hello@example.com`. |
| `VITE_API_BASE_URL` | For sign-in and account | The backend's base URL, or a configured same-origin proxy path, for `src/lib/api.ts`. Development falls back to `http://localhost:3000`. Production has no fallback: the build and landing page work without it, but account routes display an authentication-unavailable message. |

Copy `.env.example` to `.env.local` to set them, and restart Vite after changes. The values ship to the browser, like every `VITE_*` variable.

The backend allows the website's origin through its `WEBSITE_ORIGIN` setting, which defaults to `http://localhost:5174`. A deployed site needs `WEBSITE_ORIGIN` set to its real origin, or the browser blocks its API calls.

## Build and checks

```sh
npm run build
npm run lint
npm test
npm run test:coverage
npm run preview
```

`npm run build` runs `tsc -b` (including the tests and their configuration), then `vite build` into `dist/`. The output is static files with a single `index.html`; see [Deploying to Railway](#deploying-to-railway) for production hosting over HTTPS.

## Deploying to Railway

Deploy the website as a third service from the same repository, alongside the
[API service](../backend/README.md#deploying-to-railway) and
[admin service](../admin/README.md#deploying-to-railway). Configure it in Railway's
dashboard using the automatically detected `Dockerfile`; no `railway.toml` is
needed. [Config as Code is deprecated](https://docs.railway.com/config-as-code)
and unavailable to new services.

Add a GitHub service from `Andrei1694/Camioane_Adv` and configure:

| Setting | Value | Reason |
| --- | --- | --- |
| Root Directory | `website` | Railway automatically builds the website `Dockerfile` in this directory |
| Watch Paths | `/website/**` | Only website changes trigger a website deployment |
| Healthcheck Path | `/` | Wait for HTTP 200 on the service's `PORT` before accepting the deployment |
| Restart Policy | On Failure | Restart Caddy if its process exits with an error |
| Pre-deploy Command | None | The website has no migrations or runtime setup |
| Volume | None | All served files are built into the image; the service is stateless |

Leave Build and Start Command overrides unset; the Dockerfile supplies both.
Multiple replicas are supported. The image defaults to `PORT=8080`; use **8080**
for the public domain's target port, or match `PORT` if you override it.

Set these service variables in the dashboard before building:

| Variable | Value and reason |
| --- | --- |
| `VITE_CONTACT_EMAIL` | Required: the address visitors should contact, for example `contact@example.com`. The existing Vite configuration rejects missing or invalid addresses |
| `VITE_API_BASE_URL` (required for sign-in) | `https://${{<api service>.RAILWAY_PUBLIC_DOMAIN}}`, replacing `<api service>` with the API service name (for example, `backend`). It may remain unset for a landing-only deployment. When set, the Dockerfile requires it to start with `https://`; there is no same-origin proxy |

All `VITE_*` values are public and baked into the JavaScript at build time; never
put secrets in them. Applying variable changes in Railway triggers a new build
and deployment; restarting an existing image cannot change its contact address
or API URL.
[Railway requires build variables to be declared as `ARG`s](https://docs.railway.com/builds/dockerfiles#using-variables-at-build-time),
so keep new `VITE_*` variables declared in the Dockerfile's build stage.
Local `.env` files are excluded from the image.

Deploy in this order:

1. Add the website service, apply the settings and variables above, and deploy it.
   If setting `VITE_API_BASE_URL`, first generate the API service's public domain
   as described in the [API guide](../backend/README.md#deploying-to-railway).
2. Generate the website service's Railway domain with target port **8080**.
   Railway's edge provides HTTPS; Caddy serves HTTP inside the container.
3. Set the API service's `WEBSITE_ORIGIN` to
   `https://${{<website service>.RAILWAY_PUBLIC_DOMAIN}}`, replacing
   `<website service>` with the website service name (for example, `website`).
   Apply the change to redeploy the API so CORS allows the website origin. For a
   custom website domain, use that exact HTTPS origin instead, without a trailing
   slash.
4. Open the website HTTPS URL and confirm the contact links use the configured
   email address.

The multi-stage image builds with Node.js 24 and all locked dependencies,
including the development dependencies needed to type-check `tests/` through
`tsconfig.test.json`. Its runtime uses Caddy as a non-root user to serve only
`dist/`, with gzip and Zstandard compression. `/login`, `/account`, `/demo-map-hero`, and their
trailing-slash variants explicitly serve `index.html` so direct loads and refreshes
work. `/index.html` redirects in the browser to `/`, preserving its hash. There
is no catch-all SPA fallback: unknown paths such as `/pricing` and missing assets
return a plain 404. Landing navigation keeps section anchors such as `/#pricing`.
HTML and other non-hashed files use `Cache-Control: no-cache`;
existing hashed `/assets/*` files are immutable for one year.

For a local container check, run from `website/`:

```sh
docker build --build-arg VITE_CONTACT_EMAIL=contact@example.com -t camioane-website .
docker run --rm -p 8080:8080 camioane-website
```

Open `http://localhost:8080` and confirm the call to action uses
`mailto:contact@example.com`. This check needs no API. Stop the container with
Ctrl+C when finished.

## Tests

The Vitest suite in `tests/` uses jsdom and React Testing Library. `npm test` runs once; `npm run test:watch` reruns affected tests while editing. Tests cover pricing and Romanian formatting, contact and build configuration, API responses and failures, page structure, and clipboard interactions.

Tests use reserved example addresses, mocked fetch responses, and a simulated clipboard. They require no running backend, mail app, clipboard permission, or local environment configuration. Timeout tests use controlled abort signals instead of real waits. Shared setup restores the DOM, mocks, timers, environment overrides, and clipboard state after each test.

`npm run test:coverage` prints coverage and creates an HTML report at `coverage/index.html`. Coverage includes application TypeScript/TSX, including untested modules, but excludes type declarations and `src/main.tsx`. It is informational: no percentage threshold is enforced. Reports are ignored by Git.

These are logic and component tests, not browser layout tests. Check the page in a browser at 1440, 768, and 390px when changing code, dependencies, or build configuration.

The existing suite covers the landing page and public health client; it does not
provide automated coverage for the new authentication flow. Check login errors,
successful login with an existing account, account loading/retry, reload,
expiration, logout, cross-tab changes and Back navigation in a browser. Also
verify direct account-route loads and missing-asset 404s with the production
Caddy configuration. Do not add or modify tests unless explicitly requested.

## Content

For technical background when writing about advertisers’ images and videos, see [Preparing the artwork](../hardware_docs/Truck-LED-Screens-and-Signal.md#preparing-the-artwork).

- Visitor-facing copy, accessibility text, metadata and the email subject are Romanian. Number formatting uses `ro-RO` (for example, `0,5` hours), with explicit Romanian noun forms. The brand and section anchors stay unchanged; there is no language switcher.
- The copy follows `../BUSINESS_PLAN.md`, confirmed rules only. Things the plan lists as still unknown (cities, fleet size, real rates, credit price, cancellation terms) don't appear.
- The pricing example is the plan's §7.2 example. `src/lib/pricing.ts` holds its rows and computes every figure the page shows, in the hero and in the pricing table.
- The visual system is the admin app's, adapted for a page people read; see `DESIGN.md` in this folder.

## Campaign account step

The Start/Plus wizard now uses real `/users/login` and `/users/register` calls.
Only a fresh successful `/users/me` response permits entry to the material step;
a saved token alone is not trusted. Newly registered USER accounts are visible
in the admin user list and skip email confirmation for now. Login in the separate
admin package does not create a website session; sign in on the website too.
Google, Apple and password recovery remain unconnected.

The wizard route is no longer remounted on session revision changes, preserving
its calculator while signing in. The account gate reacts to the revision instead,
clears authenticated content on sign-out and checks the new session. Non-wizard
routes retain their existing revision remount behavior. API failures offer retry;
no network error grants account access. No email-verified status is asserted.

## Saved billing details

The campaign billing step loads the authenticated account's full billing-address
collection and offers saved entries or a new individual/company entry. Choosing
a saved profile edits it by UUID/version. New entries create separate records;
Keep the original and save as a new address removes the editor's record identity
and creates a copy. Existing addresses are not replaced by a new one. The account
page lists all profiles. No billing data is kept in browser localStorage.

Save waits for a successful authenticated response before payment. Errors retain
entered fields. On 409, explicitly reloading the saved address replaces entered
values with the newest server version. Company lookup, payment and campaign
submission remain separate future integrations. Documents email changes do not
change account login email. The add_billing_profiles migration is required.


## Persisted campaign flow (current behavior)

This section supersedes earlier prototype descriptions of upload, checkout and
confirmation. Account login/registration, saved billing addresses and campaign
requests now use the authenticated backend. The browser sends the MP4 through
`POST /files`, displays real HTTP progress, waits for server video validation,
and keeps the returned file ID. Replacing a video uploads another file; previous
uploads remain in the account's file storage. Reloading before final confirmation
still discards the in-memory wizard draft; completed requests are preserved.

Confirmation obtains server totals, then checkout sends the configuration,
video ID and selected billing UUID/version. The status screen opens only after
successful database persistence. `/account#campaigns` lists submitted requests
and can fetch/play/download their saved original videos with authorization.
Both Start and Plus use the same flow. Administrative review requests appear in
the admin Campaigns page separately from its existing calendar drafts.

Promotional credit is a real 50 RON allowance per account, applied once by the
backend. Fully covered requests enter review with payment covered by credit.
Requests with a remaining balance are saved awaiting payment: Stripe is not
connected and the UI does not claim that a charge succeeded. Credit is allocated
to the saved request, including requests awaiting payment. No automatic refund
or cancellation flow exists yet. The earlier prototype's per-card claim is not
an implemented eligibility rule. Email verification, OAuth and password recovery
remain unconnected; new accounts currently bypass email confirmation as requested.

The truck animation is a visual preview; no server-generated adapted video or
real capacity booking is claimed. Start capacity remains the agreed demonstration
estimate. Backend recalculation rejects insufficient budgets, past starts and
invalid time windows. All campaign amounts are RON bani, separate from legacy
EUR credits. The backend billing and submission migrations must be deployed;
video persistence on LIVE requires the API's persistent storage volume. No LIVE
migration/deployment was performed during local implementation.


## Campaign navigation

Both Start and Plus now have a seven-stage progress track with the stage names
inside it. Completed segments turn black with white text. Back and stage buttons
retain calculator inputs, uploaded video, campaign name and billing fields while
the wizard remains open. Forward access depends on valid completed prerequisites;
changing configuration requires reconfirming the affected summaries. The account
step is skipped on first successful session verification, but remains available
as a signed-in account summary when revisiting it.

Once submitted, earlier stages show the saved campaign as read-only; moving
forward cannot create another campaign or use the credit twice. An unresolved
network response from final submission must be retried before editing is unlocked.
Refresh/closing the page still loses an unsubmitted in-memory draft; already
uploaded videos, saved billing addresses and submitted campaigns remain on the
server. No migrations or dependency changes are needed for this UI update.


## iPhone truck-preview playback

The embedded preview now uses a same-origin readiness/status handshake keyed by
uploaded file ID. Repeated onLoad/ready/language messages do not reload the same
creative. The adapter waits for the renderer to acknowledge its file selection
rather than clicking its preview action after a fixed delay. A unique internal
preview filename also distinguishes different uploads with the same original
filename. The original name shown to the user and the server file are unchanged.

The adapter normalizes the verified MP4's MIME metadata for file pickers that
supply an empty/generic type; this does not transcode or change video bytes.
Playback stays muted and inline. The source video remains inside the viewport
behind the opaque scene, so there is still only one visible truck preview and no
second video player. Automatic playback uses a silent server-generated H.264 proxy. If blocked, an
inline Start preview card appears over the truck; existing playback controls
remain available. Decoder errors,
blocked playback, initialization failures and reload are surfaced in RO/EN.
Confirm preview requires a decoded playing/paused preview status for that file.

The generated Three/React bundle and dependency versions are unchanged. The
server-preview update below adds a backend worker and database migration.
An MP4 container alone does not ensure the device supports its codec. Unsupported
files show a specific compatibility message instead of silently showing the
placeholder truck. References: [WebKit media policies](https://webkit.org/blog/6784/new-video-policies-for-ios/).

Local browser verification used an H.264 example (including an empty-MIME transfer),
duplicate messages, pause/resume, an unsupported MPEG-4 Part 2 sample, and a
simulated autoplay rejection followed by a real click. No production service or
database was used. Actual iPhone 15 Pro Max / Chrome and Safari playback still
requires device verification after this branch is published; desktop checks do
not prove the hardware-specific result.


## Upload size

Campaign MP4s may be up to **2 GB = 2,000,000,000 bytes**. The material picker and
API helper use the same `maxVideoUploadBytes` value. The backend must use its new
2 GB default or `UPLOAD_MAX_FILE_SIZE_BYTES=2000000000`; an old environment override
continues to enforce the lower limit until changed. No database migration or
package update is needed. This is still one streamed multipart upload; Railway's
five-minute request-body window remains applicable. The size increase alone does
not implement resumable uploads or guarantee a 2 GB transfer on slow networks.


## Server-generated mobile preview

After authenticated upload, the material step requests POST /files/:id/preview,
polls GET /files/:id/preview and fetches the private optimized MP4. Only that
small copy enters the truck renderer; calculator/submission keep the original
file ID and ffprobe duration. Original names remain visible. Progress combines
upload (first half, actual bytes) and encoding (second half, actual FFmpeg time).
Cancel stops browser requests, while an already queued job may finish and cache
on the server. Replacing the material uploads a new original. Failed encoding
shows an error and does not permit confirmation. Inputs are MP4 or MOV, not
unrestricted arbitrary-format upload. Corrupt/encrypted/unsupported streams
can fail conversion. The preview is silent, maximum 960×540, 24fps, H.264 8-bit;
it is a review copy, not a final three-screen delivery export.

Muted inline autoplay is attempted. If refused, the inline Start preview card
provides a real user gesture inside the iframe; existing playback controls
remain available. See [WebKit media policies](https://webkit.org/blog/6784/new-video-policies-for-ios/).
Physical iPhone/Android verification remains necessary; desktop responsive
checks cannot prove mobile performance or autoplay policy.


## Blocked autoplay fallback

The latest preview adapter restores an inline Start preview card over the
truck when autoplay is blocked. This supersedes the earlier no-overlay design.
The iframe handles the user click synchronously, with muted inline video;
postMessage is used for status reporting, not delayed manual playback. The
card disappears after decoded playback, and remains available to retry if
no frames arrive. Existing camera and playback controls remain unchanged.
The fallback is triggered by actual playback state instead of iPhone UA
detection, so browsers where autoplay succeeds show no extra card. This
still needs verification on the physical iPhone after publication; desktop
checks with simulated autoplay refusal do not prove device behavior.

Local browser checks covered simulated autoplay refusal followed by a real
iframe click, RO/EN changes, replacement/duplicate messages, normal autoplay,
unsupported decoding and a play() resolution without frames followed by retry.
The card stayed until decoded playback; layouts at 320, 390, 768 and 1440px
fit their viewport. No production service or database was accessed.


Campaign status decoders and account/status views accept APPROVED, REJECTED
and DELETED in addition to UNDER_REVIEW and AWAITING_PAYMENT, with localized
labels. Administrator review does not change payment or credit amounts.

## iPhone video selection

The campaign picker accepts MP4 and MOV/QuickTime, including HEVC inputs that
the server can decode. It keeps the native selection intact while uploading;
the input is cleared before opening the picker or when explicitly replacing
the material. This also permits selecting the same file again after a failure.
Before transfer, it checks size and reads only the first/last 64 KiB, with a
15-second reading deadline. It does not decode the original in the browser or
copy the entire original into JavaScript memory. Separate RO/EN messages cover
empty, oversized, unsupported and inaccessible files. For an inaccessible
Photos/iCloud selection, save/download the original in Files before retrying.
The 2 GB limit, server content checks, original file ID, billing duration and
H.264 optimized preview remain in effect. Physical iPhone verification is still
needed; desktop checks cannot reproduce the iOS Photos picker/export behavior.


## Advertiser account wireframe

`/account` has five sections: Home, Campaigns, Billing, Support and Account.
Query parameters `section`, `view` and `campaign` preserve navigation in browser
history; no new server rewrite is needed. The legacy `/account#campaigns` link
still opens campaigns. Romanian is the default and English uses the same language
switch. Authentication/session revalidation and cache clearing are preserved.

Home shows the user's first name when present, the real RON promotional balance
and the latest three campaigns. Campaigns load every existing owner-list page,
sort newest first, and filter by creation date (Europe/Bucharest), status and
name. Filters include future states with zero counts; approved/rejected/deleted
remain distinct from scheduled/changes-required/cancelled. The detail view uses
the authenticated single-campaign endpoint and shows the saved creative metadata,
original pricing, targeting, billing snapshot and optimized private preview.
No delivered-playback counters are invented.

Billing reads `/campaign-submissions/promotion`, not legacy EUR credits. Initial
eligibility, total used and campaign-level debits are labelled as a summary plus
breakdown, not additional transactions. Refunds/invoices have no API yet. Multiple
individual/company profiles can be added, edited and deleted with version checks
and an explicit confirmation; campaign snapshots are preserved. Account settings
save only name/phone via PUT /users/me; email is read-only. Notification preferences,
Stripe saved cards and support/chat are clearly marked unavailable. Support text
is kept only in the mounted account workspace while navigating tabs and is never
reported as sent or saved to the server.

Desktop navigation stays in a sticky pill-shaped rail below the shared header,
with Create campaign underneath. Below 768px it becomes a fixed five-item bottom
bar. The document reserves bottom space plus `env(safe-area-inset-bottom)`; the
mobile Create button stays in document flow. Panels use `svh`, inputs use at least
16px text/48px height, grids use shrinkable columns and hover rules apply only to
fine pointers. Browser chrome belongs to iOS and cannot be hidden by this page;
real-device keyboard and expanding browser-toolbar behavior still needs checking.

Local checks covered desktop/mobile navigation, zero-result filters and counts,
more than one campaign page, search/details, RO/EN, billing forms and support draft
retention, with layouts at 320/390/1440px. Isolated API checks exercised promotion
reads, self-profile whitelisting, foreign-owner denial, stale billing versions and
campaign snapshot retention after billing deletion. Temporary database fixtures
were removed. No production service or database was accessed.
