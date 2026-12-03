---
name: Camioane Driver
description: A Romanian road sign for reading the signal and operating the van’s three LED faces.
colors:
  sign: "#104b3d"
  tint: "#104b3d"
  on-tint: "#ffffff"
  lettering: "#f4f4dc"
  marker: "#f3c956"
  face-left: "#205945"
  face-back: "#176855"
  face-right: "#245752"
  warn: "#825700"
  fault: "#a42e24"
  ground: "#f3f5ef"
  surface: "#fffffa"
  ink: "#152e27"
  ink-muted: "#485c53"
  separator: "#cad4c9"
  outline: "#85998d"
  tinted: "#e2ebe1"
  pressed: "#dce6db"
typography:
  title: {fontFamily: "system-ui", fontSize: "34px", fontWeight: 700, letterSpacing: "-1px"}
  headline: {fontFamily: "system-ui", fontSize: "28px", fontWeight: 700, letterSpacing: "-0.75px"}
  section: {fontFamily: "system-ui", fontSize: "22px", fontWeight: 600, letterSpacing: "-0.5px"}
  body: {fontFamily: "system-ui", fontSize: "17px"}
  label: {fontFamily: "system-ui", fontSize: "17px", fontWeight: 600}
  input: {fontFamily: "system-ui", fontSize: "17px"}
  face-label: {fontFamily: "system-ui", fontSize: "15px", fontWeight: 600}
  meta: {fontFamily: "system-ui", fontSize: "13px"}
  caption: {fontFamily: "system-ui", fontSize: "12px"}
rounded:
  control: "12px"
  group: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  xxl: "24px"
components:
  button-filled: {backgroundColor: "{colors.tint}", textColor: "{colors.on-tint}", typography: "{typography.label}", rounded: "{rounded.control}", padding: "10px 12px"}
  button-tinted: {backgroundColor: "{colors.tinted}", textColor: "{colors.tint}", typography: "{typography.label}", rounded: "{rounded.control}", padding: "10px 12px"}
  button-plain: {textColor: "{colors.tint}", typography: "{typography.label}", rounded: "{rounded.control}", padding: "10px 12px"}
  button-destructive: {backgroundColor: "{colors.surface}", textColor: "{colors.fault}", typography: "{typography.label}", rounded: "{rounded.control}", padding: "10px 12px"}
  sign-in-field: {backgroundColor: "{colors.surface}", textColor: "{colors.ink}", typography: "{typography.input}", rounded: "{rounded.control}", padding: "9px 12px"}
  grouped-list: {backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.group}"}
  segmented-control: {backgroundColor: "{colors.pressed}", textColor: "{colors.ink}", rounded: "{rounded.control}", padding: "3px"}
  navigation: {backgroundColor: "{colors.ground}", textColor: "{colors.ink}"}
  playback-sign: {backgroundColor: "{colors.sign}", textColor: "{colors.lettering}", rounded: "{rounded.group}", padding: "4px"}
---

# Design System: Camioane Driver

## Overview

**Creative North Star: "Indicatoare de drum"**

A Romanian road sign gives the operator a point of reference while standing beside the advertising van. Its green field and ivory inset rule frame a drawing that can be read from the cab toward the rear and back along the other side. The same geometry identifies the app at sign-in and on the home screen.

The phone carries the controls. Pale surfaces, system lettering and grouped rows keep them readable in daylight. Signal status, clip names and warnings use Romanian with diacritics. Each face has a physical measurement the operator can match to the van.

**Key Characteristics:**

- An inset ivory rule and a yellow cab marker orient the operator.
- Three adjoining faces preserve the van’s measured proportions.
- Native titles, grouped controls and explicit status text carry the working interface.

## Colors

### Primary

**Sign green** fills the enamel sign. The same green, under the separate action role **tint**, identifies buttons, links, focus and symbols. Use **ivory lettering** for sign text and rules and **white** for filled button labels.

### Secondary

**Marker yellow** identifies the cab, outlines a selected panel and hatches the portion outside the saved frame. The left, rear and right face fills are three neighboring greens. Each has a Romanian name, a distinct position and a printed width.

### Tertiary

**Warning brown** accompanies the warning triangle and a condition the operator can check. **Fault red** marks invalid entries, faults, signal loss and destructive actions. Keep the affected face and extent in the loss message.

### Neutral

**Pale ground** runs under the screen and header. **Surface ivory** holds lists and fields. **Ink** carries names and actions, and **muted ink** carries measurements, sources and supporting text on pale ground. Hairline separators divide adjacent rows. Outline marks editable boundaries. Tinted green identifies a secondary action or current row, while pressed green grounds disabled controls and segmented tracks.

## Typography

Use the platform system face and its native text scaling. Token sizes express the default logical point sizes in portable CSS units. Platform navigation draws the iOS large title. The standalone sign-in title uses the title token.

