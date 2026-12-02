# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A small office team of administrators who share the same queues and records. They work at desks on
desktop browsers; phone use is occasional. They know the trade (routes, car-hours, credits,
creatives), and several of them can be editing the same records.

The admin is staff only. Advertisers will book through the public website (`../website/`) and never
work here. Drivers and operators use the mobile app (`../mobile/`). Any signed-in account can open
Profile and display playback; every management page needs a verified, currently valid ADMIN role.

## Product Purpose

Camioane App is the staff side of a business that sells advertising on the company's own vehicles
with LED screens, driving predefined routes. The admin is where the team reviews advertisers'
campaign requests and confirms or refuses them, and where it keeps what those decisions depend on:
cars, routes, creatives, credits and accounts.

**Primary job: review and confirm campaigns.** When a design choice forces a trade-off, it wins over
fleet monitoring, truck-screen video tools and account upkeep. Success is a correct decision made
from one place: creative, schedule, availability, price and balance are all visible before
confirming, a blocked request says exactly why, and nothing is ever half confirmed.

Numeric success targets are not decided.

## Positioning

- The company owns and operates the vehicles; it is not a marketplace of third-party fleets.
- A booking is exclusive: one campaign has the whole vehicle for the booked slot.
- Campaigns cost credits per car-hour, at rates that vary by route and time band. Credits themselves
  have one standard purchase price.
- Confirmation is manual and all-or-nothing: every dated slot and every requested car must be
  available, or nothing is confirmed and no credits are taken. Credits are taken at confirmation,
  after checking the balance again, never at submission.

## Operating Context

- Confirmed business rules, proposals and open questions: `../BUSINESS_PLAN.md`. Only what it marks
  "Confirmat" is settled; "Propus" and "De clarificat" are not.
- Planned review flow: check the creative, the full dated schedule, availability, price and balance;
  then confirm, ask for changes or refuse with a reason. The balance can change while a request
  waits, so it is checked again at confirmation.
- Schedules are Europe/Bucharest wall-clock time. Content approval applies to an identifiable version
  of a file.
- One NovaStar TB60 controller drives three LED screens on the vehicle: left 400 × 200 cm, back
  200 × 200 cm, right 300 × 200 cm (measured). LED counts and panel positions are unconfirmed.
  The [truck LED reference](../hardware_docs/Truck-LED-Screens-and-Signal.md#the-three-faces) gives the measurements, their sources and the assumptions behind the simulator.
- API contract: `../backend/README.md`. Records shared by administrators carry versions, so a
  conflicting save keeps the entered values.

## Capabilities and Constraints

Backed by the API: accounts and roles, profile pictures, billing details, cars, saved routes,
campaign drafts, files (JPEG, PNG, WebP, MP4), credit purchases settled by hand, balances and
ledger, configuration variables, truck-screen presets.

Runs in the browser: MP4 cutting, conversion to the three screens, the screen simulator, external
display playback. Originals are never changed; results are saved as new files.

Not built:
- Campaign submission, pricing, availability, confirmation, reservation and cancellation. Saving a
  campaign is a draft: it launches nothing, reserves no car, charges nothing and names no advertiser.
- Campaign debits and refunds, card payments, controller delivery, playback logs.
- The dashboard, including its review queue, runs on invented rows in
  `src/pages/DashboardPage/sampleData.ts`; its actions change local state only.

Terminology: the admin is Romanian only, with diacritics and sentence case. **The vehicle is
"mașină" everywhere**, with "ore-mașină" and "cr/mașină-oră"; "Camioane App" is the brand and stays.
Current copy still says "camion" in places (Ecran camion, the simulator, access messages); that is
legacy wording to replace when the copy is next worked on. Use the trade's words: trasee, intervale,
campanii, materiale publicitare, credite, ore-mașină.

Undecided (see `../BUSINESS_PLAN.md` section 18): launch cities and fleet size, tariffs and
rounding, price validity, cancellation and refund policy, card processor, whether creatives vary by
route or screen, whether approval must precede confirmation, client onboarding, and a separate
operator role or interface.

## Brand Commitments

- Name: Camioane App.
- Mark: a car carrying a rooftop LED screen. Source artwork: `../assets/app-icon/`.
- Admin language: Romanian.

## Evidence on Hand

Stage: demo / pre-launch. The vehicle is being tested and there are no paying advertisers.

- Real: measured screen sizes and photographs (`../hardware_docs/evidence/`), vendor documentation
  for the controller, stored accounts and records in the API.
- Invented: every client, plate, driver, tariff and balance on the dashboard.
- Absent, never to be fabricated: customers, testimonials, case studies, approved tariffs, fleet
  size, cities served, playback evidence, audience or reach figures.
- The pricing example in `../BUSINESS_PLAN.md` section 7.2 only illustrates the formula.

## Product Principles

1. **The decision comes first.** Put what an administrator needs to confirm or refuse in one place,
   ahead of monitoring and tooling.
2. **Nothing half done.** Show a confirmation as whole or not at all, and name the exact slot, car,
   balance or approval that blocks it.
3. **Say what is true.** Drafts, samples, unverified measurements and delivery without proof of
   playback are each labelled as what they are. Totals are computed from the rows on screen.
4. **Keep people's work.** Several administrators share records, so conflicts and failures never
   discard what someone typed.
5. **Assume the trade, not the hardware.** The team knows routes and credits; LED panels, HDMI and
   framing need plain explanations where they appear.

## Accessibility & Inclusion

No named standard is required. These existing rules are:

- Full keyboard use, visible focus, sensible focus return and a skip link.
- Labelled controls, semantic tables and headings, and accessible names kept when layouts narrow.
- Status never relies on colour alone.
- 44px touch targets on phones; no horizontal page scrolling.
- Motion is limited to feedback and respects `prefers-reduced-motion`.

`DESIGN.md` holds the details.
