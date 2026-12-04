# Camioane Backend

## Multiple saved billing addresses

BillingProfile is a common table for both INDIVIDUAL and COMPANY records. A user
can own multiple profiles of either type. Each has an immutable UUID and version.
Company fields: name, CUI, address, email. Individual fields: name, phone, address,
email. Phone formatting is normalized; CUI uses the existing Romanian syntax.
These are reusable account preferences, not immutable order/invoice snapshots.

- GET /users/:id/billing-profiles returns { profiles: [...] }, oldest first.
- POST /users/:id/billing-profiles accepts type (individual/company), name,
  address, email and cui (company) or phone (individual); returns 201 { profile }.
- PUT /users/:id/billing-profiles/:profileId accepts the same full fields plus
  version. A stale version returns 409 and never silently overwrites newer data.

All endpoints require authentication and self-or-active-administrator access,
rechecked in serializable transactions. Profiles belonging to another owner are
never returned or updated. Clients cannot choose the owner through body fields.
The migration creates the common table and copies existing UserBilling company
rows without removing them. The old GET/PUT/DELETE /users/:id/billing endpoint
remains compatible with the admin company editor: its designated company profile
is mirrored atomically in both directions. Other profiles are never overwritten
or removed by that single-company editor. The first new company profile becomes
the designated one if none exists. The old UserBilling table is retained for
compatibility; the new table holds the full reusable address collection.

## Campaign account registration

`POST /users/register` accepts exactly `{ email, password }` and returns HTTP 201
with the same bearer authentication response as login. It creates an ACTIVE USER
in the existing users table, visible through the administrator user list.
Clients cannot supply roles, status or other account-management fields. Passwords
use the existing Argon2id settings and validation. Duplicate email returns 409;
registration and login share the existing IP rate limiter. The USER role must
exist and be currently valid. No schema migration is required.

Email verification is not implemented or asserted by this endpoint. As explicitly
requested for the current campaign flow, new accounts can proceed immediately.
Administrator creation continues to use the administrator-only flows/bootstrap.

Express 5, TypeScript, Prisma 7, PostgreSQL, and Node.js 24+. Node runs TypeScript directly; there is no backend build step.

## Local setup

From `backend/`, install with `npm ci`. On a new checkout, copy `.env.example` to `.env` without overwriting existing settings. Set a random `JWT_SECRET` of at least 32 bytes:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep the generated secret in the local environment only.

