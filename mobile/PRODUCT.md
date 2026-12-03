# Camioane Driver

<!-- impeccable:product-schema 1 -->

## Platform

ios

## Users

The owner or operator stands beside the advertising van, often in daylight, with a phone connected by an HDMI adapter. During a show they need to see which clip is running and whether the three faces can show it, then reach playback controls. The iPhone is the primary device. Android uses the same design.

## Product Purpose

The operator prepares a local playlist, checks the picture on the left, rear and right sides of the van, and loops the prepared clips. Each person beside a face should see a complete, correctly proportioned advertisement.

## Positioning

One NovaStar TB60 receives one HDMI picture for all three faces. The phone composes a copy of each clip into the exact HDMI pixels each face reads, using the panel’s measured physical proportions and the operator’s chosen fit. It saves the result locally and loops prepared copies. The operator can work entirely from the phone without ViPlex.

## Operating Context

- At the van, connect the adapter to the TB60’s HDMI input. Its front **SWITCH** indicator is solid green when HDMI is selected. The phone shows connection and playback status. Walk around the van to check the picture.
- Use **Grilă** to locate the edges and **Cadre** to verify the three rectangles on the physical panels. A change to the frame or panel geometry clears confirmation.
- Sign in with an account, or enter `admin` / `admin` for the offline Operator preview. The preview can use local videos and HDMI. Server files require a valid account session.

## Capabilities and Constraints

- The playlist is the signed-in home. Add clips from Photos, phone files or the server, choose a fit for each face, prepare, preview, reorder and play. Preparing clips preserves their originals. Changes to geometry or fit can require new copies.
- Native HDMI belongs to the focused playlist. Opening an in-place sheet keeps it focused. Opening calibration releases playlist playback. If a playing session reached expiry, leaving the playlist ends the held session. Server access ends at expiry.
- Expo Go and browsers can show account and availability information. Playback and on-truck calibration require a compatible native build, display and adapter. The operator can dim the phone during playback and hold for one second to wake the controls.
- The mobile app has no route or shift workflow or supporting operations API for those jobs.

## Evidence on Hand

- The owner measured the left face at **400 × 200 cm**, rear at **200 × 200 cm**, and right at **300 × 200 cm**. Read the unwrapped van from the cab end of the left side, across the rear and along the right side. [Truck geometry and evidence](../hardware_docs/Truck-LED-Screens-and-Signal.md#the-three-faces)
- The truck photos and field readings document the installation. The physical dimensions are measured. The receiving-card map, actual timing at the TB60 and coverage with a given adapter still require verification at the van. [Truck photograph](../hardware_docs/evidence/truck/04-side-rear-large-video.jpeg) · [HDMI field record](../hardware_docs/Phone-HDMI-Playback.md)

## Product Principles

1. Put status before controls. At a glance, show the current clip, HDMI state and any loss of picture.
2. Display an unconfirmed calibration as unconfirmed, even while a clip plays. Only the operator can verify the physical picture.
3. The phone is the remote and the van is the screen. Keep pickers, controls and status on the phone.
4. Write in Romanian with diacritics. Use the operator’s terms, including **Redă**, **Încadrare**, **Pregătește pentru ecrane** and **Calibrare ecrane**.

## Accessibility & Inclusion

Support daylight reading, Dynamic Type, labelled controls and a minimum 44-point touch target. Pair colour with text or shape for panel identity and status. Respect Reduce Motion for transitions and haptic feedback.