The current clip name uses headline. Playback state and section headings use section. Body text and inputs share a size, with a semibold label for actions and field names. Panel and segment labels use the smaller semibold face label. Measurements and secondary details use meta. Transport captions use caption. Give changing pixel dimensions and playlist row numbers tabular digits.

## Layout

Screens follow a single scrolling column with 20-point side gutters, 16 points between sections and a 620-point maximum width on tablets. Honor safe-area and keyboard insets. Use 12 points within content blocks, 8 between related items and 4 for compact reading pairs. Interactive controls have a minimum 44-point target. Grouped rows begin at 52 points and expand with their text.

At ordinary text sizes, the home title and account button lead into the signal sign. Read current HDMI mode above the drawing and saved frame below it. The playback state and current clip lead into one filled transport action, captioned secondary keys and the calibration disclosure. Use a single column on iPad too.

**The Large Text Rule.** Move panel labels below the drawing when text scale exceeds 1.15, when a face falls outside the frame, or when showing fit. Above 1.3, stack the three legend rows, keep each measurement and unit together, place an available current clip before the sign, and give the primary transport action its own row. Preserve all three faces as one drawing.

## Elevation & Depth

Surfaces sit flat. The sign’s one-point ivory keyline sits four points inside its green edge. Grouped rows share one clipped ivory surface with hairline dividers. The native navigation stack and page sheet supply the depth change when moving to calibration or opening a picker.

## Shapes

**The Cab-First Rule.** Draw Stânga, Spate and Dreapta as adjoining faces measuring 400 × 200, 200 × 200 and 300 × 200 cm. Keep the common height and 4:2:3 widths when the view changes size. The yellow triangle and “Dinspre cabină” sit under the left end.

Use square edges between the physical faces. Round the sign and group corners to 16 points and inset rule and control corners to 12 points. The mark simplifies the elevation into three ivory bays, an inset rule and a yellow cab triangle. The sign-in vector and the raster artwork for the app icon, adaptive foreground and splash share this source. [Source mark](assets/mark/mark.svg)

## Components

- **Playback sign and frame map.** The sign shows the saved geometry on the physical van. Hatch only the physical area the saved HDMI frame cuts off. Pair the loss with the face name and the missing pixels and centimetres in text. Dashed outlines mean calibration awaits confirmation. A selected face gets a thicker yellow outline. Calibration also shows a separate map in HDMI pixel coordinates. [Van strip](src/components/VanStrip.tsx) · [Frame map](src/features/truck-screen/FrameMap.tsx)
- **Transport.** Use a filled “Redă” or “Pauză” for a prepared playlist and “Pregătește pentru ecrane” before one is ready. Pair the smaller keys with visible labels. Tinted buttons offer secondary actions, plain buttons handle actions such as “Închide” and the destructive style uses fault red. Pending buttons expose a busy state and replace their icon with a spinner. [Playlist](src/features/playlist/PlaylistScreen.tsx) · [Button](src/components/Button.tsx)
- **Navigation and sheets.** The account button opens “Cont”. The “Calibrare ecrane” row pushes a screen with native back navigation. For source and clip actions, iOS can use its action sheet while disconnected. With a display connected, actions open on the phone. The fit sheet shows the elevation, then “Umple” and “Încape tot” for each face. [Navigator](src/auth/AppNavigator.tsx) · [Sheet](src/components/Sheet.tsx)
- **Lists, choices and fields.** Group related rows on a single surface. The current clip has a tint and waveform. Calibration choices use a wrapping segmented track with an ivory selection. Label fields above the input, use an outline that turns green on focus and put validation text beside the affected field. [Grouped lists](src/components/ListSection.tsx) · [Segmented control](src/components/SegmentedControl.tsx) · [Sign-in](src/app/sign-in.tsx)
- **Motion and dimming.** The playback status fades in over 150 ms. On a playing clip change, the strip dips to 65% opacity in 85 ms and returns in 175 ms. Reduce Motion suppresses these cues, sheet animations and selection haptics. Dimming leaves a quiet outline of the van on black. A one-second hold or accessibility activation restores the controls. [Playback sign](src/features/playlist/PlaybackSign.tsx) · [Dim overlay](src/components/DimOverlay.tsx)

## Do's and Don'ts

- **Do** give each face a Romanian name, a measured width and a stable position from the cab.
- **Do** show HDMI connection, saved frame, playback and physical confirmation as independent facts.
- **Do** keep units with their values and move enlarged labels into a readable legend.
- **Don't** mark a face confirmed merely because its clip is playing.
- **Don't** shift the crop hatch to the center of a face when the saved frame loses an edge.
- **Don't** place operator controls, pickers or warnings in the van’s HDMI image.
