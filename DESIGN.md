# Design

This file describes the visual system of the Camioane App admin frontend as it is built. The mobile app (`mobile/`) and the public website (`website/`) use the same tokens and type; see [Mobile app](#mobile-app) for what differs in the app, and `website/DESIGN.md` for the website's own system. When the code changes a token, a size or a pattern listed here, update this file in the same commit.

The system follows one idea: the admin screens are tools people work in every day. Colour belongs to the data and the one action that matters. The chrome stays quiet, and the product's own things (its cars, routes, clients, credits) carry the screen.

## Sources of truth

| What | File |
| --- | --- |
| Global tokens (including the data and status colours), base element styles, focus ring | `admin/src/index.css` |
| Shell: sidebar, sheet, mobile header and navigation | `admin/src/components/AppShell.css`, `AppShell.tsx` |
| Buttons, forms, page headings, the Users table, and the shared primitives: `.num`, `.unit`, `.sr-only`, `.cell-sub`, `.missing`, ghost, text and icon buttons, `.empty-state`, pills, tabs, pagination, the dialog frame and the checks box | `admin/src/App.css` |
| Dashboard layout tokens and the data patterns (KPIs, timeline, rows, tables, the review dialog's contents) | `admin/src/pages/DashboardPage/DashboardPage.css` |
| Files page: files table, preview dialog | `admin/src/pages/FilesPage/FilesPage.css` |
| Credits page: pending queue, ledger and purchase tables, review and adjust dialogs | `admin/src/pages/CreditsPage/CreditsPage.css` |
| Shared row pieces: the owner's email (`OwnerLabel`), "1–50 of 132" paging (`Pagination`) | `admin/src/components/OwnerLabel.tsx`, `Pagination.tsx` |
| Profile pictures: the circle (`Avatar`) and the upload/remove block (`AvatarEditor`) | `admin/src/components/Avatar.css`, `Avatar.tsx`, `AvatarEditor.css`, `AvatarEditor.tsx` |
| Profile page | `admin/src/pages/ProfilePage/ProfilePage.css` |
| Upload progress (Files page and video editor) | `admin/src/components/UploadProgress.css`, `UploadProgress.tsx` |
| Video editor: preview frame, toolbar, the re-themed timeline, segments table | `admin/src/pages/VideoEditorPage/VideoEditorPage.css` |
| Fonts | `admin/src/main.tsx` (`@fontsource` imports) |
| Counts, signed changes, plurals, money, file sizes, durations and local timestamps (shared) | `admin/src/lib/format.ts` |
| Car-hours, sample-data times and dates, waiting times at the sample's moment | `admin/src/pages/DashboardPage/dashboardData.ts` |
| Video timecodes | `admin/src/pages/VideoEditorPage/edit.ts` |
| Brand artwork | `assets/app-icon/` |
| Mobile tokens, type scale and touch sizes | `mobile/src/lib/theme.ts` |
| Mobile buttons and screen frame | `mobile/src/components/Button.tsx`, `Screen.tsx` |
| Physical screen proportions and pixel coordinates used in the editor and HDMI views | [Truck LED reference · where each pixel goes](hardware_docs/Truck-LED-Screens-and-Signal.md#where-each-pixel-goes) |
| Website: its layout, type, components and their sources | `website/DESIGN.md` |

## Principles

- **Colour goes on data, status and the one primary action.** The sidebar, headers and panels stay neutral. A screen shows little colour, and almost all of it is on data.
- **Figures are type, not tiles.** Headline figures share one card split by dividers. Don't give them icons, tinted tiles or sparklines.
- **Surfaces are flat.** A 1px line or one step of tone separates them. Only things that float (today, the dialog) get a shadow.
- **Use the trade's words.** Write car-hours, credits, slots, creatives, routes, plates and drivers, not "items", "records" or "status".
- **Data is honest:**
  - Compute every total from the rows it sums. Never type a total by hand.
  - A fact shown in two places is one value in the data.
  - Colour means good or bad, never just up or down.
  - Print a real zero. Show a missing value as a grey dash (—).
  - Every relative figure names its baseline: "35.6 of 37.0 h", "96% of the hours due by 14:30".
- **Each screen answers one question first.** Its largest block answers it, and its most common job is one click away.

## Brand

- **Name:** Camioane App.
- **Mark:** a car carrying a rooftop LED screen. `BrandMark` in `AppShell.tsx` redraws `assets/app-icon/icon.png` as a 28px inline SVG. The wheels are outlined in `--frame` so they separate from the body.
- **Colours:**

| Colour | Hex | Use | Contrast on white |
| --- | --- | --- | --- |
| Navy | `#12263A` | The mark, primary buttons (`--primary`), ink on pale data | 15.4:1 |
| Cyan | `#00C9E8` | The mark only | 2.0:1: never use it for text or thin marks |
| Data cyan | `#007C92` | Data series, the now-line, the selected tab | 4.9:1: holds white labels |

## Tokens

### Global (`index.css`, on `:root`)

| Token | Value | Role |
| --- | --- | --- |
| `--surface` | `#fff` | Sheet, panels, inputs |
| `--text` | `#202020` | Primary ink (16.3:1 on white) |
| `--muted` | `#646464` | Labels, meta, units (5.9:1 on white, 5.5:1 on `--frame`) |
| `--border` | `#e5e5e5` | Panel and sheet edges, table header rules |
| `--control-border` | `#b8b8b8` | Inputs, secondary buttons, dashed empty states |
| `--hover` | `#f5f5f5` | Button hover, disabled fill |
| `--frame` | `#f3f6f8` | Shell ground: one low-chroma step of the navy |
| `--primary` | `#12263a` | Primary button fill |
| `--primary-hover` | `#213d58` | Primary button hover |
| `--mono` | IBM Plex Mono stack | Plates and IDs only |
| `--danger` | `#b42318` | Form errors, destructive text buttons |
| `--focus` | `#245bba` | Focus ring |
| `--navigation-backdrop` | `rgb(32 32 32 / 35%)` | Dialog and mobile-navigation backdrop |
| `--data` | `#007c92` | Played bars, now-line, selected tab underline, upload progress |
| `--data-pale` | `#ddf5fa` | Scheduled bars (navy ink on it, 13.6:1) |
| `--data-ink` | `#12263a` | Labels on pale data |
| `--negative` | `#c4242a` | Bad news on data: undelivered content, shortfalls, failed checks (5.8:1) |
| `--positive` | `#247b50` | Good news, if any (5.2:1) |
| `--pill-positive-bg` / `-ink` | `#dcfae5` / `#04250e` | "Ready to confirm" |
| `--pill-negative-bg` / `-ink` | `#ffedea` / `#831c1e` | "Balance short", "Not enough cars" |
| `--pill-warning-bg` / `-ink` | `#fffbeb` / `#92400e` | "Creative pending" |
| `--pill-neutral-bg` | `#eef1f3` | Neutral states such as "Retry queued" |
| `--rule` | `#eef1f3` | Row rules, timeline gridlines, the upload progress track |

The data and status colours moved here from `.dashboard` once the Files page needed `--rule` and `--data`.

### Dashboard (`DashboardPage.css`, on `.dashboard`)

These layout tokens are scoped to the dashboard until a second page needs them. Move them to `index.css` then.

| Token | Value | Role |
| --- | --- | --- |
| `--gap` | `20px` | The one gap between blocks, both ways |
| `--card-pad` | `20px` (16px under 768) | Panel padding |
| `--radius-card` | `10px` | Panels and the KPI strip |

## Type

- **Faces:** IBM Plex Sans 400, 500 and 600 for everything. IBM Plex Mono 400 only for licence plates and IDs. Both are self-hosted through `@fontsource`, so there are no third-party font requests.
- **Scale:**

| Role | Size | Weight |
| --- | --- | --- |
| Page title (`h1`) | 22px on the dashboard, 24px on older pages | 600 |
| Dialog title | 20px | 600 |
| Section and panel title (`h2`) | 16px | 600 |
| KPI value | 28px (24px on a phone), tracking −0.01em | 400 |
| Body, rows, table cells, buttons | 14px | 400 / 500 |
| Meta lines, KPI labels, notes | 13px | 400 / 500 |
| Small: axis ticks, captions, pills, stamps | 12px | 400 / 500 |

- Nothing goes below 12px.
- Every number uses `font-variant-numeric: tabular-nums` (the `.num` class).
- Use sentence case everywhere: no uppercase or letter-spaced labels.
- Units are a grey suffix inside the same element, for example `78.0` + `<span class="unit"> of 154.0</span>`.

## Layout and shell

- **Frame:** a 232px sidebar on `--frame` and a white sheet. The sheet is inset 8px from the top, right and bottom, with a 16px radius, a 1px `--border` edge and no shadow. The sidebar's active link is a neutral `--border` pill with a 600 label, never a brand colour.
- **Sidebar account block:** "Signed in as", then the 40px avatar beside the email (14px/500) and role (grey). The email wraps before the "@" when it doesn't fit, never mid-word. Under them come the Profile link (a `sidebar-link` with its active pill) and Sign out.
- **Page width:** pages read in a 760px column (`.app-content`). A wide page opts out by matching its root class, as the dashboard does:
  ```css
  .app-content:has(> .dashboard) { max-width: none; }
  .app-main:has(.dashboard) { padding: 24px; }
  ```
  The Files page opts out the same way (`.app-content:has(> .files-page)`), because its five columns and row actions don't fit 760px, but it keeps the shell's default padding. The Credits page (`.app-content:has(> .credits-page)`) and the video editor (`.app-content:has(> .video-editor)`) do the same, so the tables, the preview and the timeline get the sheet's width.
- **Dashboard grid at 1440px:** the sheet is 1200px. Minus 2px of edges and 2 × 24px of padding, that leaves 1150px, split as 746 + 20 + 384 (`minmax(0, 1fr) 384px`, one 20px gap). Both columns end on one line: the last block in each fills the remaining height, with its content top-aligned.
- **Breakpoints (viewport):**

| Width | Change |
| --- | --- |
| ≤ 1279px | The rail stacks under the main column. Blocks that carry an action move up (attention before the timeline). |
| ≤ 1023px | The KPI strip becomes a 2 × 2 grid. |
| ≤ 767px | The sidebar folds into a mobile header with a navigation dialog. The page padding becomes 20px 16px. Touch targets become 44px. |
| ≤ 600px | Users page: the form becomes one column and the table becomes stacked rows. |

- **Container queries** (a block adapts to its own width, not the window's):

| Container | Width | Change |
| --- | --- | --- |
| `.timeline-frame` | ≤ 640px | The day scrolls sideways inside its frame (min 680px). Plates and the axis corner stay pinned, the route becomes a subheader, and the frame opens two hours before now. |
| `.routes-panel` | ≤ 720px | Each route becomes two lines: the route and its booked hours, then the other figures with their labels. |
| `.files-frame` | ≤ 760px | Each file becomes stacked lines: the name and type, the owner on its own line (so a long email never strands a separator), "uploaded · size", then the actions. The header row is visually hidden. |
| `.credits-frame` | ≤ 760px | Each row becomes stacked lines: the account (with its pill or kind), the figures as one line ("1,000 cr · 1,000.00 EUR", "+100 cr · balance 540 cr"), one line per stamp or note with a grey label ("Requested …", "Waiting …"), then the action. A missing note or settlement drops its line. The header row is visually hidden. |
| `.segments-frame` | ≤ 720px | Each segment becomes stacked lines: its name, then the In and Out fields and the length with grey labels, "Plays …", then the actions. The header row is visually hidden. |

- The page itself never scrolls sideways.

## Surfaces and radii

- **Panel** (`.panel`): 1px `--border`, `--radius-card`, `--card-pad`, `--surface`. Its heading sits inside (`.panel-header`). In the right rail the heading sits outside, 8px above (`.rail-heading`).
- **Radius scale:**

| Radius | Used on |
| --- | --- |
| 16px | Sheet |
| 12px | Dialog |
| 10px | Panels, KPI strip |
| 8px | Inner boxes: review checks, empty state, Users form |
| 6px | Buttons, inputs, sidebar links, sample-data notice |
| 4px | Pills, timeline bars |

- **Shadow:** only the dialog, `0 16px 48px rgb(18 38 58 / 18%)`. Resting surfaces have none.

## Components

### Buttons (`App.css`)

| Kind | Class | Look | Use |
| --- | --- | --- | --- |
| Primary | `.primary-button` | Navy fill, white label | The screen's one main action: "Review next request", "Confirm and debit …". One per screen. |
| Secondary | `button` | White, 1px `--control-border` | Other actions ("Request changes", "Retry") |
| Ghost | `.ghost-button` | Secondary at 32px, 13px | Row actions in dense lists ("Review", "Approve", "Preview"). A row action that opens another page is an `a.ghost-button` link in the same frame ("Edit") |
| Text | `.text-button` | No border or fill, even when disabled | Lesser actions ("Download", "Cancel"); add `.danger` for "Reject", "Decline" and "Delete" |
| Icon | `.icon-button` | 40px, 20px outline icon, `aria-label` required | Close |

- Controls are 44px tall by default and 32px in dense dashboard rows. On a phone everything is 44px.
- A disabled button names its reason in visible text tied with `aria-describedby`.
- A repeated row button names its object in visually hidden text inside the label ("Download<span class="sr-only"> spot.mp4</span>"), so its pending label ("Downloading…") is still announced.

### Pills (`.pill .pill-positive|negative|warning|neutral`, `App.css`)

- 20px tall with a 4px radius and 12px/500 text: a pale fill with dark ink of the same hue.
- Use at most one pill per row, beside the row's name. A pill never squeezes (`flex: none`, `nowrap`).
- Purchases: "Waiting for payment" (warning), "Paid" (positive), "Payment failed" (negative), "Cancelled" (neutral). The labels live in `lib/credit.ts`.

### Tabs (`.tabs`, `.tab`, `App.css`)

- Tabs are underlined: the selected one has a 2px `--data` underline over a 1px `--border` rule. The others have a grey label. They are 40px tall, 44px on a phone. The block that holds them sets their margin.
- A count follows the label only on queues that need action ("Bookings 4").
- Use the full ARIA tabs pattern: arrow keys, Home and End move between tabs.

### Lists and rows (`.row-list`, `.list-row`)

- Each row has two lines: a 14px/500 title, then a 13px grey meta line. A fixed trailing column holds the figure and the action, so every row keeps the same pitch.
- Rows are separated by 1px `--rule`, with no rule above the first.
- Rows that need several actions use `.list-row-stacked` with `.row-actions-inline` under the meta lines.
- An overview list shows 2–5 rows. It states what is waiting (the queue footer: "Oldest has waited 2 d 4 h …") instead of paginating.

### KPI strip (`.kpi-strip`)

- One card split into 3–5 cells by 1px dividers. Each cell has a 13px/500 grey label, a 28px/400 value with its unit, and a 12px note that names the baseline or window.
- Don't repeat a figure that another block on the screen already leads with.

### Tables (`.routes-table`, `.price-table`, `.files-table`, `.credits-table`, `.users-table`)

- Headers are 12px, grey, regular weight and sentence case, with no fill band. The older Users table differs: it uses 13px/500 headers over a 1px `--border` rule.
- Rows are separated by 1px `--rule`. Don't stripe them.
- Number columns and their headers are right-aligned in tabular figures.
- The identity column (the route, the person) gets the most width and a grey subline.
- A small proportional bar under a figure is 3px and grey (`.share-track`).
- The Users table's identity cell starts with the account's 32px avatar, 12px before the email.
- The files table puts the file name (14px/500) and its type ("MP4 video") in the identity column. The owner is an email with a grey "(you)", or a grey "Deleted user". The upload day sits over the time, and the size is right-aligned with a grey unit. Its actions are Preview (ghost), Edit (ghost link, videos only), Download (text) and Delete (text, `danger`), centred on the first text line.
- The credits tables put the account's email in the identity column. The ledger adds the kind ("Purchase", "Adjustment") as its grey subline, and the purchases table adds the status pill beside the email and "Ref" with the payment reference in mono under it. Credits, money, changes and balances are right-aligned with grey units. Changes carry their sign ("+1,000", "−200") and no colour, because up or down isn't good or bad. A missing note or settlement is a grey dash.
- A long list pages in the API's steps (50 rows) with a footer (`Pagination`, `.pagination`): "1–50 of 132" and Previous and Next ghost buttons. It shows only when there is more than one page.

### Fleet timeline (`FleetTimeline.tsx`)

- Cars run down the left, grouped by route, with the plate in mono and the driver's first name in grey. Hours run across the top.
- Gridlines are 1px `--rule` every two hours. The now-line is 2px in `--data`, with its label in its own row above the hour labels so the two never collide.
- Each booking kind has its own mark. The legend swatches use the same classes as the bars, and the legend lists only the kinds on screen:

| Kind | Class | Mark |
| --- | --- | --- |
| Played | `.seg-played` | Solid `--data`, white label |
| Scheduled | `.seg-scheduled` | `--data-pale`, navy label |
| No playback logs yet | `.seg-no-logs` | White with a 1px dashed grey outline |
| Content not delivered | `.seg-undelivered` | White with a 1.5px `--negative` outline and label: the one red, because it needs a decision |
| Maintenance | `.seg-maintenance`, `.bar-maintenance` | Grey diagonal hatch (an SVG data URI, not a gradient), label on a plate |

- A booking that spans now is split at the line, with a 2px seam between the parts.
- The label goes in the widest part, and only when that part covers at least 50 minutes.

### Dialog (`.dialog`; `BookingReviewDialog.tsx`, `FilePreviewDialog.tsx`, `PurchaseReviewDialog.tsx`, `AdjustBalanceDialog.tsx`)

- Use a native `<dialog>` opened with `showModal()`, at most 720px wide. Esc, the close button and a backdrop click all close it, and focus returns to the opener.
- Every dialog uses the shared frame in `App.css`: `.dialog` (24px padding, 12px radius, the one shadow, the backdrop), `.dialog-head` with a 20px/600 `h2` and the close button, and a grey `.dialog-sub`. Facts to check go in the `.review-checks` box: a grey label column and one `.check` per line, with a failed fact in `--negative`.
- **Review order:** title and subline, then the checks (pass in ink, a failed fact in `--negative`), the schedule with every date, the price table with its total, the note field, and finally the actions with the blocked reason.
- **Purchase review order:** the title ("1,000 cr for ana@client.ro"), a subline ("Requested Wed, 4 Nov 2026, 14:30 · waiting 2 d 4 h"), the checks (the amount due with its credits and unit price, then the balance now and after confirming; a deleted account fails here), an optional payment reference field, the request error if any, and finally the actions: "Confirm and add 1,000 cr" (primary), "Mark payment failed" (secondary) and "Cancel purchase" (text, `danger`). When confirming is impossible, a grey note under the actions says why.
- **Adjust order:** "Adjust balance" with its subline, then the account (its balance is the hint under the select), Add or Remove credits beside the amount (its hint becomes "Balance after: 540 cr."), the note, and the actions: "Add 100 cr" or "Remove 100 cr" (primary) and Cancel (text). Field errors replace the hints, as in every form.
- **Preview order:** the file name, a subline ("MP4 video · 48.0 MB · Wed, 4 Nov 2026, 14:30 · owner"), then a fixed-height media frame on `--frame` and a Download button. The frame keeps its size while the file loads ("Loading preview (48.0 MB)…") and the image or video keeps its own shape inside it. Videos get native controls and never autoplay. Separators in the subline sit after a non-breaking space, so a wrap never starts a line with "·".

### Upload progress (`src/components/UploadProgress.tsx`)

- An inner box (1px `--border`, 8px radius) under the title while an upload runs: "Uploading spot.mp4" with a Cancel text button, a 4px `--data` bar on a `--rule` track (`role="progressbar"`), then the figure: "12.4" + grey " of 48.0 MB · 26%".
- The figure counts the file's own bytes in the unit of its size. Once every byte is sent it reads "48.0 of 48.0 MB · Checking and saving…".
- A failure replaces the box's content with the `request-error` line and a Dismiss button, plus Retry only when retrying can help (network, conflict, server errors).
- The video editor's export uses the same box twice: first "Rendering spot (edited).mp4" with "42% rendered · Uploads to Files next" (`RenderProgress.tsx`), then the upload itself.

### Avatar (`src/components/Avatar.tsx`, `AvatarEditor.tsx`)

- A circle with a 1px `--border` edge and the picture cropped to fill it. Sizes: 32px in table rows, 40px in the sidebar, 96px in the editor.
- Without a picture, while it loads, or if it can't be shown, the circle holds the email's first letter in `--text`, 500 weight, on `--frame` (on `--surface` in the sidebar, which is already `--frame`). The circle keeps its size, so nothing shifts when the picture lands. It is a letter, never a placeholder face.
- Beside an email it is decorative (`aria-hidden`). Alone, in the editor, it is `role="img"` with a label ("Your profile picture", "ana@client.ro has no profile picture").
- **Editor order:** the 96px circle, then beside it "Upload picture" ("Change picture" once one exists) and "Remove picture" (text, `danger`), with the grey hint "JPEG, PNG or WebP up to 10 MB. It's cropped to a centred square." under them. Upload progress and retryable upload failures follow underneath; completed actions and removal failures use shared toasts. On the Profile page the upload is the screen's one primary button. In the Users edit form it is secondary, because Save is primary, and the group's label says the picture "saves straight away, apart from Save".
- **Profile page order:** the h1 "Profile" and its description, then "Profile picture" (18px/600 h2) with the editor, then "Account" with the email and role in the `.review-checks` box and a grey note that an administrator changes them.

### Video editor (`VideoEditorPage/`)

- **Order:** a grey "Files" back link, then the h1 "Edit video" with "Export to Files" as the one primary button, then the subline ("spot.mp4 · MP4 video · 6.9 MB") and one grey note that says what export does or why it's disabled. Under those come the export progress, the preview, the toolbar, the hint line, the timeline and the segments table. Export completion uses a persistent success toast with a View files action.
- **Preview:** a fixed frame on `--frame` with an 8px radius, `min(48dvh, 420px)` tall (`min(40dvh, 280px)` under 768px). The video keeps its shape inside it and has no native controls, because those would play straight through the cuts. While loading, the frame holds "Loading video (6.9 MB)…". A full-width range input under it ("Playhead", `accent-color: --data`, 32px tall, 44px under 768px) moves the playhead from the keyboard and on touch, because the timeline's playhead is pointer-only.
- **Toolbar:** ghost buttons in groups: Play/Pause beside the timecode ("0:12.4" + grey " of 0:20.0"), then Split at playhead and Delete segment, then Undo, Redo and Reset, with Zoom out and Zoom in pushed to the right. A grey 13px hint line under it explains the pointer gestures and describes the Split and Delete buttons.
- **Timeline:** the library's dark theme redrawn with tokens. It sits in a white frame with a 1px `--border` and an 8px radius. Ruler labels are 12px `--muted` with whole-second timecodes, and gridlines are `--rule`. Bars are `--data-pale` with a 1px `--data` outline, a 4px radius and navy labels ("Segment 2" in 600, then the source range); the selected bar is solid `--data` with white labels. Each bar end has a 3 × 20px grip. The playhead is `--primary`, and drag guides are dashed `--focus`.
- **Segments table:** the files table's rules. A caption ("2 segments · 0:13.0 of 0:20.0 kept"), then the name (a text button that selects), In and Out number fields (96px, right-aligned, tenths), the length, the timeline range, and Earlier and Later (ghost) and Delete (text, `danger`). The selected row is tinted `--data-pale`. When one segment is left, Delete is disabled and a grey note says why.

### Credits page (`CreditsPage/`)

- **Order:** the h1 "Credits" with "Adjust balance" (secondary) and "Review oldest payment" (the one primary; "No payments waiting" when the queue is empty), then the description. Then "Waiting for a payment check": every pending purchase, oldest first, with a caption that sums them ("3 purchases · 2,450 cr") and a Review ghost button on each row. Then "History", with an account filter on the heading's line, the account's balance under it when one is picked, Ledger and Purchases tabs, and their tables.
- Waiting times count to the moment the list was read, not to a clock that ticks.
- Outcome toasts quote the server's figures: "Confirmed 1,000 cr for ana@client.ro. Balance now 1,440 cr."

### Notices and empty states

- **Sample-data notice** (`.sample-notice`): `#fffbeb` fill, 1px `#fde68a` border, 12px `#92400e` text. It is for snapshot or static data only, never a page ground.
- **Empty state** (`.empty-state`): the block keeps its frame and heading and adds one sentence in a 1px dashed `--control-border` box with an 8px radius ("No bookings waiting for confirmation.").
- **Action notifications** (`NotificationViewport`): shared success, error, warning and info toasts at the router root. A bottom-right stack up to 400px wide on desktop becomes full width between 16px safe-area-aware margins below 768px. White surfaces, an 8px radius, a quiet control border, 14px Plex Sans text, plain 20px outline icons and labeled close buttons. Status colors come from `--positive`, `--danger`, `--pill-warning-ink` and `--data`; the label and icon communicate the variant without relying on color alone. Long text wraps; phone buttons are at least 44px.
- **Toast behavior:** three visible at once, the rest queued in arrival order; identical variant/message pairs deduplicate while present. Success/info last five visible seconds, warning/error eight. Actions and explicit zero durations persist. Hover, keyboard focus, hidden tabs and native modal dialogs pause timers; modals also defer presentation. New messages announce once (errors assertively, others politely), without taking focus. No entrance animation. Toasts survive navigation and clear on session changes or reload.
- **Feedback placement:** completed actions, explicit cancellations and standalone action failures use toasts; form validation/submission failures, query failures, authentication notices, route status and upload/export recovery stay inline. Do not announce the same outcome in both places. Dashboard outcomes start with "Sample action:" because their effects are local.

### Campaigns and creator (`CampaignPage/`)

- The admin-only `/campaign` page loads saved drafts from `/campaigns`, shared by all active administrators. The heading explains that saving does not launch a campaign. Loading, request failure with Retry, and an empty list have distinct states. Pages contain 50 campaigns, with Previous/Next controls when needed.
- The table shows campaign name, date range, selected days, scheduled hours, a neutral Draft status and an Edit text action. Dates and totals come from each draft's schedule; newest created drafts appear first, and editing does not reorder them. Numeric columns are right-aligned. The list is capped at 1100px; below 760px of container width, each row stacks its name/status, dates, labeled day/hour totals and a trailing Edit action without dropping fields.
- Create campaign opens a fresh Dates, Working hours and Review form on the same route. Edit fetches the latest saved campaign and opens an independent, prefilled form. Save draft and Save changes persist through the API; Cancel discards only unsaved changes. Opening focuses the name field. Returning focuses the edited row's Edit button, or Create campaign for new drafts or a missing row. Successful saves announce their result.
- Disable form controls while saving or reloading. Failed saves keep the input and show an inline error; concurrent edits offer an explicit Discard edits and reload latest campaign action. Background refreshes never replace an open form. Campaign names are optional, up to 200 characters, with Untitled campaign as the empty-name fallback.
- Saved past dates and hours are read-only, including date removal, interval controls, calendar gestures and keyboard actions. Applying hours targets only today and future dates, with the target count in its hint. Historical schedules remain visible and campaigns may still be renamed. If a day becomes past while editing, Restore saved past schedule restores saved historical days and removes newly added historical dates while retaining edits to today and future dates.
- The page follows the Framed sheet direction (tasteskill seed `20261105`), with the existing shell, IBM Plex Sans, navy primary action and cyan schedule marks. There is no new palette or type system.
- The workspace is a flexible calendar beside a 360px controls column, separated by 20px. Dates and Review use the monthly calendar; Working hours uses an interactive hourly calendar. Below 1100px it becomes one column, with the editor immediately below the calendar. Existing shell navigation still folds at 768px.
- The Monday-first calendar uses six week rows, a pale cyan selected fill, a check or dot as a non-colour selection mark, and a cyan outline on the day being edited. Today is underlined. Date buttons are at least 44px tall on phones; full date labels and hours remain available to assistive technology when the cell's hours are visually hidden.
- Calendar navigation uses arrow keys, Home/End and Page Up/Down, with one date in the tab order. Enter/Space chooses a date. Changing a stage focuses its heading; validation focuses the first invalid time control, and removing an interval restores focus to a surviving control.
- Start/end selectors use 15-minute increments, with 24:00 available only as an end. A day may have multiple non-overlapping intervals; adjacent intervals are allowed. Copying replaces the other selected days' intervals and explicitly describes that effect.
- The Working hours calendar shows only selected dates in chronological columns, with a 64px time axis and 64px per hour from 00:00 to 24:00. Quarter-hour rules use `--rule`; hour rules use `--border`. Its scroll area is 65vh (320–600px), with sticky date headers and a 24px bottom space for the midnight label. It opens at the active day's first valid interval, or 08:00, with a quarter-hour of space above so the tick clears the header. Column count fits the available width at 140px minimum, capped at seven; below 768px it shows one day. Previous/Next page through selected dates, and changing the active date keeps its page visible.
- Clicking an empty time adds one hour at the nearest quarter-hour, capped at 24:00. Mouse/pen dragging previews a range of at least 15 minutes, confined to its day, and commits once on release. Escape, pointer cancellation or losing window focus discards the preview. Touch taps add an hour; swipes retain normal scrolling. Duplicate or overlapping additions show an inline error without changing intervals. Valid intervals are pale cyan blocks with exact time labels; clicking one focuses its start selector. Invalid/incomplete intervals stay in the editor and retain existing validation.
- Date headers and interval blocks are named buttons. One hourly cell is in the tab order; arrow keys move between hours and selected dates (including across pages), Home/End reach the day's first/last hour, and Enter/Space adds an hour. The existing selectors, Add interval and Remove buttons provide precise editing without dragging. Successful additions announce their date and times; all displayed totals derive from the same draft state.
- A selected day's timeline draws valid intervals on a 00:00–24:00 track, with the exact ranges written below it. The review agenda lists every date, interval and daily total beneath the summary beside the calendar (below it when stacked). Calendar containers at 640px or narrower hide cell-hour labels to avoid collisions; the accessible date labels and selected-day detail retain them. No sample campaign rows are supplied.
- Dates are calendar-date strings; intervals contain integer minutes. All scheduling is Europe/Bucharest wall-clock time. Totals sum valid, non-overlapping intervals as nominal hours (`8 h 15 min`), without timestamp conversions, vehicle multipliers or billing calculations. Invalid intervals are excluded from totals and must be corrected before review.
- Page-local pure helpers in `CampaignPage/campaign.ts` own calendar arithmetic, interval validation and duration formatting. These formatting helpers retain total hours past 24 rather than converting them into elapsed days.

## Formatting data

Use the helpers in `admin/src/lib/format.ts` (shared) and `dashboardData.ts` (dashboard only); don't format inline. `dashboardData.ts` re-exports `formatCount` and `plural`.

| Value | Format | Helper |
| --- | --- | --- |
| Credits | Whole number with a thousands separator and a grey "cr" suffix: `5,780 cr` | `formatCount` |
| Credit changes | Signed, with a true minus sign and a grey "cr": `+1,000 cr`, `−200 cr` | `formatSignedCount` |
| Money | From minor units, in the currency's own decimals, with the code as a grey unit: `1,000.00 EUR` | `money`, `formatMoney` |
| File sizes | Decimal units with a grey unit: B and KB whole (`490 B`, `812 KB`), MB and GB to one decimal (`48.0 MB`). The largest unit that keeps the value under 1,000 | `byteSize`, `byteSizeIn`, `formatByteSize` |
| Upload timestamps | The browser's time zone, the day as `Wed, 4 Nov 2026` and the time as `14:30` | `formatLocalDay`, `formatLocalTime` |
| Car-hours | Always one decimal: `78.0`, `35.6` | `formatHours` (from minutes), `formatHourValue` |
| Rates | Credits per car-hour: `45 cr/car-h`, or a bare number under a header that names the unit | — |
| Time | 24-hour clock: `14:30`; ranges with an en dash: `17:00–20:00` | `formatTime`, `formatWindow` |
| Date | en-GB, short: `Wed 4 Nov`; with the year where the day stands alone: `Wed, 4 Nov 2026` | `formatDay`, `formatLongDay` |
| Waiting time | `2 d 4 h`, `22 h 25 min`, `5 min` | `formatDuration`; the dashboard's `waitingFor` measures to the sample's moment |
| Counts with nouns | Singular or plural: `1 car`, `6 dates`, `132 files` | `plural` |
| Video timecode | Minutes and seconds to the tenth: `0:12.4`, `1:02:03.4` past an hour; ruler labels drop the tenth: `0:05`. Source points in the editor's fields are seconds to the tenth: `12.0` | `formatTimecode` (`VideoEditorPage/edit.ts`) |
| Missing value | A grey em dash, `—` (`.missing`) | — |

## States and accessibility

- **Focus:** a 2px `--focus` outline with a 3px offset on every interactive element. Never remove it.
- **Keyboard:** every action works from the keyboard in reading order. The tabs follow the ARIA tabs pattern, and the scrollable timeline frame is focusable.
- **Names:** icon-only and repeated buttons carry an `aria-label` that names their object ("Review Seara de gală for Teatrul Arcada").
- **Charts:** each timeline bar includes visually hidden text (`.sr-only`) describing the client, the campaign, the window and each part's state.
- **Errors:** they stay in the block that failed, using the existing `request-error` pattern, with a retry. Never use a full-screen banner.
- **Loading:** keep the final layout and labels in place. No shimmer, and nothing shifts when data lands.
- **Contrast:** every text colour reaches 4.5:1 on its surface, as the token tables above show.
- **Motion:** none beyond feedback. Short colour transitions on hover are dropped under `prefers-reduced-motion: reduce`.

## Don'ts

- Gradients on grounds, buttons, cards or text. Glows, glass or backdrop blur.
- Shadows on resting cards.
- Icons in tinted circles or squares, and icon-topped feature cards.
- Sparklines on KPIs, rainbow charts, or more than one hue per chart.
- Zebra striping, filled table header bands, uppercase or letter-spaced labels, or small labels stacked above headings.
- Violet or indigo accents, a cream ground with terracotta, or a dark or saturated sidebar on a light screen.
- Emoji, "Welcome back" greetings, placeholder people or companies, invented vanity figures.
- Monospace outside plates, IDs and code.
- A second primary button on a screen.

## Mobile app

The driver app in `mobile/` reuses the tokens and type above, written out as React Native constants in `mobile/src/lib/theme.ts`. When a token changes, update both files.

- **Theme:** light only (`userInterfaceStyle: "light"`), with white screens. There is no sidebar or sheet: each screen is one column on `--surface`, 16px side padding, at most 560px wide, inside the safe area.
- **Fonts:** IBM Plex Sans 400, 500 and 600, bundled from `@expo-google-fonts/ibm-plex-sans`, so there are no font requests at run time. Each weight is its own family, so styles set `fontFamily` (`fonts.medium`), not `fontWeight`. Plex Mono isn't loaded yet; add it when the app shows plates or IDs.
- **Sizes:** the type scale is the web's (title 22px, section 16px, body and buttons 14px, meta 13px). Two things differ: every tappable element is at least 44pt tall, and input text is 16px so iOS doesn't zoom and fields read at arm's length.
- **Components:** `Button` has the web's primary and secondary looks, with pressed in place of hover and the same disabled fill. Inputs use a 1px `--control-border`, a 6px radius, `--focus` on the border while focused, and `--danger` when invalid. The home screen's empty state is the web's dashed `.empty-state` box.
- **Display tests:** the home screen offers secondary **HDMI test** and **Truck screen video** buttons. Each opens the same controls with its bundled sample ready to prepare; Play remains the primary action. The truck sample is identified as a three-region 2304 × 512 video, separately from the negotiated external-display resolution.
- **Screen calibration and playlist:** Home offers **Playlist HDMI** and **Calibrare ecrane**. `/calibration` lists the current HDMI mode and offered modes, a radio list of test pictures, the panel positions (templates, then a panel radio list with numeric fields and step buttons) and a **Confirmare** section whose primary button stays disabled until the panels picture is showing on the current frame. The playlist puts its transport right under the display status, then **Ecranele dubei** with the calibration state, then the clips. Anything that would look wrong on the truck uses `--danger` text: an unconfirmed calibration, LEDs outside the frame, a changed HDMI mode, and clips not prepared. Test pictures on the truck use saturated blue, green and red panels, white edges, yellow corners and magenta stripes for HDMI pixels no panel should show.
- **Truck-screen editor:** Home offers primary **Ecrane camioane** to every signed-in role. `/screen` keeps the same single-column frame: source buttons and metadata, a **Rezoluție** section (radio rows for 2304 × 512 · Versiunea A and each saved size, a red **Șterge** text button on saved sizes, side-by-side Lățime and Înălțime number fields, a secondary **Adaugă rezoluția** button, then the limits hint or the refusal as an alert), a black preview at the selected size, a 44pt seek control, then three stacked region sections with labeled contain/cover radio choices. Text wraps within each radio row at large sizes. The preview uses the dashboard's exact placement rectangles and thin region outlines; exported files omit the outlines. A full-screen, paginated **Fișiere** picker presents only the existing account's server-visible files and enables MP4 selection. Conversion is the primary action; conversion/upload progress, cancel/retry, save status and **Redă pe HDMI** appear below it. The source, completed result and physical-mapping warning remain explicit. The HDMI handoff waits for Play and returning preserves the editor's result. Browser HDMI controls explain the native-app requirement.
- **Icon and splash:** from `assets/app-icon/`. The iOS icon is flattened onto white because the App Store rejects icons with transparency. Android's adaptive icon uses `android-icon.png` on white, and the splash shows the mark on white.
- **Checking a change:** run `npm run typecheck`, `npm run lint` and `npx expo export` in `mobile/`. Look at the screen on a small phone (375pt wide) and a large one with the keyboard open, and with the largest system text size.

## Presentation site

The public website in `website/` has its own design file, [`website/DESIGN.md`](website/DESIGN.md). It covers the site's layout, type sizes, components and checks. The site reuses the tokens, type faces, buttons, focus ring and data colours above, copied into `website/src/index.css`. When a shared token changes here, update `website/src/index.css` and the token table in `website/DESIGN.md` too.

## Known gaps

These are inconsistencies in the current code, recorded here until someone decides how to resolve them:

- There are two reds: `--danger` `#b42318` (forms, `App.css`) and `--negative` `#c4242a` (data, dashboard).
- Older pages use a 24px `h1`; the dashboard uses 22px. The Users table's headers (13px/500 over a rule) don't match the dashboard tables'.
- `admin/public/favicon.svg` is still Vite's violet bolt, not the brand mark.
- `admin/index.html` still has the title "Users · Camioane App" and a "user management demo" description.
- The Users table's empty row uses the class `empty-state` on a `<td>`, so it picks up the dashed box border meant for blocks.

## Checking a UI change

1. From `admin/`, run `npm run build` and `npm run lint`.
2. Look at the changed screen in a browser at 1440, 768 and 390px wide.
   - Check that the page never scrolls sideways.
   - Check that row-mates end level.
   - Check that every figure matches its copies elsewhere on the screen.
3. Optional: run the tasteskill gate the dashboard was built with:
   ```bash
   node <skill>/scripts/lint.mjs --app src/pages/<Page>
   node <skill>/scripts/inspect.mjs --app <url>
   ```
