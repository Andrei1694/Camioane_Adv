# Design

This file describes the visual system of the public website (`website/`) as it is built. The site shares the admin app's brand, tokens and type. The shared tokens are defined in [`../DESIGN.md`](../DESIGN.md) and copied into `src/index.css`. Everything else here (layout, type sizes, components and patterns) belongs to the website alone. When the code changes a size or a pattern listed here, update this file in the same commit.

The site contains a Romanian landing page for advertisers plus sign-in and read-only account pages. The landing layout follows the Camioane ADS Figma prototype (file `t2oAkHf41txQ1STA5TLoDc`, node `1:65`), adapted to the current content and credits-per-car-hour model. The wide split hero, compact booking summary, horizontal process and closing contact band preserve the admin app's brand. The prototype's packages, market statistics, original copy and empty media placeholder are not site content; the hero uses the existing computed booking graphic. The Romanian copy translates the existing confirmed business rules.

Design direction: `DESIGN_VARIANCE: 5`, `MOTION_INTENSITY: 3`, `VISUAL_DENSITY: 3`. The Romanian translation preserves the layout, light theme, brand assets and existing functionality, with only text-fit adjustments where needed. No extra imagery, dependency or design system is needed.

## Sources of truth

| What | File |
| --- | --- |
| Shared tokens (the source the copies come from) | `../DESIGN.md`, `../admin/src/index.css` |
| Tokens as the site uses them, base styles, link buttons, focus ring, skip link, scroll padding | `src/index.css` |
| Layout: sticky header, hero, split and stacked sections, column grids, example chart, price table, contact band, footer, breakpoints | `src/App.css` |
| Section frame and its two layouts | `src/components/Section.tsx` |
| The mark | `src/components/BrandMark.tsx`, `public/favicon.svg` |
| The pricing example and every figure on the page | `src/lib/pricing.ts` |
| Counts, hours, time windows and plurals | `src/lib/format.ts` |
| Contact address and the `mailto:` link | `src/lib/contact.ts` |
| Fonts | `src/main.tsx` (`@fontsource` imports) |

## Principles

- **One primary action per view.** The landing page starts a conversation through "Planifică o campanie". Login uses "Autentificare"; account recovery uses "Reîncearcă". A verified account uses a secondary sign-out button. Navigation remains secondary.
- **Colour goes on data and the one primary action.** The only colour on the page is the example booking's `--data` bars and the navy primary button. Headers, sections and the footer stay neutral.
- **Surfaces are flat.** The hero, process and contact band use `--frame`; the other sections use `--surface`. Thin rules organize assurances, creative explanations and table rows. Nothing has a shadow.
- **Use consistent Romanian terms:** mașini (cars), ore-mașină (car-hours), credite (credits), intervale (slots), trasee (routes), materiale publicitare (creatives).
- **Data is honest:**
  - Every figure is computed from `src/lib/pricing.ts`. Never type a total by hand.
  - A fact shown in two places is one value in the data: the hero total, the worked formula and the table total all read `exampleSlot.credits`.
  - The example always carries its "nu reprezintă o listă de prețuri" label.
- **Each section answers one question.** The hero answers "what is this, and how is it priced?". The sections then answer what you book, how a campaign runs, what it costs, what we promise, and how creatives reach the screens. The page closes with how to start.

## Brand

- **Name:** Camioane App.
- **Mark:** a car carrying a rooftop LED screen, copied from the admin app as `BrandMark`. It is 28px in the header and the footer, and it is the favicon. The wheels are outlined in `currentColor`, so the parent sets `color` to the ground behind it (`--surface`). The hero doesn't repeat the mark.
- **Colours:**

| Colour | Hex | Use | Contrast on white |
| --- | --- | --- | --- |
| Navy | `#12263A` | The mark, the primary button (`--primary`) | 15.4:1 |
| Cyan | `#00C9E8` | The mark only | 2.0:1: never use it for text or thin marks |
| Data cyan | `#007C92` | The example booking's bars (`--data`) | 4.9:1 |

## Tokens

### Colour (`src/index.css`, on `:root`)

These are copies of the shared tokens. Change a value in `../DESIGN.md` and `../admin/src/index.css` first, then here. The site carries only the tokens it uses: when it needs a status, pill or danger colour, copy that token from `../DESIGN.md` rather than inventing a new one.

| Token | Value | Role on the site |
| --- | --- | --- |
| `--surface` | `#fff` | Page ground, header, buttons |
| `--text` | `#202020` | Primary ink (16.3:1 on white) |
| `--muted` | `#646464` | Leads, list lines, captions, units, nav links (5.9:1 on white, 5.5:1 on `--frame`) |
| `--border` | `#e5e5e5` | Header, hero panel edge, creative row rules, table header rule |
| `--control-border` | `#b8b8b8` | Secondary button edge |
| `--hover` | `#f5f5f5` | Button and nav link hover fill |
| `--frame` | `#f3f6f8` | Hero, process, formula box and contact band: one low-chroma step of the navy |
| `--primary` | `#12263a` | Primary button fill, skip link |
| `--primary-hover` | `#213d58` | Primary button hover |
| `--focus` | `#245bba` | Focus ring |
| `--data` | `#007c92` | Exemplu de rezervare bars |
| `--rule` | `#eef1f3` | Assurance rules, table rows and chart gridlines |

### Layout values (`src/App.css`)

| Value | Size |
| --- | --- |
| Content column | At most 1312px, with 64px gutters at 1280px and above, 32px at 768-1279px, 16px below 768px |
| Header | 72px tall (64px under 768px) |
| Section padding | 80px top and bottom (56px under 768px) |
| Booking summary padding | 48px top and bottom (40px under 768px) |
| Contact band padding | 56px top and bottom (40px under 768px) |
| Hero padding | 80px (40px top, 48px bottom under 768px) |
| Page minimum width | 280px (`body`) |

## Type

- **Face:** IBM Plex Sans 400, 500 and 600, self-hosted through `@fontsource`, so there are no third-party font requests. The site doesn't load Plex Mono, because nothing on the page is a plate or an ID.
- **Scale:**