npm installs [sharp](https://sharp.pixelplumbing.com/), which re-encodes profile pictures, with a prebuilt libvips for Linux, macOS, and Windows; it needs no other system packages.

Install FFmpeg so that `ffprobe` is available. The API checks MP4 uploads with it and refuses to start without it. On Windows, run `winget install Gyan.FFmpeg` and open a new terminal so `PATH` updates; on macOS, `brew install ffmpeg`; on Debian or Ubuntu, `sudo apt-get install ffmpeg`. If `ffprobe` isn't on `PATH`, set `FFPROBE_PATH` to the binary.

Start Docker Desktop with Linux containers, then:

```sh
docker compose up --build -d --wait
npx prisma migrate deploy
npm run prisma:generate
npm run db:check
npm run admin:bootstrap
npm run dev
```

The bootstrap command requires an interactive terminal. It asks for an email and, for a new account, an optional display name, a hidden password and confirmation. For an existing ordinary account, it explicitly asks before granting administrator access and preserves the password. An existing administrator is left unchanged. Promotion invalidates existing sessions. The shared `ADMIN` role must exist and be currently valid, including for an existing administrator; bootstrap reports an unavailable role without creating or reactivating it. Disabled accounts must first be re-enabled by an active administrator; bootstrap never silently reactivates them. There are no default accounts or passwords.

The API listens on port 3000 by default. Compose runs PostgreSQL only. `npm run dev` runs the API watcher and type checker together; type errors do not prevent the server from starting. `npm start` runs without watchers.

## Configuration

| Variable | Purpose |
| --- | --- |
| `PORT` | API port, default `3000` |
| `DATABASE_URL` | Required PostgreSQL connection URL |
| `JWT_SECRET` | Required random signing secret, at least 32 bytes |
| `FRONTEND_ORIGIN` | Admin app's HTTP(S) origin for CORS, default `http://localhost:5173`; no path or trailing slash |
| `WEBSITE_ORIGIN` | Public website's HTTP(S) origin for CORS, default `http://localhost:5174`; no path or trailing slash |
| `CLIENT_IP_HEADER` | Optional client-IP header for the login limiter, unset by default; trimmed and lowercased, with only letters, digits and hyphens allowed. Set only behind a proxy that overwrites it, such as Railway's `x-real-ip` |
| `FILE_STORAGE_DRIVER` | Provider for new uploads, default `filesystem`; unknown providers fail startup |
| `FILE_STORAGE_ROOT` | Private filesystem directory, default `./uploads`; relative to `backend/`, independent of the working directory |
| `UPLOAD_MAX_FILE_SIZE_BYTES` | Maximum file bytes, default `2000000000` (2 GB, decimal); integer from 1 through 2147483647 |
| `FFPROBE_PATH` | `ffprobe` command name or path, default `ffprobe` from `PATH`; startup fails if it can't run or isn't ffprobe |
| `CREDIT_CURRENCY` | Three-letter uppercase currency code for credit purchases, default `EUR` |
| `CREDIT_UNIT_PRICE_MINOR` | Price of one credit in the currency's minor unit (cents), default `100`; integer from 1 through 21474 |

Existing environment variables take precedence over `.env`. CORS allows GET, POST, PUT, PATCH, DELETE, JSON, and Authorization headers from the two configured origins, and from no others. Authentication uses bearer tokens, not cookies. Keep private database credentials and signing keys out of frontend `VITE_*` configuration.

Production must set its actual frontend and website origins, configure HTTPS, and supply the actual API URL when building the frontend and the website. When serving the frontend separately, configure its host to serve `index.html` for application routes such as `/users`. Deploy committed migrations with `npx prisma migrate deploy` and generate Prisma Client during installation/build. Do not run `migrate dev` in production.

## Deploying to Railway

This deploys only the API. Deploy the [admin app as a second Railway service](../admin/README.md#deploying-to-railway);
deploy the [website as a third Railway service](../website/README.md#deploying-to-railway).
Configure the service in Railway's dashboard. [Config as Code is deprecated](https://docs.railway.com/config-as-code)
and unavailable to new services; its successor is TypeScript infrastructure as
code applied through the CLI. This setup uses dashboard settings and the
automatically detected `Dockerfile`, with no `railway.toml`.

Add a **Postgres** service to the same Railway project so the API can reach it
over the private network. Add a GitHub service from `Andrei1694/Camioane_Adv`
and configure:

| Setting | Value | Reason |
| --- | --- | --- |
| Root Directory | `backend` | Railway automatically builds the API `Dockerfile` in this directory |
| Watch Paths | `/backend/**` | Only backend changes trigger an API deployment |
| Pre-deploy Command | `npx prisma migrate deploy` | Apply committed migrations before starting the new API |
| Healthcheck Path | `/health` | Wait for HTTP 200 on the service's `PORT` before accepting the deployment |
| Restart Policy | On Failure | Restart the API if its process exits with an error |
| Volume mount path | `/data` | Keep uploads at `/data/uploads` across deployments |

The image installs FFmpeg and OpenSSL, generates Prisma Client during
`npm ci --omit=dev`, and starts `node src/server.ts` directly so Node receives
SIGTERM. `prisma` is a runtime dependency so migrations can run from the same
production image. No `.env` is copied into the image.

The [pre-deploy command](https://docs.railway.com/deployments/pre-deploy-command)
runs in a separate container from that image, with the service's variables and
private networking, but without mounted volumes. A failed migration stops the
deployment. Do not put upload-directory initialization in that command.
Railway's [healthcheck](https://docs.railway.com/deployments/healthchecks) runs
only at deploy time, not as ongoing monitoring.

Set these service variables in the dashboard:

| Variable | Value and reason |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` references the private connection URL of the Postgres service; adjust `Postgres` if the service has another name |
| `JWT_SECRET` | Generate a random secret with the command in [Local setup](#local-setup); it signs API sessions |
| `FRONTEND_ORIGIN` | `https://${{admin.RAILWAY_PUBLIC_DOMAIN}}` references the admin service's HTTPS origin so CORS permits that app; adjust `admin` to its service name, or use the exact HTTPS origin for a custom domain. Set this after generating the admin domain; the localhost default stays until then |
| `WEBSITE_ORIGIN` | `https://${{website.RAILWAY_PUBLIC_DOMAIN}}` references the website service's HTTPS origin so CORS permits that site; adjust `website` to its service name, or use the exact HTTPS origin for a custom domain. Set this after generating the website domain; the localhost default stays until then |
| `CLIENT_IP_HEADER` | `x-real-ip` keeps login limits per client behind Railway's edge, which overwrites this header |
| `RAILWAY_RUN_UID` | `0` allows access to the root-owned volume mount; the image otherwise runs as the non-root `node` user |
| `UPLOAD_MAX_FILE_SIZE_BYTES` (optional) | Default is 2 GB (`2000000000` bytes); remove or update any older 100 MiB override |
| `CREDIT_CURRENCY`, `CREDIT_UNIT_PRICE_MINOR` (optional) | Override the default credit currency and unit price |

The image defaults to `NODE_ENV=production`, `PORT=3000`, and
`FILE_STORAGE_ROOT=/data/uploads`. Railway variables override image defaults;
keep uploads under the `/data` mount. The volume user setting follows Railway's
[volume permissions guidance](https://docs.railway.com/volumes#permissions).

After the service is deployed:

1. Generate a Railway domain in the service's networking settings. HTTPS is
   automatic; no custom TLS configuration is needed.
2. Use `railway ssh` to open an interactive shell in the API service, then run
   `node src/scripts/bootstrap-admin.ts` to create the first administrator.
   This uses the migrated database and the bootstrap command's password and
   promotion safeguards.
3. Turn on volume backups for both Postgres and `/data` so database records and
   their uploaded files can both be recovered.
4. Deploy the [admin service](../admin/README.md#deploying-to-railway) with its own
   Railway build variable `VITE_API_BASE_URL` referencing the API's public domain.
   The [website service](../website/README.md#deploying-to-railway) has its own
   optional `VITE_API_BASE_URL` build variable referencing the same public domain;
   no section calls the API yet. Build the mobile release with
   `EXPO_PUBLIC_API_BASE_URL=https://<railway-domain>` so it targets the deployed API.

Use a single replica: [services with volumes cannot have replicas](https://docs.railway.com/volumes/reference),
and the in-memory login limiter also requires a single API instance. Expect
brief downtime on each redeploy because the volume cannot be mounted by both
deployments at once. Uploading a file, including the new 2 GB maximum, must finish within Railway's
[five-minute request-body window](https://docs.railway.com/networking/public-networking/specs-and-limits).

## API

Public users are `{ id, email, role, avatar, displayName, phone, status, createdAt, lastLoginAt }`, where `id` is an immutable UUID, `role` is `ADMIN`, `OPERATOR`, `DRIVER`, or `USER`, and `avatar` is `null` or `{ url, updatedAt }` (see [Profile pictures](#profile-pictures)). Roles are stored in a shared table, but API requests and responses use these enum names as strings. Only an active account with a currently valid `ADMIN` role grants account-management access; active accounts of all roles can access their profile and manage their own uploaded files and profile picture. Responses never include password hashes, session versions, role IDs, role validity, creator IDs or password-change timestamps. `displayName` is a string (empty when unknown), `phone` is an international number or `null`, `status` is `ACTIVE` or `DISABLED`, `createdAt` is an ISO timestamp and `lastLoginAt` is an ISO timestamp or `null`. This same shape is used for login, profile, admin CRUD and avatar responses. User responses have `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. There are no role-management endpoints.

| Method and route | Access | Result |
| --- | --- | --- |
| `GET /` | Public | `{ "message": "Camioane API" }` |
| `GET /health` | Public | `{ "status": "ok" }`; does not query the database |
| `POST /users/login` | Public | Authentication response below |
| `POST /users/mobile/login` | Email and password | Mobile sign-in with a fixed 30-day deadline |
| `POST /users/mobile/refresh` | Mobile renewal credential | New access token, valid up to one hour |
| `POST /users/mobile/logout` | Mobile renewal credential | Revoke renewal for this device and return `204` |
| `GET /users/me` | Signed in | `{ user }` |
| `GET /users` | Admin | `{ users }`, all accounts ordered by email |
| `POST /users` | Admin | `201 { user }`; does not change the acting admin's session |
| `PATCH /users/:id` | Admin | `{ user }` |
| `DELETE /users/:id` | Admin | `204`, no response body; also deletes the user's profile picture and billing details |
| `PUT /users/:id/avatar` | Self or active admin | Multipart `file` (JPEG, PNG, or WebP); `{ user }` |
| `GET /users/:id/avatar` | Self or active admin | The picture as `image/webp`; `404` when there is none |
| `DELETE /users/:id/avatar` | Self or active admin | `204`, also when there is no picture |
| `GET /users/:id/billing` | Self or active admin | `{ billing }`, with `null` when none have been saved |
| `PUT /users/:id/billing` | Self or active admin | Full billing input; `{ billing }` |
| `DELETE /users/:id/billing` | Self or active admin | `204`, also when no billing details exist |
| `POST /files` | Signed in | Multipart `file`; `201 { file }` |
| `GET /files` | Signed in | `{ files, total }`; own files, or all files for an active admin |
| `GET /files/:id/download` | Owner or active admin | Binary attachment with the detected MIME type |
| `DELETE /files/:id` | Owner or active admin | `204`, no response body |
| `GET /credits/balance` | Signed in | `{ balance, currency, unitPriceMinor }`; own balance, or `?userId=` for an active admin |
| `GET /credits/transactions` | Signed in | `{ transactions, total }`; own ledger, or all / `?userId=` for an active admin |
| `POST /credits/purchases` | Signed in | `{ credits }`; `201 { purchase }` with status `PENDING` |
| `GET /credits/purchases` | Signed in | `{ purchases, total }`; own, or all / `?userId=` for an active admin; optional `?status=` |
| `POST /credits/purchases/:id/cancel` | Owner or active admin | `{ purchase }`; pending → `CANCELED` |
| `POST /credits/purchases/:id/confirm` | Admin | Optional `{ reference }`; `{ purchase, transaction }`; pending → `PAID` and credits the owner |
| `POST /credits/purchases/:id/fail` | Admin | `{ purchase }`; pending → `FAILED` |
| `POST /credits/adjustments` | Admin | `{ userId, amount, note }`; `201 { transaction }` |
| `GET /campaigns` | Admin | `{ campaigns, total }`; shared saved drafts, newest created first |
| `GET /campaigns/:id` | Admin | `{ campaign }` |
| `POST /campaigns` | Admin | `{ name?, days }`; `201 { campaign }` |
| `PATCH /campaigns/:id` | Admin | `{ name?, days, version }`; `{ campaign }` with the next version |
| `GET /cars` | Admin | `{ cars }`; complete shared inventory, ordered by normalized plate then ID |
| `GET /cars/:id` | Admin | `{ car }` |
| `POST /cars` | Admin | Full car input; `201 { car }` |
| `PATCH /cars/:id` | Admin | Full car input plus `version`; `{ car }` with the next version |
| `DELETE /cars/:id` | Admin | `204`, permanent deletion |

Public registration is removed: `POST /users/register` returns the standard JSON 404. Unknown routes also return JSON 404.

Login accepts `{ email, password }` and returns:

```json
{
  "user": { "id": "<uuid>", "email": "admin@example.com", "role": "ADMIN", "avatar": null, "displayName": "Administrator", "phone": null, "status": "ACTIVE", "createdAt": "2026-11-26T00:00:00.000Z", "lastLoginAt": "2026-11-26T08:00:00.000Z" },
  "accessToken": "<signed JWT>",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

Send `Authorization: Bearer <accessToken>` for protected requests. Account creation accepts `{ email, password, role?, displayName?, phone?, status? }`, defaulting to `USER`, an empty display name, no phone and `ACTIVE`. Updates accept one or more of `email`, `password`, `role`, `displayName`, `phone`, and `status`; omit an unchanged password. An explicitly empty password is invalid. Unsupported fields are rejected.

Display names are trimmed, at most 200 characters and cannot contain null characters. Phone numbers are trimmed and use E.164 notation (`+` followed by 2–15 digits, first digit nonzero); send `null` to clear a number. An empty string is invalid. Status is case-sensitive. Creation, disable, login and password-change timestamps and creator IDs are server-managed.

Emails are trimmed, lowercased, unique, and at most 254 characters; the database also enforces lowercase storage and `VARCHAR(254)`. Passwords contain 12–128 Unicode characters; spaces are preserved. Hashes use salted Argon2id with 19 MiB memory, two iterations, and parallelism one.

Errors are `{ "error": "message" }`:

- `400`: invalid bodies, IDs, roles, credentials, or malformed JSON.
- `401`: missing, invalid, expired, or revoked authentication; incorrect login credentials or a disabled account. Disabled login uses the same generic error as incorrect credentials.
- `403`: administrator access required, including when the shared `ADMIN` role is inactive, not yet started, or expired.
- `404`: missing account or route.
- `409`: duplicate email, self-deletion/demotion/disabling, last-active-administrator protection, missing role configuration, or repeated concurrent-write conflicts.
- `413`: body over 16 KiB; `415`: unsupported encoding.
- `429`: login rate limit; `500`: generic unexpected failure.

Request bodies, IDs, queries, and campaign schedules use Zod 4 schemas in
`src/lib/*-validation.ts`. The shared `src/lib/validation.ts` parser converts
schema failures to `AppError(400, message)`. Validate stages and fields in their
existing order so requests with several invalid fields retain the same first
error. Keep explicit messages, per-endpoint unknown-field policies, the existing
email/UUID patterns, and each field's Unicode or UTF-16 length rules; Zod defaults
must not change the API contract. Service business rules and upload inspection
remain separate from request schemas.

Login is limited to 20 requests per IP per 15 minutes, including successful and invalid attempts. The limit is in memory and returns `Retry-After`. Multi-instance hosting requires a shared limiter store. Set `CLIENT_IP_HEADER` only behind a proxy that overwrites it (`x-real-ip` on Railway); valid IP values use the limiter's IPv6-aware key generator, while missing or invalid values fall back to `req.ip`. Express `trust proxy` stays off. With no header configured, the limiter retains its default IP handling.

## Account status and provenance

Set `status: "DISABLED"` through the existing admin PATCH endpoint to block an
account without deleting its identity, files, credits or financial relationships.
The server sets `disabledAt`; reactivation clears it. Disabling or reactivating
increments `sessionVersion`, as do email, role or password changes. Old tokens
remain revoked after reactivation. Name/phone edits do not revoke sessions.
Administrators cannot disable themselves; removing, demoting or disabling the
last active administrator returns 409. All protected requests and transactional
service checks reject disabled actors. Existing hard deletion remains available
and retains its previous financial-reference behavior; disabling is preferred
when the identity must be retained.

Successful login records `lastLoginAt` after rechecking account status and session
version in a serializable transaction. Failed login never changes it. Admin-created
accounts record `createdById`; deleting the creator sets that reference to null.
Assigning or resetting a password sets `passwordChangedAt`. Locally bootstrapped
accounts have no creator reference. `updatedAt` tracks Prisma writes, including
successful logins. These timestamps are not a substitute for an audit-event history.

The `user_account_hardening` migration backfills existing `createdAt` and
`updatedAt` to migration time, `displayName` to `''`, and `status` to `ACTIVE`.
It leaves unknown creator, login and password-change values null. It checks
existing emails and session versions before altering the table and aborts
atomically if emails exceed 254 characters, are not lowercase, or a session
version is negative. Resolve invalid legacy rows explicitly; never truncate,
merge accounts or reset the database to apply it. The migration holds a table
lock while checking and adding the fields. Preserve its CHECK constraints in
later migrations. Deploy the migration and backend before the updated clients,
which validate the expanded user response.

Role validity remains shared on `Role` and is still checked only for administrator
privileges. Company ownership/onboarding (O-19), driver assignments (O-23),
per-user role validity, invitations, consent, MFA, password recovery and refresh
tokens remain deferred; see [User and roles](ENTITIES.md#user-and-roles).

## Uploaded files

Send exactly one nonempty file in the multipart field `file`, with no additional fields. The API accepts JPEG, PNG, WebP, and MP4, identified from a bounded 4100-byte content sample using `file-type`. The client-declared MIME type and filename extension do not determine acceptance. This detects format signatures only; MP4 uploads are then checked with `ffprobe` (see [Video probing](#video-probing)). Neither check enforces limits on codecs, dimensions, duration, or suitability for a controller, because those constraints aren't decided yet. The campaign form uses the dedicated video upload described under campaign submissions.

```sh
curl -H "Authorization: Bearer <accessToken>" -F "file=@advertisement.mp4" http://localhost:3000/files
```

Browser clients should send a `FormData` body and let the browser set the multipart `Content-Type` and boundary. Do not use the JSON request helper for file bodies. `downloadUrl` is relative to the API and also requires the bearer token; fetch it with authorization before creating a browser download.

Public file metadata is `{ id, ownerId, originalName, mimeType, size, createdAt, downloadUrl }`. `size` is the actual byte count; `createdAt` is an ISO timestamp; `originalName` is a sanitized display/attachment filename. Storage paths, keys, and provider names are private. Deleting a user sets `ownerId` to `null` and retains their files for active administrators.

`GET /files?limit=50&offset=0` paginates newest first, with descending IDs breaking timestamp ties. `limit` is 1–100 and `offset` is 0–2147483647; defaults are 50 and 0. Invalid, repeated, or unsupported query parameters return `400`. `total` counts only files visible to the current user. An inactive, future, or expired administrator retains ordinary owner access but cannot access other users' files. Missing and inaccessible file IDs both return `404`; malformed IDs return `400`.

All file routes require a current session and return `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. Downloads are streamed as attachments with `Content-Length`; range playback is not implemented. Upload errors use the existing `{ error: message }` format: `400` for malformed multipart, missing/empty files, wrong fields, or additional parts; `413` for files over the configured limit; `415` for unsupported request/content types; `422` for MP4 files that ffprobe can't read or that lack a usable video stream; and generic `500` for storage or database failures, or when ffprobe can't run. Authentication runs before multipart parsing.

### Video probing

After an MP4 is stored, and before its metadata is saved, the API copies it from the storage provider into a new private directory under the OS temporary directory (`os.tmpdir()`, which follows `TMPDIR` on Unix and `TEMP` on Windows) and runs `ffprobe` on the copy. The copy is needed because many MP4 files keep their index at the end, which ffprobe can't reach through a pipe, and it keeps probing independent of the storage provider. The temporary directory is removed afterward.

The upload is rejected with `422`, and its stored object deleted, when ffprobe can't read the file as MP4, or when the first video stream lacks a codec, positive dimensions, or a positive duration. ffprobe runs without a shell, may read only local files (`-protocol_whitelist file`), uses only the MP4 demuxer, and is killed after 30 seconds. A missing binary or a timeout returns the generic `500`.

Probing reads container metadata only. It doesn't decode frames, enforce limits, store the metadata, or transcode. Each MP4 upload in progress needs temporary disk space equal to its size. The helpers live in `src/lib/ffmpeg.ts`; run any future FFmpeg work through `runMediaTool` there, with argument arrays and the same input restrictions.

### Storage providers

`src/storage/file-storage.ts` defines the Express-independent `FileStorage` contract (`name`, `put`, `open`, `delete`) and `FileStorageRegistry`. `put` consumes a Node readable stream, honors cancellation, reports the actual byte count, and removes partial writes on failure. `open` opens a stream or throws `StorageNotFoundError`; `delete` succeeds when the object is already absent. The Multer adapter in `src/middleware/upload.ts` implements both storage-engine hooks and handles multipart cleanup. Files stream through bounded buffers rather than loading entire videos into memory.

The filesystem provider writes exclusively to generated UUID keys beneath `FILE_STORAGE_ROOT`, creating the directory on first use. Client filenames cannot supply paths or overwrite objects. Keep the root private and writable by the API account; do not mount it with `express.static`. The default `uploads/` directory is ignored by Git. If a custom directory is inside a checkout, ignore it too. Use a persistent volume for deployment and back it up alongside file metadata; multiple API instances require a shared volume or a shared provider.

To add S3, implement the same contract and register it in `createFileStorage` in `src/config/files.ts`, then select its name with `FILE_STORAGE_DRIVER`. Each metadata row retains its provider and key, so keep the filesystem provider registered and its root available while existing files remain there. Changing the selected provider affects new uploads only; it does not migrate old files. Controllers and HTTP response shapes stay unchanged. Factories accept injected storage, including `createApp({ fileStorage, uploadMaxFileSizeBytes })`, for isolated verification.

Metadata is inserted only after successful storage and, for MP4 files, a successful probe. A failed probe or failed metadata creation triggers object cleanup; malformed/interrupted uploads and storage failures clean up partial files. Deletion removes the object first, then metadata, so a database failure can be retried safely. Storage and PostgreSQL do not share a transaction: a process crash or failed compensating cleanup can leave orphaned objects, and a failed metadata deletion can leave a record whose content is missing. Automatic reconciliation and storage migration are not implemented. Retrying an upload after a lost success response may create another file.

## Profile pictures

`PUT /users/:id/avatar` sets or replaces a user's profile picture. Users can change their own, and a currently valid administrator can change anyone's. Send exactly one nonempty image in the multipart field `file`, with no other fields, as for file uploads. It must be JPEG, PNG, or WebP, detected from its content, and at most 10 MiB. The API decodes it with sharp, applies the EXIF orientation, crops it to a centered 512×512 square, and stores it as WebP. The uploaded file itself is never stored and no metadata is kept, so EXIF data such as GPS location is dropped. Images over 50 megapixels, or that can't be decoded, return `422`.

```sh
curl -X PUT -H "Authorization: Bearer <accessToken>" -F "file=@me.jpg" http://localhost:3000/users/<id>/avatar
```

The response is `{ user }` with the new `avatar`. In every public user, `avatar` is `null` or `{ url, updatedAt }`: `url` is `/users/<id>/avatar`, and `updatedAt` is the ISO time of the last upload, so it changes with each upload and works as a cache key. Like `downloadUrl` for files, `url` is relative to the API and needs the bearer token; browsers fetch it with authorization and show it through an object URL. `GET /users/:id/avatar` returns the image with `Content-Type: image/webp` and `Content-Length`, or `404` when the user has none. `DELETE /users/:id/avatar` returns `204`, also when there was no picture. Picture changes don't increment the session version, so they sign no one out.

Access is checked before the upload is read: a malformed ID returns `400`, and a non-administrator naming another user gets `403`. A missing user returns `404`. Other upload errors match file uploads: `400` for malformed multipart, `413` over 10 MiB, and `415` for unsupported request or content types.

Pictures use the provider selected for new uploads (`FILE_STORAGE_DRIVER`) under their own UUID keys, persist their provider and key, and never appear in `/files`. A replacement is saved in one serializable transaction, and the old object is deleted after it commits. Removing a picture deletes the object first, then the row, so a failed database delete can be retried. Deleting a user cascades to their picture's row, and the API deletes the object after the deletion commits. Those after-commit deletions are best effort: a failure is logged without details and leaves an orphaned object, never a broken picture. Concurrent changes to one user's picture are serialized; after three conflicting attempts the request returns `409`. Re-encoding happens in memory, so each upload in progress holds the original (up to 10 MiB) plus libvips' working memory. The image code lives in `src/lib/avatar-image.ts`.

## Billing details

Billing details are saved separately from the public user object. An active user
can read and edit their own details; a currently valid administrator can manage
any user's details. All three endpoints require a bearer token and recheck the
session, account status, and self-or-admin access inside a serializable
transaction. Responses use `Cache-Control: no-store` and
`X-Content-Type-Options: nosniff`.

- `GET /users/:id/billing` returns `{ billing: null }` before details are saved,
  otherwise `{ billing: { companyName, cui, address, email, updatedAt } }`.
- `PUT /users/:id/billing` creates or fully replaces the details and returns
  `{ billing }` with the same five fields. `updatedAt` is a server-managed ISO
  timestamp. Send JSON with all four input fields and no additional keys:

  ```json
  {
    "companyName": "Example SRL",
    "cui": "RO12345678",
    "address": "Strada Exemplu 10, București",
    "email": "facturi@example.com"
  }
  ```

- `DELETE /users/:id/billing` returns `204` without a response body, including
  when the user has no saved details. Deleting the user also deletes their billing
  row through `ON DELETE CASCADE`.

Every input field must be a string. Company names and addresses are trimmed,
required, limited to 200 and 500 characters respectively, and cannot contain null
characters. CUI values are trimmed, uppercased, and stripped of whitespace before
matching `^(RO)?[1-9]\d{1,9}$`: 2–10 digits starting with a nonzero digit, with an
optional `RO` prefix. For example, ` ro 12345678 ` becomes `RO12345678`. This is
format validation only; no checksum or tax-registry lookup is performed. Billing
emails reuse account email validation: trim, lowercase, at most 254 characters,
and the existing simple email pattern. They need not match the account email or
be unique. There is no partially saved billing row.

Errors are `{ "error": "message" }`: `400` for malformed IDs/JSON, missing or
invalid fields, or unknown keys; `401` for missing, stale, invalid, or disabled
sessions; `403` for another user's details without a currently valid ADMIN role;
`404` for a missing user; `409` after three transaction conflicts, with
`"Billing details changed during this request. Try again."`; `413` for JSON bodies
over 16 KiB; and `415` for unsupported encoding. Billing changes do not increment
`sessionVersion` or sign anyone out. Public user responses remain unchanged.

## Credits

Clients buy prepaid credits with money and will later spend them on campaigns. Credits are whole numbers. No card processor is integrated yet, so a purchase is settled by hand:

1. A signed-in user creates a purchase with `{ credits }` (1–100000). The server sets the price from `CREDIT_UNIT_PRICE_MINOR` and `CREDIT_CURRENCY` and stores it on the purchase, so later price changes don't affect it. Request bodies can't set a price.
2. The purchase stays `PENDING` and adds nothing to the balance.
3. After checking the payment outside the app, an admin confirms it, optionally with a payment `reference` (1–128 characters, unique among manual confirmations). This marks it `PAID` and writes one `PURCHASE` ledger row in the same transaction. Alternatively the admin marks it `FAILED`, or the owner or an admin cancels it.

Confirming a `PAID` purchase again returns the original purchase and ledger row without crediting twice. Marking a `FAILED` purchase failed again, or canceling a `CANCELED` one again, returns it unchanged. A later card-payment webhook should call the same confirmation service so retried notifications stay idempotent.

Public purchases are `{ id, userId, credits, unitPriceMinor, amountMinor, currency, status, reference, createdAt, settledAt }`, where `amountMinor = credits × unitPriceMinor`. Ledger rows are `{ id, userId, amount, balanceAfter, type, purchaseId, note, createdAt }`, where `amount` is positive for credits and negative for debits, and `type` is `PURCHASE`, `ADJUSTMENT`, `CAMPAIGN_DEBIT`, or `REFUND`. Campaign debits and refunds have no endpoints yet; campaign confirmation should call `applyCreditChange` from `src/services/credit.service.ts` inside its own transaction. Admin adjustments take a non-zero `amount` (±1000000) and a required `note` (1–500 characters), and the owner can see the note.

The ledger is append-only: corrections are new `ADJUSTMENT` rows. `User.creditBalance` caches the ledger total. It only changes through a guarded increment that can't go below zero, together with the matching ledger row. Every credit operation runs in a serializable transaction that rechecks the session and administrator validity. Lists use the same `limit`/`offset` rules as files, newest first. A non-admin who passes another user's `userId` gets `403`, and another user's purchase IDs return `404`.

Errors: `400` for invalid bodies, IDs, or query parameters; `403` for admin-only actions; `404` for missing or inaccessible purchases and users; `409` for insufficient credits, a balance over the INT4 maximum, invalid status changes, a deleted purchase owner, a reused payment reference, or repeated concurrent-write conflicts. Deleting a user sets `userId` to `null` on their purchases and ledger rows, so the financial history is kept. Their remaining balance is lost with the account.

## Saved routes

`/routes` stores a shared library of named, ordered stops for Route Builder.
Every operation requires a valid session and an active ADMIN role, checked again
inside a serializable transaction. Routes have no owner restriction and remain
available when an administrator account is removed.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/routes?limit=50&offset=0` | `{ routes, total }`, newest creation first, UUID descending as a tie-breaker |
| GET | `/routes/:id` | `{ route }` |
| POST | `/routes` | `{ route }`, 201 |
| PATCH | `/routes/:id` | `{ route }`, 200 |
| DELETE | `/routes/:id` | Permanent deletion, 204 |

Create bodies are `{ name, waypoints }`; updates require the complete form plus
the loaded `version`. Names are trimmed, required, 1–200 characters, and cannot
contain null characters. Duplicate names are allowed. Waypoints are 2–100 ordered
`[longitude, latitude]` pairs of finite numbers within ±180 longitude and
±85.051129 latitude. Repeated coordinates are allowed. Bodies have a 16 KiB limit.
Only list accepts query parameters: `limit` is 1–100 (default 50), and `offset`
is 0–2147483647 (default 0). Unsupported fields and query parameters return 400.

Each route exposes `{ id, name, waypoints, version, createdAt, updatedAt }`.
Updates atomically match and increment the version; stale edits return 409,
missing UUIDs return 404, and malformed input returns 400. Private responses use
`Cache-Control: no-store`. Geometry, distance and duration are not persisted or
accepted from clients. The browser calculates them when a route is opened; saving
stops works when routing is unavailable. This API does not calculate routes,
assign cars, schedule campaigns, or change credits. Cars keep their fixed labels.

Apply the committed `add_saved_routes` migration and regenerate Prisma Client
before releasing the frontend that uses this API. Production uses
`npx prisma migrate deploy`, not `migrate dev`. No new environment settings or
dependencies are required.

## Screen presets

The [truck LED layout comparison](../hardware_docs/Truck-LED-Screens-and-Signal.md#where-each-pixel-goes) shows the photographed ViPlex regions used for the seed preset and the separate working model of the physical panels.

`/screen-presets` stores shared screen layouts for the web administrator's van-video
converter. Every operation rechecks the session and active ADMIN role inside a
serializable transaction. Presets have no owner restriction. The mobile app does
not use this API; it saves output resolutions on each phone and scales the Version A
regions to them.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/screen-presets` | `{ presets }`, all rows ordered by creation time then UUID, ascending |
| GET | `/screen-presets/:id` | `{ preset }` |
| POST | `/screen-presets` | `{ preset }`, 201 |
| PATCH | `/screen-presets/:id` | `{ preset }`, 200 |
| DELETE | `/screen-presets/:id` | Permanent deletion, 204 |

Create bodies are `{ name, canvas: { width, height }, regions }`. Updates require
the complete form plus the loaded `version`. Names are trimmed, 1–200 characters,
and cannot contain null characters. Duplicate names are allowed. Canvas dimensions
must be even integers between 16 and 4096 pixels. `regions` contains exactly
`left`, `middle`, and `right`; each has `{ x, y, width, height, fit }`. Positions
are non-negative integers, dimensions are positive integers, and each region must
fit entirely within the canvas. Overlapping regions are allowed and are drawn in
left/middle/right order. `fit` is `cover` or `contain`. Unknown fields, query
parameters, and invalid layouts return 400. JSON bodies are limited to 16 KiB;
responses use `Cache-Control: no-store`. There is no pagination.

Public presets contain `{ id, name, canvas, regions, version, createdAt, updatedAt }`.
Updates atomically match and increment the version; stale edits return 409 and
missing presets return 404. The web editor preserves local changes on conflict
until an explicit reload or saving as a new preset. Conversion snapshots the
layout, and the output filename includes the preset name.

Apply `add_screen_presets` and regenerate Prisma Client before releasing the web
editor. The migration inserts exactly one real configuration from the ViPlex
photos, **ViPlex foto – Versiunea A**: a 2304 × 512 canvas with left `(0, 0,
1018, 512)`, middle `(1024, 0, 512, 512)`, and right `(1585, 0, 719, 512)`, all
using `contain`. This is not demo data and still needs physical truck verification.
Production applies committed migrations with `npx prisma migrate deploy`.
No additional environment settings or dependencies are required.

## Configuration variables

`/config-variables` stores shared text configuration. Every operation requires a
current session and active ADMIN role, rechecked inside a serializable transaction.
These records provide storage and management only; they do not override environment
variables or change existing runtime settings. The admin dashboard provides a
management page at `/config-variables`.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/config-variables` | `{ configVariables }`, all rows ordered by name then UUID, ascending |
| GET | `/config-variables/:id` | `{ configVariable }` |
| POST | `/config-variables` | `{ configVariable }`, 201 |
| PATCH | `/config-variables/:id` | `{ configVariable }`, 200 |
| DELETE | `/config-variables/:id` | Permanent deletion, 204 |

Create bodies require all three string fields `{ name, value, description }`.
For example:

```json
{ "name": "SUPPORT_EMAIL", "value": "support@example.com", "description": "Contact address" }
```

Names are trimmed, case-sensitive, unique, and contain 1–200 characters.
Descriptions are trimmed; values preserve whitespace exactly. Values and
descriptions may be empty strings. All fields reject null characters. Numbers,
booleans, arrays, objects, and JSON null are not accepted as field values.
Unknown fields and all query parameters return 400. JSON bodies are limited to
16 KiB; responses use `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
There is no pagination or automatic conversion of stored text to other types.

Each record contains `{ id, name, value, description, version, createdAt, updatedAt }`.
Updates require the complete form plus the loaded positive integer `version`;
they atomically match and increment it, starting from 1. Names can be changed
without changing the UUID. Stale updates and duplicate names return 409, missing
records return 404, malformed bodies or UUIDs return 400, missing or revoked
sessions return 401, and insufficient administrator access returns 403. Oversized
bodies return 413. Errors use `{ "error": "message" }`.

Apply `add_config_variables` and regenerate Prisma Client before using this API.
Production applies committed migrations with `npx prisma migrate deploy`.
No seed data, new dependencies, or environment settings are added.

## Cars

Cars are persistent inventory shared by all currently active administrators. The
API starts with an empty inventory; the frontend's former fictional records are
not imported. The dashboard continues to use its own independent sample fleet.

Create and update accept the complete object `{ plate, makeModel, driverName,
routeId, status }`; updates also require the loaded positive integer `version`.
All five input properties are required. An unassigned driver is `""`, and an
unassigned route is `null`. Route values are `centru`, `nord`, `vest`, `est`, and
`sud`; they are fixed labels, independent of the route builder. Driver names are
free text, with no user-account relation. Status is `active`, `maintenance`, or
`inactive`, and describes administrative availability rather than live connectivity.

The API trims all text and uppercases plates. Plates require a nonempty key after
removing whitespace and hyphens and are limited to 32 UTF-16 code units after
normalization. Make/model is required and limited to 200; optional driver names
are limited to 200. Null characters are rejected. Plate uniqueness ignores case,
whitespace, and hyphens, including during concurrent requests. A database unique
constraint protects the private `plateKey`, which never appears in responses.

Responses expose `{ id, plate, makeModel, driverName, routeId, status, version,
createdAt, updatedAt }`. IDs are immutable database-generated UUIDs. Versions
start at 1 and increase once per update. Updates match the submitted version
atomically; outdated versions return `409`, and clients must explicitly reload
before editing the latest version. Deletion permanently removes the UUID and
does not require a version. Missing records return `404`; duplicate plates return
`409`. Invalid IDs, fields, enum values, versions, or query parameters return
`400`. Updates accept versions below 2147483647. JSON bodies are limited to 16 KiB.

Lists are unpaginated, sorted by ascending normalized plate then ID, and support
no query parameters. The frontend filters the full inventory locally. Every route
requires a valid session and active administrator role, rechecked inside a
serializable transaction with bounded conflict retries. Responses use
`Cache-Control: no-store`; errors follow `{ error: message }`.

The additive `add_cars` migration adds the table, route/status enums and unique
plate-key index without changing existing records. Apply committed migrations
before starting code that uses Cars and regenerate Prisma Client separately.

## Campaign drafts

Campaigns are permanently saved drafts shared by all currently active administrators. Saving does not launch playback, reserve a vehicle, or charge credits. No delete, launch, or advertiser-assignment endpoint is provided.

A campaign response is `{ id, name, days, version, createdAt, updatedAt }`. The UUID is generated by the database; `version` starts at 1. Names are trimmed, limited to 200 UTF-16 code units, and default to `Untitled campaign` when omitted or blank. Each `days` entry is `{ date: "YYYY-MM-DD", intervals: [{ id: "<uuid>", start: 480, end: 1020 }] }`. Dates are real calendar dates, unique within the campaign, and returned in chronological order. Interval UUIDs are unique across the entire schedule; intervals are returned in start-time order. Every day needs at least one interval. Start/end values are integer wall-clock minutes in Europe/Bucharest, in 15-minute increments, with `0 <= start < end <= 1440`. Adjacent intervals are allowed; overlaps are rejected. Durations are nominal wall-clock durations, including on daylight-saving transition days.

Creation rejects dates before today in Europe/Bucharest. Updates replace the complete schedule and name, and must include the version that was loaded. A stale version returns `409`; reload the latest campaign before retrying. Past dates and their interval IDs/hours must remain identical to the saved schedule, although ordering of input days or intervals is immaterial. The API determines today again when saving, so midnight can make an in-progress change invalid; restore the saved historical schedule and retain future changes before retrying. Renaming campaigns containing only past dates is allowed.

List pagination follows the files API: `limit` defaults to 50 (1–100), `offset` defaults to 0 (0–2147483647), ordered by descending `createdAt` then ID. Invalid/unsupported query parameters, fields, schedules, or IDs return `400`; missing IDs return `404`. JSON bodies are limited to 1 MiB. Errors use `{ error: message }`. All routes require an authenticated active administrator, return `Cache-Control: no-store`, and recheck the session and role inside serializable transactions. Updates are atomic and increment the version once. The additive `add_campaigns` migration introduces the `Campaign` table; existing temporary browser drafts have no stored data to migrate.

## Sessions and administrator safety

JWTs use HS256, immutable user ID as `sub`, a private session-version claim, issuer `camioane-api`, audience `camioane-frontend`, and a one-hour lifetime. Middleware checks the account and session version against PostgreSQL on every request.

Mobile login accepts the same credentials and shares the password sign-in rate limit. Its response adds an opaque `refreshToken` and an ISO 8601 `sessionExpiresAt`. Refresh and logout accept `{ refreshToken }`. Refresh returns `{ accessToken, tokenType, expiresIn }` after checking the account status, session version, and original deadline. Access tokens expire within one hour and at or before day 30. Only the SHA-256 digest of the random renewal token is stored in the database. Mobile logout revokes future renewals for the device. Already issued access tokens retain their bounded lifetime. Offline sign-out clears the phone immediately. A mobile login prunes expired renewal records for that account.

Email, password, role, and account-status changes increment the session version, invalidating every existing token for that account. A no-op update does not. Deletion immediately invalidates access; recreating the same email receives a different ID. The user-management migration invalidates old email-based tokens, so existing clients must sign in again.

Authorization is enforced server-side and rechecked within serializable CRUD transactions. An administrator cannot delete, disable or demote their own account. Any change from `ADMIN` to another role is a demotion. Removing, disabling or demoting the last active administrator is forbidden; serialization conflicts are retried up to three attempts. Password hashing occurs before the transaction.

Administrator operations require a shared `ADMIN` role with `activ = true`, `startDate <= now`, and either no `endDate` or `now < endDate`. The start boundary is inclusive and the end boundary exclusive. Changing this shared role affects every administrator. Middleware reads the current role on each request, and services recheck validity inside their transactions; no scheduler or role claims in JWTs are involved.

Role validity does not block login or `GET /users/me`, change the role name returned by the API, or prevent assignment of an existing role. For example, an expired administrator still receives `role: "ADMIN"` on login and profile responses, but administrator routes return `403`. Restoring role validity restores administrator access for otherwise valid sessions without signing in again. Role validity changes do not increment account session versions; changing a user's role assignment still does.

Logout discards the browser's token; a copied token remains valid until expiry or an account change. There are no refresh tokens, server-side logout, email verification, or password-recovery flows.

## Database and migrations

The local Compose defaults are database/user `camioane`, password `camioane_dev_password`, and port `5432` bound to localhost. The development database image in `docker/postgres/` extends PostgreSQL 18 Alpine with a readiness check; the top-level `Dockerfile` builds the API. Keep `DATABASE_URL` aligned with `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_PORT`. Credentials apply only when initializing a new volume. The Compose project name `camioane` and `postgres_data` volume are unchanged.

`docker compose down` stops the database while preserving its named data volume. Do not use `down -v`, Prisma resets, or truncation for routine setup.

`User` has a UUID primary key, unique email, password hash, required indexed `roleId` foreign key, and a nonnegative session version defaulting to zero. It also has account status, name/phone, creation/update/login/password timestamps, and an indexed nullable creator reference (see [Account status and provenance](#account-status-and-provenance)). User creation resolves the role name in the service and defaults to `USER` at the API boundary; direct database inserts must supply a role reference. Referenced roles cannot be deleted. Reuse the client in `src/lib/prisma.ts`.

`UploadedFile` stores a UUID ID, optional owner relation (`ON DELETE SET NULL`), provider/key pair, sanitized original name, detected MIME type, integer byte count, and creation timestamp. Provider/key pairs are unique. Owner/time/ID and time/ID indexes support filtered and administrator listings. The uploaded-files migration adds this table and its indexes without changing existing user or role data.

`UserAvatar` stores at most one profile picture per user: the user ID as primary key and foreign key (`ON DELETE CASCADE`), a unique provider/key pair, the MIME type, the byte count, and the time of the last upload. The user-avatars migration adds this table without changing existing data.

`UserBilling` stores at most one set of invoicing details per user: the user ID as
primary key and foreign key (`ON DELETE CASCADE`), required company name, CUI,
address and email, and a server-managed update timestamp. No row means no details
have been saved. The `add_user_billing` migration adds only this table and its
foreign key, without changing `User` columns or existing data.

`CreditPurchase` stores the owner (`ON DELETE SET NULL`), credits, unit price and total in minor units, currency, status (`PENDING`, `PAID`, `FAILED`, `CANCELED`), provider and provider payment ID (unique together), the settling admin, and timestamps. `CreditTransaction` is the append-only ledger: owner (`ON DELETE SET NULL`), signed amount, balance after the movement, type, an optional unique purchase link (one ledger row per purchase), the creating admin, a note, and a timestamp. `User.creditBalance` defaults to zero. The credits migration adds database CHECK constraints that Prisma schema syntax can't express: non-negative balances, positive purchase credits and prices, `amountMinor = credits × unitPriceMinor`, uppercase three-letter currencies, non-zero ledger amounts, and a purchase link on exactly the `PURCHASE` rows. Keep them in future migrations.

`Role` has a UUID primary key, unique `name` constrained by the Prisma/PostgreSQL `RoleName` enum (`ADMIN`, `OPERATOR`, `DRIVER`, `USER`), `startDate` defaulting to creation time, nullable `endDate` for no expiry, and `activ` defaulting to `true`. Dates use PostgreSQL `TIMESTAMPTZ(3)` to represent instants with millisecond precision. The migration enforces `endDate > startDate` when an end date exists through the `Role_date_range_check` database constraint, which is not represented by Prisma schema syntax. Adding another role name requires a schema migration and corresponding API/frontend support.

The standalone-role migration seeds both built-in roles as active and open-ended, then maps existing enum assignments to their IDs before removing the old enum column and type. It preserves all account IDs, emails, password hashes, session versions, and assignments, so existing sessions remain valid. Lifecycle fields are shared role configuration rather than per-user assignment dates.

The subsequent role-name migration converts existing names in place and adds active, open-ended `OPERATOR` and `DRIVER` records. It preserves existing role IDs, dates, active flags, and user assignments. Unsupported pre-existing names cause the transactional conversion to fail rather than discard data.

For schema changes: check the intended development database, format/validate the schema, create a named migration with `npm run db:migrate -- --name <name> --create-only`, inspect its SQL, apply it, explicitly regenerate the client, and type-check. If the environment is non-interactive, generate SQL with `prisma migrate diff`, review and save it as a tracked migration, then apply with `prisma migrate deploy`. Never reset a database to resolve drift.

## Checks

```sh
npm run typecheck
npm run prisma:validate
npm run db:check
npx prisma migrate status
npm test
npm run test:coverage
```

Tests use Node's runner and the migrated development PostgreSQL database, with the built-in roles present and the shared ADMIN role currently active. FFmpeg must be installed: the media and upload tests run the real `ffprobe` (and `ffmpeg -version`). Test files run one at a time. Each one seeds uniquely named accounts and removes only the accounts and rows it created; uploads go to temporary directories. Tests do not modify shared roles or existing accounts. Run only against a development database.

`npm run test:coverage` reports coverage of `src/` (the generated Prisma client excluded) and fails below 100% line coverage. Branch and function coverage are reported but not enforced. One test needs POSIX signals and is skipped on Windows. Billing endpoints were verified with a disposable session script; no billing tests were added to the suite, so the new code leaves this coverage gate below 100%.

The suite covers:

- configuration, input validation, role validity, filesystem storage and the provider registry
- validation compatibility: exact messages and error precedence, plus HTTP checks through real routes and authentication with in-memory persistence fixtures
- ffprobe runs and probe output, profile picture re-encoding (EXIF removal included), and upload type detection
- accounts: administrator-created users, password hashing and validation, UUID/session-version JWTs, login-only rate limiting, permissions for all four roles, listing and updates, duplicate emails, session revocation, delete/recreate isolation, administrator self-protection and last-administrator protection, removed public registration, and the bootstrap service
- profile pictures and files: uploads of every accepted type, rejected and malformed uploads, size limits, unreadable videos, storage failures, client disconnects at each stage (with no orphaned objects), downloads, deletion and access scoping
- credits: balances, purchases and their state rules, idempotent confirmation, payment references, adjustments within the balance limits, and the ledger
- serialization-conflict retries, CORS, JSON errors, server startup and shutdown, `db:check`, and the interactive `admin:bootstrap`

Concurrent administrator changes are still verified manually, with disposable development accounts. Clean up only the accounts created for verification. Never inspect logs unless explicitly requested.

Verify role lifecycle changes in an isolated development database because modifying a shared role affects all its accounts. Check inactive, future, expired, bounded, and open-ended roles; exact start/end boundaries; login and profile availability; `403` responses for administrator operations; reactivation with an existing token; service-level enforcement; and bootstrap rejection without silently activating a role. Check migration preservation and the date-range and referenced-role deletion constraints as well.

Other commands: `npm run dev:server`, `npm run typecheck:watch`, `npm run db:studio`, and `npm run prisma:generate`.


## Website campaign submissions and promotional credit

The website wizard uses a separate `CampaignSubmission` request model; existing
`Campaign` calendar drafts, scheduling APIs and EUR credit ledgers are unchanged.
Apply the committed `20261202140000_add_campaign_submissions` migration after the
billing-profile migration before starting this version. Old uploaded videos with
no saved duration must be uploaded again for this flow.

Authenticated API:

- `POST /campaign-submissions/quote`: `{ fileId, product: "Start" | "Plus", route: 0 | 1, budgetMinor, start }`.
  Plus also requires `targeting: "segment" | "time"` and `days` (1–365);
  time targeting requires `timeFrom` and `timeTo`. `start` is `YYYY-MM-DDTHH:mm`,
  in Europe/Bucharest, in the future, within 08:00–22:00. Segment starts at 08:00.
  Budget is integer RON bani: Start 5000–1000000, Plus 5100–1000000.
  Returns `{ quote }` with server-derived duration, per-playback price,
  playback count, estimated period, credit applied and amount due.
- `POST /campaign-submissions`: quote fields plus `name`, `billingProfileId`,
  `billingVersion`, UUID `requestKey`, `expectedCreditMinor`, `expectedDueMinor`.
  Returns `201 { campaign }`. Reusing the same key and payload returns the same
  campaign; changing that payload returns 409. Changed billing versions or credit
  totals also return 409, requiring review. The video and billing profile must
  belong to the authenticated user.
- `GET /campaign-submissions?limit=20&offset=0`: own `{ campaigns, total }`.
- `GET /campaign-submissions/admin?limit=20&offset=0`: all requests, active ADMIN only.
- `GET /campaign-submissions/:id`: owner or active ADMIN.

The server stores an immutable billing snapshot and reads video duration from
ffprobe metadata recorded on authenticated `/files` upload. `UploadedFile` adds
`durationSeconds` and an internal `deleting` flag. Linked videos cannot be removed
through DELETE /files (409). Downloads retain owner/admin authorization.
The original video is preserved; the browser truck preview does not produce a
new processed three-screen video file. Upload remains one multipart request with
actual transfer progress, not resumable/chunked upload.

`CampaignPromotion` grants **50 RON per account**, consumed/allocated atomically
with creation of a request in a serializable transaction. It is separate from
EUR legacy credits, cannot be supplied by the browser and cannot be reused by
retrying a request. Accounts that predate this migration also receive this grant
on first use of this new flow. This is per account, not per payment card or person;
email confirmation and anti-multiple-account eligibility are not implemented.
If the credit covers the budget: UNDER_REVIEW / CREDIT_COVERED. Otherwise:
AWAITING_PAYMENT / PENDING, with the displayed credit allocated to that request.
No Stripe charge is made. Cancellation, automatic credit restoration,
fiscal invoice issuance and scheduler allocation are separate integrations.

Pricing is 5 bani/second Start, 10 bani/second Plus; server duration rounds upward
and playback count rounds downward. Demonstration daily capacity is floor(8 × 3600 × 0.7 / durationSeconds) full
playbacks. Operating days are max(minimumDays, ceil(playbacks / dailyCapacity)):
Start has a minimum of three days; Plus uses its selected day count as a minimum.
Higher budgets raise totals/daily averages until the daily limit requires more
days. A single playback exceeding the daily capacity is rejected.
`capacityConfirmed: false` always: requests do not reserve fleet slots.

For Railway, run reviewed `prisma migrate deploy` before the new API starts and
retain a persistent volume at `/data` (`FILE_STORAGE_ROOT=/data/uploads` in the
Dockerfile). Keep existing storage intact. FFprobe is installed by the image;
local Windows paths must not be used in production. Website/admin origins and
public API URLs must match their deployments. This change does not deploy or
modify Railway. Back up the database before applying migrations there.


## 2 GB upload limit

General file and campaign-video uploads default to **2,000,000,000 bytes**
(2 decimal GB, approximately 1.86 GiB). This fits the existing PostgreSQL INT4
`UploadedFile.size` field; no migration is needed. The website and admin reject
larger files before transfer, and Multer enforces the configured limit server-side.
Avatar uploads retain their separate 10 MiB limit. Existing files are unchanged.

`UPLOAD_MAX_FILE_SIZE_BYTES` overrides the default. On Railway, change an existing
`104857600` override to `2000000000`, or remove it to use the new default, then
redeploy the backend. The local ignored .env override was updated to 2000000000 while preserving
all other values; restart the backend to load it. No production variables were changed here.

Upload bodies are streamed to private storage, not buffered by the API in RAM.
Video validation still makes a temporary seekable copy: allow up to 2 GB of
temporary disk space in addition to the stored original for each concurrent
maximum-sized video. Provision sufficient persistent volume and temporary disk.

The existing upload is one multipart request, not resumable chunks. Railway
[requires the request body to finish within five minutes](https://docs.railway.com/networking/public-networking/specs-and-limits).
A full 2 GB upload needs more than 53.3 Mbit/s of effective upload throughput to
fit that window, with additional headroom for protocol overhead. Increasing a
client/server timeout cannot remove this platform restriction. Resumable uploads
or direct object-storage uploads are a separate feature for slower connections.


## Server-generated video previews

Apply migration 20261202190000_add_file_previews before starting this API.
FilePreview stores a durable queue, progress, lease and private derivative
location; UploadedFile remains the unchanged original and billing-duration
source. Authenticated owner/active-admin endpoints (no body/query parameters):

- POST /files/:id/preview → 202 { preview }; idempotently enqueue an MP4 or MOV.
- GET /files/:id/preview → { preview }.
- GET /files/:id/preview/download → private video/mp4 when READY, otherwise 409.

preview contains fileId, status (QUEUED/PROCESSING/READY/FAILED), progress
(0–100), size (READY only), errorCode (safe code or null) and downloadUrl
(READY only). Storage keys, local paths and FFmpeg errors are never returned.
The existing original download/list/submission contracts are unchanged.
Deletion returns 409 during queued/processing work; after completion it removes
both stored objects and their metadata. Linked campaign originals stay protected.

The server process runs one encoder at a time, independently of HTTP polling;
45-second database leases coordinate replicas and recover interrupted attempts
(up to three claims). Multiple replicas require shared storage for originals
and proxies; the default filesystem volume is suitable for a single replica.
Transient DB errors retain queued jobs. Encoding errors produce FAILED; selecting
a replacement uploads/enqueues a new file. Graceful shutdown returns active work
to the queue. An abrupt crash can leave a temporary OS-directory copy; arrange
normal platform temporary-file cleanup. Persistent partial output is reclaimed
when an expired attempt is retried.

FFMPEG_PATH (default ffmpeg) and FFPROBE_PATH (default ffprobe) accept command
names or absolute paths. On Windows set these only in ignored backend/.env; no
permanent PATH change is needed. The existing Docker image already installs
FFmpeg; keep its defaults in Railway, never Windows-specific paths. It needs
libx264, and zscale/tonemap for HDR PQ/HLG sources. Each job has a 20-minute
encoding deadline, two encoder threads and one filter thread. Progress comes
from FFmpeg output time; 100 is published only after validation and storage.
The silent MP4 proxy uses H.264 main/yuv420p, at most 960×540, 24fps, CRF28,
900kbit/s maximum target rate and faststart. PQ/HLG HDR is tone-mapped to SDR.
Aspect ratio and full duration are preserved (frame-boundary rounding allowed);
no upscaling. This is a review proxy, not the LED-screen delivery file.

Disk/RAM planning: streamed originals up to 2 GB, one additional seekable
temporary original per encoding job, a temporary output and a persistent proxy.
Existing upload validation also makes its own temporary seekable copy. Concurrent
uploads can multiply that disk usage. CPU/disk capacity affects queue waiting
time; the upload request limit documented above remains unchanged.
Deployment requires the migration and a writable persistent storage volume;
no production migration, variable change or deployment was performed locally.

### MOV / QuickTime inputs

The generic file upload additionally accepts content detected as
`video/quicktime` (MOV), alongside `video/mp4`. Both video types follow the same
seekable ffprobe validation, duration storage, preview queue and campaign quote
validation. Client MIME/extension alone never authorizes an upload. FFmpeg's
existing MP4 demuxer also handles MOV; local-file protocol restrictions remain.
The stored/downloaded original retains its detected MIME and original bytes;
the optimized preview is always `video/mp4` with H.264/yuv420p. HEVC and HDR
inputs depend on the deployed FFmpeg decoder and tone-mapping support; corrupt,
encrypted or unsupported streams can still fail. No schema migration or new
environment variable is required for this format extension.


## Administrator campaign review

Apply migrations 20261202210000_add_submission_review_status and
20261202211000_separate_submission_payment_status before starting the updated
API. They add APPROVED, REJECTED and DELETED to SubmissionStatus, version
(default 1) and updatedAt. The second migration retains payment/amount checks
while allowing review statuses independently of payment status. No existing
campaign rows or files are deleted.

PATCH /campaign-submissions/:id/status requires an active ADMIN and JSON
{ status: 'APPROVED' | 'REJECTED' | 'DELETED', version: number }. Unknown
fields/query parameters and invalid IDs/versions are rejected. Returns
{ campaign } with the updated version and metadata. Session/admin validity
is checked inside a serializable transaction; stale versions return 409.
Repeating the current status with its current version is a no-op.

DELETED is a reversible status, not physical deletion: records and files stay
in history and an administrator may approve/reject again. Approving a request publishes its video to Fișiere and the fleet. Payment, promotional credit and calendar drafts are separate. Existing submission retries
remain idempotent and return the latest record. Website list/status consumers
accept and display the new states.

Website campaign videos are uploaded as a single MP4 or MOV to `POST /files/campaign`. They remain accessible to the owner and administrator for review but do not appear in the file list before approval. Direct `POST /files` uploads appear immediately. Approval records a publication time on the original file in the same transaction as the status change. One file shared by multiple campaigns appears once. Published files in `GET /files` carry `campaignPublishedAt`. An active Driver, Operator or Administrator role can list approved campaign videos across both routes using `GET /files/fleet?limit=100&offset=0`, newest approval first, and download the published originals. Other users retain access to their own files. Changing a published campaign's status does not recall copies from phones.

Apply migration `20261203123000_publish_approved_campaign_videos` before updating the clients. It classifies earlier uploads with submission links, uses the last update of existing approved requests as their initial publication time, and leaves unlinked historical uploads in the ordinary library.

Submission file responses now include the original byte size, FFprobe
durationSeconds (nullable for legacy files), and preview metadata
(null or { status, size }). Only READY preview sizes are displayed. Values
come from server-validated stored-file metadata; storage keys are private.
No videos are re-probed or downloaded merely to calculate these labels.

Local checks used temporary accounts, campaigns and files, removed afterward.
They covered authorization, validation, status changes, concurrent-version
conflicts, soft deletion/restoration, original/preview retention, idempotent
retries, actual media metadata and unchanged payment/promotion values.
No production database migration or deployment was performed.


## Advertiser account pages

- `GET /campaign-submissions/promotion`: authenticated, no query parameters;
  returns `{ promotion: { currency: "RON", grantMinor, usedMinor, availableMinor } }`.
  This is the existing campaign promotion (default eligibility 5000 bani), read
  without creating a grant or changing credit. It is separate from legacy EUR credits.
- `PUT /users/me`: authenticated, body `{ displayName, phone }`. Phone is null or
  international `+` format. Only the current active session's own name/phone can
  change; email, role, status and password are rejected. Returns `{ user }`.
- `DELETE /users/:id/billing-profiles/:profileId`: owner or active administrator;
  JSON body `{ version }`, no query parameters. Returns `{ deleted: true }`;
  stale versions return 409, missing/foreign profiles return 404 after access checks.
  Removes the mirrored legacy company billing record when appropriate. Existing
  campaign billing snapshots remain intact. No database migration is needed.

Account campaigns use the existing paginated owner list and private campaign
GET endpoint. Support tickets/chat, Stripe saved cards/invoices and notification
preferences have no API yet; account wireframes must not claim to save or send them.