| Role | Size | Weight |
| --- | --- | --- |
| Hero title (`h1`) | 48px (40px under 1280px, 32px under 768px), line height 1.15, tracking −0.01em, balanced | 600 |
| Section title (`h2`) | 32px (24px under 768px), line height 1.2, tracking −0.01em, balanced | 600 |
| Example total | 28px, tracking −0.01em, with a 16px grey "cr" | 400 |
| Lead under a title | 18px, `--muted`, line height 1.6 (16px in the contact band) | 400 |
| Brand name | 18px in the header, 16px in the footer | 600 |
| Body, buttons, nav links, table cells | 16px, line height 1.6 | 400 / 500 |
| List titles (`h3`) and booking terms | 18px, line height 1.6 | 600 |
| Process numbers | 24px, line height 1.2, tabular, `--muted` | 600 |
| Worked formula figures | 20px (18px under 768px) | 400 |
| Table caption, table note, footer, contact status | 14px, `--muted` | 400 |
| Example meta line, table headers | 13px, `--muted` | 400 |
| Chart labels, hour ticks, rates over the bars, example caption | 12px | 400 / 500 |

- Nothing goes below 12px.
- Every number uses tabular figures (`.num`).
- Use sentence case everywhere: no uppercase or letter-spaced labels.
- Units are a grey suffix inside the same element: `80` + `<span class="unit"> cr</span>`.
- Titles use `text-wrap: balance`. Leads and grey list lines use `text-wrap: pretty`, so a paragraph doesn't end on one word.

## Layout

- **Frame:** no sidebar or sheet. A white page under a sticky header, with pale hero, process and contact bands. Sections are separated by space or a change of tone, rather than a rule across every boundary.
- **Sticky header:** solid `--surface` with a 1px `--border` rule underneath, and no shadow or blur. `html` has a matching `scroll-padding-top` (72px, 64px under 768px), so every anchor jump lands its heading below the header. The skip link (`z-index: 20`) sits above the header (`z-index: 10`). If the header's height changes, change the scroll padding with it.
- **Section layouts** (`Section`'s `layout` prop):
  - **Split** (the default): the contact heading and lead on the left, email/copy controls on the right, in a 1.2:0.8 ratio with 64px between them (40px under 1280px). Under 1024px they stack, 24px apart.
  - **Stacked:** the heading and its lead on top (at most 40em wide), then content across the whole column, 40px below (32px under 768px). Use it for lists that read side by side.
- **Page order:**

| Section | Anchor | Layout | Content |
| --- | --- | --- | --- |
| Hero | `#top` | Own grid | Title, lead, buttons; the example booking panel |
| Ce rezervi | `#booking` | Stacked, compact | Six terms in three columns and two rows |
| Cum se desfășoară o campanie | `#how-it-works` | Stacked, pale | Seven numbered steps, four on the first row and three on the second |
| Tarife în credite | `#pricing` | Stacked | Full-width formula band, example table and note |
| Totul sau nimic | `#confirmation` | Stacked | Four points, 2 × 2 |
| Materialele tale publicitare pe ecrane | `#content` | Stacked | Three full-width separated rows |
| Planifică prima ta campanie | `#contact` | Split, `section-closing` | Introductory copy beside the contact controls |

- **Breakpoints (viewport):**

| Width | Change |
| --- | --- |
| ≤ 1279px | Gutters narrow to 32px, hero and split gaps to 40px, the hero title to 40px and booking graphic padding to 24px. |
| ≤ 1023px | Hero and contact stack. The hero panel takes the column's full width without a minimum height. Booking and process grids become two columns. The last process step spans both columns, capped at 65ch. Contact controls align left. |
| ≤ 767px | Gutters narrow to 16px and the header to 64px. Header navigation collapses to Contact. Titles shrink (h1 32px, h2 24px), general section padding becomes 56px and booking/contact padding becomes 40px. Content grids become one column with 24px gaps. |

- The page never scrolls sideways. A wide table may scroll inside its own frame (`.table-frame`).

## Surfaces and radii

- **Grounds:** the page and booking graphic are `--surface`. Hero, process, formula and contact use `--frame`, one step of tone. There are no other fills.
- **Shadow:** none.
- **Radius scale:**

| Radius | Used on |
| --- | --- |
| 10px | Hero panel |
| 8px | Formula box |
| 6px | Buttons, nav links, skip link |
| 4px | Chart bars |

## Components

### Buttons (`src/index.css`)

| Kind | Class | Look | Use |
| --- | --- | --- | --- |
| Primary | `.button.button-primary` | Navy fill, white label | "Planifică o campanie" in the hero. One per page. |
| Secondary | `.button` | White, 1px `--control-border` | "Cum se calculează costul", the header's Contact, "Scrie-ne", "Copiază adresa" |
| Text link | `.text-link` | Ink, underlined 3px below | "Contactează-ne" in the pricing note |

- Buttons are 44px tall with 20px of side padding and 16px/500 labels, and they don't wrap.
- Most buttons are links. A `<button class="button">` ("Copiază adresa") inherits the same font and weight.
- Hover changes the fill (`--hover`, or `--primary-hover` on the primary) over 120ms. Pressing a button translates it down 1px over 120ms. Reduced motion removes transitions and the pressed translation.

### Header and navigation (`App.tsx`)

- The brand (the mark and "Camioane App") on the left links to `#top` on the hero. Keep that anchor on the non-sticky hero, not the sticky header, so the link always returns to the start of the page.
- On the right are the section links "Ce rezervi", "Cum funcționează" and "Tarife": grey 16px/500, 44px tall, 12px of side padding and a 6px radius. They get the `--hover` fill and ink on hover. Then come Contact and "Contul meu", both secondary buttons.
- Below 1024px the section links hide; Contact and "Contul meu" remain. Below 480px the header shows only the brand mark, retaining its accessible name, and button padding narrows to 12px. The header stays 72px tall, or 64px below 768px.
- Each section's `id` must match a link's `href`.
- “Demo Map Hero” links to `/demo-map-hero` in the landing header at 1280px and
  above; the shared footer keeps the link available at every width.

### Hero (`sections/Hero.tsx`)

- Two equal columns, 64px apart (40px under 1280px), centred against each other. Below 1024px they stack with a 32px gap.
- The text: the title (at most 14em wide), then the lead (18px grey, at most 34em, 20px below), then "Planifică o campanie" (primary) and "Cum se calculează costul" (secondary), 32px below with 12px between them.
- The panel: a white surface, a 1px `--border` edge and a 10px radius, holding only the example booking. A 360px minimum height gives the chart the reference's generous media area; below 1024px it sizes to its content.

### Exemplu de rezervare (`sections/ExampleBooking.tsx`)

- A small timeline of the pricing example, every part of it derived from `exampleSlot`. It has 32px of padding (24px below 1280px; 20px vertically and 16px horizontally on phones).
- **Title row:** "Exemplu de rezervare" (16px/600) over a grey 13px meta line ("2 mașini · 16:30–18:00 · 3,0 ore-mașină"). The total sits on the right at 28px with a grey "cr".
- **Chart:** 32px below the title row, with rows 8px apart. Each row has a 64px label column (12px grey) so Romanian labels such as "Mașina 1" stay on one line, and a track.
  - The axis runs from the hour the slot starts in to 30 minutes past the hour it ends in. Hour ticks are 12px grey and centred on their hour (`16:00`).
  - The "Tarif" row centres each band's rate (12px/500) over that band.
  - Each car is a row of 24px solid `--data` bars, one per rate band, with a 4px radius. Where the rate changes, a 2px seam splits them.
  - Gridlines are 1px `--rule` at each hour, extending 4px above and below each track.
- **Caption:** 12px grey, 24px below: "Tarife în credite pe oră-mașină. Valorile ilustrează calculul și nu reprezintă o listă de prețuri."
- The chart is `aria-hidden`. A visually hidden sentence describes it in full ("2 mașini pe un traseu, 16:30–17:00 la 20 de credite pe oră-mașină, apoi 17:00–18:00 la 30 de credite pe oră-mașină.").

### Lists (`sections/Booking.tsx`, `HowItWorks.tsx`, `Confirmation.tsx`, `Content.tsx`)

- **Terms** ("Ce rezervi"): a definition list in a three-column grid, without item borders. Each term is 18px/600 over its grey explanation. The section header is 32px above the grid.
- **Steps** ("Cum se desfășoară o campanie"): one ordered list, using a 12-column grid. The first four items each span three columns; the last three each span four. Gaps are 40px vertically and 32px horizontally. Each item has its 24px grey, tabular number (01-07) above its 18px title, 12px apart (8px on phones). The explanation follows 4px below. No cards or row rules.
- **Points** ("Totul sau nimic", "Materialele tale publicitare pe ecrane"): an 18px/600 `h3` over a grey explanation, 4px apart.
- **Column grids** (`.grid-2`, `.grid-3`): gaps are 32px down and 40px across (24px in one column). Only assurance items open with a 1px `--rule` line and 20px of space.
- **Creative rows** (`.content-points`): a single column with 24px vertical padding and a bottom `--border` rule per item. The first row has no top padding; explanation text is capped at 65ch.
- No icons, cards, fills or numbered circles.

### Pricing (`sections/Pricing.tsx`)

- **Formula box:** full-width `--frame` band with an 8px radius, 24px × 28px of padding (20px × 16px on phones), and lines 12px apart:
  1. **Costul unui interval** = numărul de mașini × suma (orelor din fiecare segment tarifar × tariful segmentului)
  2. A grey "Pentru exemplul de mai jos:" followed, in ink, by the example worked through: "2 × (0,5 h × 20 + 1,0 h × 30) = 80 cr". It is built from `exampleSlot`, and no band's term ever wraps inside itself.
  3. **Costul campaniei** = suma costurilor tuturor intervalelor, pentru toate datele
- **Table** (`.price-table`), 32px below:
  - A caption names the example: 14px grey, above the table.
  - Headers are 13px grey, regular weight and sentence case, over a 1px `--border` rule, with no fill band.
  - Rows have 16px vertical and 20px horizontal cell padding (8px horizontally on phones) and 1px `--rule` lines, and aren't striped. Header labels can wrap to keep the table narrow.
  - The rate band is the row header. Hours, rate, cars and credits are right-aligned in tabular figures, and credits carry a grey "cr".
  - The total row is 600 weight with no rule under it.
- **Note:** 14px grey, 16px below: "Tarifele din exemplu ilustrează calculul și nu reprezintă o listă de prețuri. Contactează-ne pentru tarifele traseelor tale."

### Contact band (`sections/Contact.tsx`)

- The last section sits on `--frame`, a step of tone that closes the page. Copy and controls sit side by side on desktop and stack below 1024px.
- Its actions use a wrapping flex row with 12px gaps. The address takes its own line above the buttons at all widths; it is not focusable, so the tab order stays unchanged. The controls and status align right on desktop and left below 1024px:
  - "Scrie-ne": a secondary button linking to `mailto:` with the subject "Campanie publicitară".
  - The address, in ink at 500 weight, which may break anywhere so it never overflows.
  - "Copiază adresa": a secondary `<button>` for visitors without a mail app. It is hidden where the browser has no clipboard API.
- A grey 14px `role="status"` line, 12px below, reports "Adresa a fost copiată." or "Adresa nu a putut fi copiată. Selecteaz-o și copiaz-o manual." It takes no space while empty.

### Footer (`components/SiteFooter.tsx`)

- 24px of padding on the page surface, 14px grey: the brand (16px) on the left, and "© {year} Camioane App · Publicitate pe mașini cu ecrane LED" on the right. The two wrap with gaps of 8px down and 24px across.
- The year is read once when the page loads.

The shared footer also has a “Demo Map Hero” text link with a 44px minimum
touch target, positioned between the brand and copyright text and wrapping
with the existing footer layout.

### Sign-in and account (`components/AccountLayout.css`)

- `/login` uses a single-column form, at most 448px wide. `/account` uses a
  640px-wide content column. Both use 80px vertical padding, 48px below 768px,
  and a full-height layout that places the shared footer after the main content.
- Account headings are 32px/600 (28px below 768px), with 1.2 line height and
  −0.01em tracking. The heading receives focus on page entry; validation instead
  focuses the first invalid input. Body text stays 16px.
- Forms use 24px between fields and 8px between labels and controls. Inputs have
  a 44px minimum height, 12px horizontal padding, a 6px radius and the existing
  control-border/focus tokens. Invalid controls use a 2px ink border plus a
  linked, announced explanation; no new color token is needed.
- Pending requests disable the form and change the submit label. Notices use
  `--frame`, a 3px navy left rule and 16px padding. Authentication errors and
  unavailable-service feedback are Romanian; no configuration names appear in
  visitor-facing text.
- Account details use a definition list with 120px labels, a 24px column gap,
  20px row padding and thin border rules. Below 768px, labels sit above values
  with a 4px gap. Long email addresses wrap; missing name/phone values show
  “Necompletat”. All active roles use this same read-only view.
- Contact and account links remain available in the header. The account pages
  share `Brand` and `SiteFooter` with the landing page; native landing anchors
  remain unchanged. There are no avatar controls or profile-editing fields.

### Demo Map Hero (`pages/DemoMapHeroPage/DemoMapHeroPage.tsx`)

- `/demo-map-hero` is intentionally completely blank, with the existing white
  page background and browser title “Demo Map Hero · Camioane App”.
- It renders no header, footer, map, text or controls. This page is independent
  of the landing sections and account layout.

## Formatting data

Use the helpers in `src/lib/format.ts`, with `ro-RO` number and plural rules; don't format inline. The admin app keeps its own locale. `plural(count, one, many)` requires explicit singular and plural forms and inserts `de` for integer counts in the Romanian `other` category.

| Value | Format | Helper |
| --- | --- | --- |
| Credits | Whole number with a Romanian thousands separator (`1.000`) and a grey "cr" suffix: `80 cr` | `formatCount` |
| Hours and car-hours | Always one decimal with a comma: `0,5`, `3,0` | `formatHours` |
| Rates | A bare number under a header or caption that names the unit ("Tarif (cr/oră-mașină)", "Tarife în credite pe oră-mașină") | `formatCount` |
| Time | 24-hour clock: `16:30`; ranges with an en dash: `16:30–18:00` | `formatWindow` |
| Counts with nouns | Romanian noun forms: `1 mașină`, `2 mașini`, `20 de mașini` | `plural` |
| Separators | A middle dot between parts of a meta line: `2 mașini · 16:30–18:00 · 3,0 ore-mașină` | — |

## Content

- Romanian only, with correct diacritics and a friendly, direct tone. Keep `Camioane App` and existing anchor IDs unchanged. The page uses `lang="ro"`, Romanian title/description metadata, and the email subject "Campanie publicitară". There is no language switcher.
- The copy comes from `../BUSINESS_PLAN.md`, confirmed rules only. Things the plan lists as still unknown (cities, fleet size, real rates, the credit price, cancellation terms) don't appear.
- There are no invented clients, testimonials, logos, vanity figures, stock photos or placeholder people.
- Lists of terms, steps and points sit in arrays at the top of their section's file. Titles and leads are written inline.
- The landing page's primary call to action remains the `mailto:` link built from `VITE_CONTACT_EMAIL`. The separate login form uses the existing authentication endpoint; do not add registration or lead capture without backend support.

## States and accessibility

- **Landmarks:** a skip link to `#main`, then `header` with `nav aria-label="Secțiuni"`, then `main`, then `footer`. Every section is a `section` with `aria-labelledby` pointing at its heading.
- **Focus:** a 2px `--focus` outline with a 3px offset on every interactive element. Never remove it. The skip link slides in on focus, above the sticky header.
- **Keyboard:** every control works in reading order. Links and buttons have 88px top scroll margin and 16px bottom scroll margin to keep focus clear of the sticky header.
- **Charts:** the example chart is hidden from assistive technology, and its visually hidden sentence states the same facts.
- **Status:** the copy outcome is announced through `role="status"`.
- **Touch:** buttons and nav links are at least 44px tall.
- **Contrast:** every text colour reaches 4.5:1 on its ground (see the tokens table).
- **Theme:** light only (`color-scheme: light`).
- **Motion:** 120ms button hover transitions and a 1px pressed translation, both disabled under `prefers-reduced-motion: reduce`. Anchor jumps are instant, not smooth-scrolled.

## Don'ts

- More than one primary button in a view.
- Lead capture, registration, chat widgets or unsupported API features. Authentication and read-only account verification are the only account features.
- Typing a figure by hand, or showing the pricing example without its "nu reprezintă o listă de prețuri" label.
- Invented cities, fleet sizes, prices, clients, testimonials, logos or vanity figures. Stock photos or placeholder people.
- Gradients, glows, glass or backdrop blur. Shadows, including on the sticky header.
- Icons in tinted circles or squares, icon-topped feature cards, or cards around list items.
- Uppercase or letter-spaced labels, or small labels stacked above headings.
- Violet or indigo accents, or a dark or saturated band. The page's only tone step is `--frame`.
- Emoji, and monospace text.
- Colour on anything but the example data and the primary button.

## Narrow tables

- Table headers wrap; the table frame retains its own horizontal overflow as a fallback at very narrow widths. It must never make the page scroll sideways.

## Checking a change

1. From `website/`, run `npm test`, `npm run lint` and `VITE_CONTACT_EMAIL=you@example.com npm run build`. Existing tests cover the landing page and public API client; do not add or modify tests unless requested.
2. Look at the page in a browser at 1440, 1024, 768 and 390px wide. Compare the desktop composition to the Figma reference while preserving this site's content.
   - Check that the page never scrolls sideways.
   - Check that there is exactly one `.button-primary`, and that the calls to action are `mailto:` links.
   - Check that each header link and "Cum se calculează costul" lands its heading below the sticky header.
   - Check that every figure matches its copies: the hero total, the worked formula and the table total.
   - Tab through the page and check that the focus ring shows on every control, with nothing hidden under the header.
   - Check the clipboard success/failure feedback, table header wrapping and reduced-motion styles.
   - Run Lighthouse against the production build for accessibility and performance.
   - Check login/account at 1440, 768 and 390px: form keyboard access, validation,
     pending/error feedback, account fields, sign-out and no horizontal overflow.
     The landing page has one primary button; a verified account needs none.
3. When a token, size or pattern changes, update this file in the same commit. When a shared token changes, update `../DESIGN.md` and `../admin/src/index.css` too.

## Landing wireframe (December 2026)

The landing uses scoped `wf-` classes in `src/LandingWireframe.css`; existing account styles and shared tokens are preserved. Desktop gutters are 60px, tablet 32px, mobile 16px. Hero and route panels use two columns, package cards three; all stack below 768px. Neutral white/gray surfaces and black CTA buttons follow the supplied wireframe. Anchor scrolling and SVG van motion respect reduced-motion preferences; animation can be paused. Route buttons switch illustrative SVG paths and descriptions, not real operator itineraries.

`src/i18n/` contains typed RO/EN dictionaries and a landing language context. Romanian is the default; the switch updates landing copy and document language. Authentication pages retain their existing Romanian copy. Campaign CTAs currently lead to the existing account route; no registration, promotion, pricing or campaign backend behavior is implemented. How-it-works and FAQ are explicit pending-content sections until their wireframes are supplied.

### Process, FAQ and footer continuation

The process section uses a semantic four-item ordered list (four desktop columns, two tablet, one mobile). FAQ answers remain visible in separated definition-list rows. The closing band has one campaign CTA followed by brand text on the left and four information links on the right, wrapping on narrow screens. RO/EN dictionaries contain all supplied copy, including the prototype's Stripe/payment and credit promises; these do not add payment functionality. Contact, terms, privacy and cookies routes are placeholder pages with headings and pending-content messages, not approved legal policies. Caddy explicitly serves these four routes and their trailing-slash variants; unknown routes retain 404 behavior. These sections replace the earlier pending-content sections.

### New campaign calculator

`/campanie-noua` implements Start calculator step 1 with shared RO/EN context, native datetime-local input plus a localized 24-hour date summary, budget number/range inputs, duration choices and a native modal dialog reusing the landing SVG route component. Anonymous users see no claim that this is their first campaign because campaign history is unavailable. Initial budget is 50 lei; the range explicitly starts at 51 up to 10000, while manual entry also accepts the 50 lei initial budget. Custom duration is 21–180 seconds. Demonstration pricing is 0.05 lei/second per playback, total playbacks round down, and the agreed mock daily capacity is 340 playback-seconds/day. Operating days round up and daily averages round up; dates count consecutive mock operating days, not actual capacity or guaranteed scheduling. No credit eligibility or payment due is asserted without verified account data. Continue opens only a pending step 2 screen, keeping draft state in page memory; refresh discards it. No registration, email, uploads, Stripe or campaign submission is performed. Main free-campaign CTA links open this calculator; other package flows remain unchanged. Desktop uses a side action column, mobile a single column. Caddy includes the exact new page and trailing-slash URL.

### Campaign account step wireframe

Step 2 is a separate `AccountStep` component with typed choice/login/register/verify/material states, shared RO/EN dictionaries and inline SVG provider icons. Email validation reuses the existing account helper; passwords remain component memory only, use the existing 12–128-character validation and clear when changing modes. No credentials are persisted, logged or sent. All authentication, OAuth, reset, resend and verification actions in this wireframe are explicitly demonstrations: the backend lacks registration, verification, reset and OAuth endpoints. The existing actual login page remains unchanged. A visible prototype notice accompanies the confirmation text, making clear that no email is sent. The confirmation button moves only to a pending step 3 screen; it does not mark any real account verified. Terms/privacy open separately to preserve the current calculator state. Back to calculator retains the parent's in-memory budget, route, duration and start date; page reload still discards the draft. No server save or cross-window email-return flow exists yet. The narrow account-step form follows the supplied phone layout, with stacked white controls, neutral gray panels and one bottom CTA.

### Campaign material step

Step 3 reads a single local MP4 (maximum 100 MiB, 180 seconds) in 1 MiB slices. Progress represents local bytes read, not an HTTP upload. Native video metadata supplies duration rounded upward; the Start calculator reuses the unchanged budget and demonstration capacity. Cancellation, replacement and unmount invalidate async jobs and release metadata readers/object URLs. The next step is only a pending campaign-confirmation view. No uploads or server processing occur because the wizard's account step is simulated and the current file endpoint is a single authenticated multipart request, not resumable chunks. The missing PDF guide displays a pending message. Only the single-video flow requested in prose is implemented.

The 3D iframe is a vendored standalone build from `C:/laragon/www/reclamecamioane/dist`, supplied by the user, copied to `public/truck-preview/` with its GLB model. React/Three libraries are included in that standalone bundle; package manifests and lockfiles are unchanged. `bridge.js` is a same-origin adapter restricted to the parent window, feeds the selected File through the existing input and starts the supplied preview. `embed.css` isolates layout, and remote font imports were removed from the copied stylesheet. The Laragon source was not modified. Rebuilding the standalone preview requires replacing the copied build and checking the adapter's input/button selectors. The third-party minified asset is excluded from lint, while the adapter remains checked. Video texture adaptation uses the supplied canvas compositor, not production encoding. The iframe has local rotation/play controls and a separate native video control below it. Browser/WebGL/device playback still requires visual verification.

Material metadata follow-up: the earlier 180-second local-video limit was removed; 21–180 seconds is only the calculator's custom estimate range, not a supplied upload requirement. Local preview retains the 100 MiB file limit. Metadata loading now explicitly starts via load(), allows 30 seconds, and distinguishes metadata/codec failures, timeouts and local read failures. Actual duration is still rounded upward for pricing. Lint and build pass; the user's failing source video has not been supplied, so reproduction remains pending.

Preview layout correction: repaired the malformed font-import removal in the copied CSS, explicitly constrained iframe overflow and scene sizing, styled 3D view/play controls and hid its internal texture-source video. Removed the separate parent video player so only the truck's screens display the creative. These changes do not alter the supplied animation's rendering or the Laragon project.

### Campaign confirmation step

Step 4 (`ConfirmationStep`) displays the confirmed video's rounded duration, selected full route, original budget, recalculated playback count and localized start/completion dates. Campaign name is required, whitespace-only values are rejected, and the placeholder is not submitted as a default value. Name state lives in the material-step parent and survives back navigation from the pending billing screen and preview. Checkout credit remains explicitly simulated: min(50 lei, budget), with amount due computed in integer minor units, never an assertion of verified account eligibility. Review/checkout copy is supplied wireframe text, not an implemented payment or review workflow. Continue opens only the pending step 5 billing view; no campaign is created or payment performed. Existing material and calculator data remain in memory until navigation out of the wizard or refresh.

### Billing step wireframe

Step 5 (`BillingStep`) offers individual/company selection and separate in-memory drafts for both types so switching preserves values. Email is prefilled from the wizard account step and remains editable. Individual fields: full name, billing address, documents email and phone. Company fields: company name, CUI, billing address and documents email. Labels, placeholders, errors and notices are RO/EN. Validation reuses the website email helper, requires nonempty name/address, checks phone syntax (7–15 digits, optional leading + and formatting separators) and aligns CUI syntax with the existing backend format (optional RO, 2–10 digits, nonzero start). This syntax validation does not establish company identity or a valid fiscal checksum. CUI lookup is explicitly pending, with manual entry; no external API, credential or backend schema is added. Existing backend billing supports company data only; individual persistence is not invented. The supplied future-saving copy is paired with an explicit prototype notice: data stays in page memory, without account persistence. Save opens a pending step 6 view; returning retains fields. Drafts are held by confirmation step and survive billing back-navigation, but refreshing or leaving the relevant wizard parents discards them. No billing write or payment occurs.

### Billing and payment wireframe

`PaymentStep` follows the billing form. The billing summary uses the selected type and entered name/company, address, email, CUI or phone; Edit returns to the same populated form held in the existing confirmation parent. `checkout.ts` now centralizes the mock 50 lei initial credit calculation for both confirmation and payment, using integer minor units. Fully covered budgets display no-card copy; a remaining amount displays disabled illustrative card/expiry/security fields, explicitly not Stripe Elements or real card entry. The final CTA uses applied credit when fully covered and the remaining amount otherwise. It opens only a simulated confirmation placeholder, makes no request and never charges a card or submits a real campaign. All new text is RO/EN. Credit eligibility, Stripe and real confirmation/status remain future backend integrations. The user called this screen step 7; it occupies the billing/payment position after billing details in the existing seven-stage wizard.

### Final campaign status wireframe

`CampaignStatusStep` replaces the payment confirmation placeholder with the supplied under-review layout: purchase confirmation, numbered review checklist, campaign/payment status, credit-return copy and View campaigns CTA. Text is RO/EN; product is passed explicitly as Start for the currently implemented Start calculator (the component also accepts Plus for its future flow). A visible notice states these statuses are simulated; no submission or payment is claimed as an actual backend result. The CTA links to the existing `/account` route, which redirects unauthenticated visitors to the real login page. There is no advertiser campaign list/tab yet; the explanatory note makes that limitation explicit without changing account/auth behavior. Back returns to the payment screen with its billing state intact.

### Shared website header

`SiteHeader` is rendered once by the root router layout on every website route, including login/account, information pages, demo-map-hero, not-found and all campaign wizard screens. This explicit all-pages request supersedes the earlier empty-page rule for the demo route's header only; its page content remains empty. A single root LanguageProvider replaces per-page providers so header and wizard languages remain in sync. Router links navigate to the home section hashes or login without resetting language state. Campaign back controls remain below the shared header, without duplicate language selectors. Authentication/account content remains Romanian. Shared header does not extend to the separate admin package or the embedded 3D iframe. Tablet/mobile scroll offset accounts for the wrapped header.

Calculator layout correction: step 1 now keeps its full-width Continue button below the calculator at desktop widths too; the former desktop side-action column and sticky positioning were removed.

### Premium request page

`/premium` (document title Premium) is linked from the Premium card's Request a quote button and rendered under the shared site header. The RO/EN narrow form follows the supplied wireframe: campaign name, native radio choices styled as moving/stationary buttons, desired zone/route, a free-text date/time window matching the supplied placeholder, campaign requirements textarea, phone/WhatsApp and email. Text is required, length-bounded, email uses the existing helper and phone checks 7–15 digits with optional leading + and formatting separators. Date/window remains free text for a custom quote, without claiming verified availability. Submit performs client validation and shows an explicit local-demo result; there is no Premium request API, outbound email, account persistence or reservation. Values remain editable after the result, and language switching preserves them. Caddy explicitly serves /premium and /premium/; package dependencies are unchanged.

### Plus campaign flow

`/campanie-plus` provides a separate first-step calculator and then reuses the full Start wizard. `campaign.ts` carries an explicit Start/Plus product plus optional targeting/window/days. Shared estimate helpers price Plus at 0.10 lei per second per playback (1 leu/10s), retaining the requested day count after real video metadata is read. Start retains its previous 0.05 lei/second and mock capacity-driven completion. Plus defaults to 300 lei, 10 seconds, three days (300 total, 100/day); range is 51–10000 lei and days 1–365. Custom duration is 21–180 seconds for estimation only. The day control decrements/increments with localized singular/plural. Segment uses demonstrative central-segment selections for either route, full hours 08:00–22:00; time-window mode uses complete routes and editable native time controls defaulting to 17:00–20:00. Future date and ordered time windows within mock operating hours are validated. No real segment catalog or capacity check is claimed.

Product identity is propagated through account, material estimates, confirmation route/window/day summary, billing labels, checkout and final status; no Plus purchase is labelled Start. Existing 50 lei credit eligibility remains explicitly simulated. Landing Configure Start/Plus links now target the corresponding calculators; Premium remains its quote route. Browser checks confirmed default metrics, 20-second recalculation, day increment, target-window switching and continuation into the shared Plus-labelled account step. Build/lint pass. Backend, dependencies, migrations and production are unchanged.

### Account integration and budget range sizing

The budget range now has a 6px track and 24px thumb (20% larger than the explicit 5px/20px baseline), with consistent WebKit/Firefox rules in Start and Plus. AccountStep replaces its simulated login/register/verify progression with real login/USER registration and a session-bound `/users/me` query. Existing valid website sessions go directly to materials, and new accounts do not use email verification yet, as requested. Passwords remain transient and are cleared after sign-in. Registration responses share the existing runtime decoder. The root wizard Outlet keeps a stable key on session changes so signing in does not discard calculator data; the account gate invalidates private content on sign-out and session revision. No account data is trusted merely because a token exists. Google/Apple/reset remain unavailable. Existing backend schema is reused, without migration. Later upload, checkout and campaign submission remain separate work; this change does not make those simulated steps real.

### Multiple persisted billing addresses

The account now owns an array of typed profiles in the common BillingProfile table,
not one slot per type. BillingStep queries revision/user-scoped Query keys, lists
saved addresses with name and address, and offers new individual/company entries.
Editing preserves profile ID/version; adding an entry or saving a copy generates
a separate profile. Successful saves update the profile cache and advance to
payment with normalized saved fields. A stale-version error preserves typed input
until explicit Reload replaces it. Save-pending controls prevent repeated writes.
Account lists every saved address. The existing admin editor remains a compatible
single-company editor linked to its designated profile; it does not manage the
full collection yet. Additive migration backfills company records and preserves
the old compatibility table. Backend authorization is owner-or-active-admin and
runs inside serializable transactions. Billing preferences are not invoice
snapshots. No source dependency or authentication contract was changed by billing.

Local verification: additive migration applied to guarded camioane_local; real API
checks created/read two personal and two company addresses, updated one with version
checking, rejected another owner's access and invalid mixed fields, and verified
legacy company-editor synchronization without altering the other profiles. All
runtime-check accounts were cleaned up. Website lint/build and backend typecheck
pass. The website's six pre-existing landing tests remain incompatible; an existing
backend test asserting registration is disabled now fails because USER registration
was enabled at the user's request. Tests were not rewritten.


## Current persisted wizard behavior

This update supersedes the earlier wireframe-only descriptions above. Account,
billing, upload, checkout and status views call the real authenticated API. Upload
progress measures HTTP transfer; after 100% a server validation message remains
until ffprobe completes. The saved video ID follows the shared Start/Plus wizard.
Final confirmation creates a server request with an immutable billing snapshot
and real per-account promotional-credit allocation. Covered requests show review;
unpaid balances show payment pending, with no fake Stripe controls or success.
Account and admin lists expose the saved original video through authenticated
fetch and temporary object URLs. Pricing and promotional totals are rechecked
server-side; route capacity and truck adaptation remain demonstrations. Drafts
before submission remain in memory. All new visitor text supports RO and EN.


## Campaign progress and revisiting stages

Start and Plus share `CampaignFlowProvider`, the `CampaignWizard` controller and
an in-memory draft scoped to the current wizard route. Calculator input state
remains mounted in its parent; creative, billing, campaign name, completion flags
and the final response live in the provider. Step components render independently
instead of nesting the next step. The provider owns and revokes the creative URL.

A full-width bordered track contains seven equal clickable stages: Calculator,
Account, Creative, Summary, Billing, Payment, Confirmation (RO/EN). Completed
contiguous stages have black backgrounds and white labels/checkmarks; the current
stage is marked with aria-current and an inset underline. Future unavailable
stages are disabled. The track uses 32px buttons with an 8px radius. Each stage is a single line,
for example `1. Calculator ✓`, retaining its number after completion. The visible
step/percentage caption is removed; accessible current/completed states remain.
Below 900px the track scrolls horizontally rather than shrinking or wrapping
labels; changing the current stage brings it into view without scrolling the page.
A single Back control appears above it across the flow. Keyboard focus moves to
the new page heading; the progress is announced through an accessible status.

Previously completed stages remain reachable, including forward navigation.
Calculator changes invalidate its completion and summary/payment confirmation;
creative replacement invalidates creative/summary/payment, and billing/name edits
invalidate their dependent confirmations. Existing field values remain intact.
Authentication is rechecked through `/users/me` before private steps render.
Returning to an already completed account stage shows the signed-in email;
newly validated accounts advance automatically to creative upload. A different
account clears the prior private draft. Passwords remain step-local only.

Navigation is disabled during uploads, authentication, billing save and final
submission. An uncertain final request retains its exact idempotency payload in
the shared draft and locks editing until a retry resolves it. After successful
submission the track reaches 100%; earlier stages display saved read-only
snapshots and forward/back never resubmits or consumes promotional credit again.
Draft retention applies while this wizard is open, including switching languages;
refresh, route exit or closing the page still discards an unsubmitted draft.
No database draft model or new backend endpoint is introduced.


## Native control appearance on iOS

Website buttons define their default colour explicitly in `src/index.css` and
reset native button appearance, avoiding Safari's blue label default. Component
colours still override this default, including white labels on black buttons.
WebKit text fill follows currentColor. Select labels also have explicit colour,
while their native picker appearance remains available.

Campaign date/time/datetime-local inputs have explicit 48px border-box height,
16px text and 24px line height. WebKit's internal date-and-time-value box also
gets 24px height/line height, so empty and populated controls cannot collapse.
The native picker and stored input values are unchanged. Related engine issues:
[collapsed date values](https://bugs.webkit.org/show_bug.cgi?id=198959) and
[temporal-value alignment](https://bugs.webkit.org/show_bug.cgi?id=139848).
These styles must still be checked on the actual iPhone; desktop viewport
resizing does not reproduce the device's native picker or WebKit rendering.


### Unvisited stages and rounded interaction outlines

The progress track has a transparent base instead of a grey fill. Stages that
are neither current nor complete use muted #969da6 text; unavailable stages also
use 55% label opacity. Current and completed stages retain their normal contrast,
even when temporarily disabled during a request. Dividers use #e8eaed. The first
and last segments have 7px inner corner radii inside the track's 8px outline;
buttons inherit these radii so inset hover/focus outlines follow the clipped
outer corners. Middle segments keep square edges in the continuous timeline.


## Embedded video readiness and iPhone playback

`MaterialStep` sends a request ID with the selected MP4 to `truck-preview/bridge.js`
and handles authenticated same-origin/source ready/status messages. Loading,
blocked, unsupported, failure and decoded playback states have RO/EN text. The
confirmation button is disabled until this creative reaches playing or paused;
loading for 20 seconds without a status offers preview reload. Reload preserves
the uploaded file and all calculator data.

The bridge waits for the renderer's input and actual selection label instead of
a fixed 100ms delay. Per-request normalization gives the internal File an MP4 MIME
and unique name without changing bytes; the original filename remains visible
only in the parent. Duplicate request IDs update language/status without resetting
playback. The renderer's play/pause handler remains the source of its control label.
Autoplay uses the silent optimized copy, muted and inline. An inline Start
preview card handles blocked autoplay. The ordinary playback controls remain
for intentional pause/resume.

The source video is positioned inside the preview panel under its opaque scene
and controls, not offscreen or at zero opacity. No duplicate player is visible.
Parent/iframe initialization failures and codec failures are no longer hidden.
This changes the adapter/styles only, preserving the supplied generated 3D build.


## Campaign upload size copy

The material step and its API helper share a 2,000,000,000-byte maximum from
`src/lib/submissions.ts`. RO/EN validation copy says 2 GB, using decimal units.
No preview layout, duration rule, playback policy or progress UI changes.


## Server-optimized campaign preview

The material card keeps its existing primary upload and cancel actions. One
full-width progress track uses 0–50% for actual upload bytes and 50–100% for
server encoding progress. Two 13px labels identify the stages; the active one
uses weight 600 and #24272a, the other #626975. Upload percentage/MB stay visible
while optimization runs. The preview mounts only after the optimized copy is
ready and downloaded. Original duration and filename remain the billing/display
source. Touch-device preview WebGL density is capped at 1 within the iframe
only; the parent page and generated renderer bundle are untouched.


## Campaign mobile width and focus

Campaign pages wrap long campaign names, company names, email addresses and
references instead of increasing the document width. Shared metrics and summary
columns use minmax(0, 1fr); saved billing choices also have a shrinkable grid
column. Fieldsets/forms have min-width: 0 so native intrinsic sizing cannot
expand the layout. Full-bleed mobile panels retain their existing margins.

Below 900px, editable campaign inputs, selects and textareas use 16px type,
including Plus time fields and Premium fields. This avoids iOS focus zoom from
small control text. Manual browser zoom is not restricted by viewport metadata.
The root sets text-size-adjust and its WebKit prefix to 100% to stabilize text
size on orientation changes. Heading focus uses preventScroll; normal validation
focus still scrolls invalid fields into view. The timeline scrolls inside its own
track with horizontal overscroll containment; it does not widen the page.

Responsive inspection covered the real components with isolated demonstration
data (no account/database writes), in RO/EN at 320, 390, 430, 768 and 1440px.
It included Start, Plus, account/login, material/preview, summary, billing choice,
individual/company billing, payment, campaign status, Premium and landing.
Long text previously widened the final status page; it now wraps. Physical iOS
keyboard, rotation and cold-navigation verification are still required.


## Demonstration daily distribution

Daily demonstration capacity is 20,160 seconds: eight hours minus a 30%
reserve. The cap is floor(20,160 / clipSeconds) complete playbacks/day. Total
remains floor(budget / unitPrice), operating days are max(minimumDays,
ceil(total / dailyCap)), and daily average is ceil(total / operatingDays).
Start keeps a minimum of three days; Plus uses its chosen period as a minimum
and shows a localized notice when the estimate needs more days. At 10 seconds,
50 RON produces 100 total / about 34 daily over 3 days; 4,000 RON produces
8,000 total / 2,000 daily over 4 days, below the cap of 2,016/day.
Material and summary reuse this helper, and backend quotes mirror the same
formula. Actual fleet/slot availability is not confirmed. Pricing, video
duration, credit and persistence mechanisms are unchanged. Existing submitted
campaigns keep their saved estimates.


## Manual playback prompt after blocked autoplay

The embedded scene attempts muted inline playback first. If it is rejected or
no decoded frame arrives during the initial six-second wait, an inline white
card appears over the truck: 300px maximum width, 18px padding, 14px radius,
subtle shadow and a full-width black 48px-high Start preview button. It is not
a separate browser window or modal. RO/EN text follows the page language.
The same fallback is available to any browser reporting blocked playback;
successful autoplay does not show it.

A real click inside the iframe starts playback in that same synchronous event
stack, using the renderer playback handler when available to preserve its
Play/Pause label. The card stays until a decoded video frame is confirmed,
not merely until play() resolves. While starting, the button is disabled and
shows localized Starting text. After six seconds without frames it can be
pressed again. Decoder errors use the existing error state, not the prompt.
Intentional pause after successful playback does not reopen it. Replacing
the file removes the old prompt and listeners. No additional parent-page
button, upload, backend or database change is involved.


## Embedded preview button contrast

The view/playback buttons use explicit dark labels on white and WebKit text
fill follows currentColor. Selected camera buttons stay dark with white labels
through hover, focus and press. Only unselected, enabled buttons get the light
hover background, and only on devices with a fine pointer that support hover.
Touch press uses a light-grey background with a dark label. This avoids iOS
sticky-hover styling and the more-specific light hover rule previously
overriding a selected button background while leaving its label white.


### Advertiser account

Use the existing neutral campaign wireframe palette: white cards, #f5f6f7 panels,
#ebedef notices, #24272a active/primary controls and rounded 12–18px corners.
The five destinations (Acasă, Campanii, Facturare, Suport, Cont) are a sticky
220px desktop rail and a fixed mobile bottom bar under 768px. The active item
has a black pill and white icon/text. Reserve document space for the bottom bar
and safe-area inset; keep the mobile Create campaign action in normal flow.
Form text is at least 16px, controls at least 46px high (inputs 48px), with
shrinkable columns, wrapping long data and pointer-specific hover states.
Do not simulate real saved cards, sent support requests, invoices, notification
preferences or playback counts where their APIs do not exist.

Page-title `h1[tabindex="-1"]` focus remains available for screen-reader page
announcements without a control outline. Interactive controls keep visible
keyboard focus. Account filters use a centered 16px SVG chevron beside a single
wrapping text label, independent of platform font glyph baselines.
