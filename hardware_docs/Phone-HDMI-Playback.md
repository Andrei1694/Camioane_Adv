# Phone app playback through TB60 HDMI

Field observations last updated on 2 December 2026. For the signal-path diagram, current playback instructions and field recording sheet, see the [Truck LED screens and signal reference](Truck-LED-Screens-and-Signal.md).

A single TB60 drives all three sides of the car, as confirmed by the owner. A custom phone app can supply the combined picture through HDMI, provided the phone and adapter support the required output mode. Compatibility cannot be guaranteed across all phone models.

**Our phone app → phone video output → HDMI adapter/cable → TB60 HDMI IN → LED screens**

## How playback works

The phone app downloads or streams the video, decodes it, and controls the playlist. The TB60 receives the picture in **synchronous mode**, which uses its HDMI input, and drives the configured LED panels. An internet connection is unnecessary for playing videos already downloaded to the phone.

The phone sends one combined picture. The controller's screen mapping assigns regions to the three physical screens. Showing the same advertisement everywhere requires a copy in each region; a single video spanning the whole canvas would show different portions on different sides.

Sending video over HDMI does **not** require VNNOX, NovaCloud, or the Taurus SDK. The controller still needs initial screen mapping and HDMI input selection. Programmatic brightness or controller management would be a separate integration.

Sources: [TB60 specifications, physical PDF pages 4–7](TB60-Specifications-V1.2.5.pdf#page=4), [ViPlex Express source selection, pages 36–39](ViPlex-Express-User-Manual-V4.1.1.pdf#page=36).

## Screen segments

The owner reports that the car's screens are assembled from **128 × 256 segments** (2026-11-11). The working interpretation is **128 × 256 pixels per segment**, pending confirmation of the units. This describes one building block, not the resolution of an entire screen. The installed orientation and number of segments on each side have not yet been recorded.

For a rectangular grid of identical segments with no gaps:

- With each segment **128 pixels wide × 256 pixels high**, a screen with `C` columns and `R` rows has a native resolution of **(C × 128) × (R × 256) pixels**.
- With each segment rotated to **256 pixels wide × 128 pixels high**, the resolution becomes **(C × 256) × (R × 128) pixels**.
- For example, a **1024 × 512** screen would contain **16 segments**: 8 columns × 2 rows in the first orientation, or 4 columns × 4 rows in the second. This is an illustration, not a confirmed screen size for the car.

The photographed **2304 × 512** combined canvas is mathematically compatible with this segment resolution: 18 × 2 segments, or 9 × 4 when rotated, both totaling **36 segments** if the entire canvas maps to LED pixels without unused space. This does not establish the installed segment count, the division between the three sides, or their controller mapping.

If **128 × 256** instead describes a physical size, such as millimetres, these pixel calculations do not apply; the segment's pixel resolution must be obtained separately. Physical screen dimensions cannot be inferred from a pixel count alone.

## Measured physical screen sizes

The owner measured the car's screens in centimetres (2026-11-19):

| Screen | Height (cm) | Width (cm) |
| --- | ---: | ---: |
| Back | 200 | 200 |
| Left | 200 | 400 |
| Right | 200 | 300 |

The owner gave these as height × width for the back screen; the left and right sizes are read the same way (all three are 200 cm high). Confirm this reading if it matters.

These are physical dimensions, not pixel resolutions. They also fit the ViPlex editor regions below when the 512-pixel height is taken as 200 cm: the widths scale to roughly 2.4–2.6 pixels per cm (left 1018 ÷ 400 ≈ 2.5, back/middle 512 ÷ 200 = 2.56, right 719 ÷ 300 ≈ 2.4). So the editor's left, middle and right regions likely correspond to the **left (400 cm), back (200 cm) and right (300 cm)** screens. This is an inference from the proportions, not a confirmed mapping, and the pixel density is not exactly uniform.

### Hypothesis: native panel sizes of 1024, 512 and 768 pixels wide

At the height-derived density of 2.56 px/cm (512 px ÷ 200 cm), the measured widths predict:

| Screen | Width (cm) | Predicted width (px) | Editor widget (px) |
| --- | ---: | ---: | ---: |
| Left | 400 | 1024 | 1018 |
| Back | 200 | 512 | 512 |
| Right | 300 | 768 | 719 |

The predicted widths are all multiples of 128, which the widget widths 1018 and 719 are not. They also sum to 1024 + 512 + 768 = **2304**, the editor canvas width, with no gaps. The editor's 6 px and 49 px gaps would then come from widgets sized by hand inside slightly larger regions, and the left and right widgets would be slightly narrower than their real panels.

The two candidate layouts side by side (all 512 px high):

| | Version A: photographed widgets | Version B: hypothesis |
| --- | --- | --- |
| Left | x 0, width 1018 | x 0, width 1024 |
| Back (middle in editor) | x 1024, width 512 | x 1024, width 512 |
| Right | x 1585, width 719 | x 1536, width 768 |
| Gaps | 6 px and 49 px | none |
| Canvas | 2304 × 512 | 2304 × 512 |
| Widths multiples of 128 | no (1018, 719) | yes (1024, 512, 768) |
| Segments (128 × 256), left / back / right | cannot be a full grid | 8 × 2 / 4 × 2 / 6 × 2 = 36 |
| Status | evidence from ViPlex photos | inferred from measured cm sizes, unconfirmed |

This is a hypothesis, not a measurement. Confirm it from the receiving-card or screen configuration (NovaLCT or ViPlex) before changing the layout in `admin/src/pages/ScreenVideoPage/screenLayout.ts` or the mobile app, and keep the photographed widget values as evidence until then. If it holds, each screen is 128 × 256 segments in a grid: 8 × 2, 4 × 2 and 6 × 2 segments (16, 8 and 12, 36 in total, matching the 36 segments computed above for 2304 × 512).

## Photos of the car (2026-11-19)

The owner photographed the car's screens at an auto-wash while testing video and measuring with a tape. **ViPlex was not used for these tests**: the video came from our phone app over HDMI into the TB60, so the [ViPlex layout](#working-viplex-layout) below does not apply to them. The app version used in those photos fitted and centred video inside the negotiated HDMI mode. The updated player defaults to top-left 1:1 pixels, with explicit X/Y/scale controls; the TB60's screen configuration still decides which part of that HDMI frame reaches each panel. The files are in [evidence/truck](evidence/truck/), renamed from the original WhatsApp names. The table says what each photo shows; [Photo measurements](#photo-measurements) transcribes the tape readings and estimates sizes from the photos. `PHOTO-2026-11-19-15-14-50.jpg` at the top of `hardware_docs/` is a byte-identical copy of photo 02.

| Photo | Shows |
| --- | --- |
| [01](evidence/truck/01-side-rear-phone-mirror.jpeg) | Side and rear screens showing the phone's own interface (a share and an edit button, "You on 19/11/2026, 00:25") with visible glitching. It looks like system screen mirroring rather than the app's player, which shows only the video. |
| [02](evidence/truck/02-side-rear-open-cabinet.jpeg) | Right side and rear screens, seen from behind the right rear corner, with a video playing only in the lower part. A cabinet door at the cab end of the right side is open, showing a black tank inside. |
| [03](evidence/truck/03-side-rear-lower-band.jpeg), [04](evidence/truck/04-side-rear-large-video.jpeg) | Left side and rear screens, seen from behind the left rear corner, with a video lit only in a lower band. The upper part is dark. |
| [05](evidence/truck/05-rear-head-on.jpeg) | Rear screen head-on. The video fills only the lower left, with a dark area above and to the right. |
| [06](evidence/truck/06-side-rear-test-blocks.jpeg) | The rear end of the left side, with two lit blocks in the lower half and a dark band between them. The rear screen is seen edge-on at the right. |
| [07](evidence/truck/07-rear-white-margin-test.jpeg) | Rear screen head-on with a tape against the right block. The large lit block reads "WHITE MARGIN TEST \| 1920 x 1080", with a narrower block to its right, both only in the lower part. |
| [08](evidence/truck/08-tape-vertical-lit-area.jpeg), [09](evidence/truck/09-tape-vertical-bottom-edge.jpeg) | A vertical tape on the rear screen's narrow right strip, from the top of the lit area to the panel's bottom frame. |
| [10](evidence/truck/10-tape-horizontal-lit-edge.jpeg) | A horizontal tape across the rear screen's narrow right strip, from the right edge to the dark band. |
| [11](evidence/truck/11-tape-horizontal-panel-edge.jpeg) | A horizontal tape over dark LEDs at the cab end of the right side, next to the open cabinet and its tank. |
| [12](evidence/truck/12-tape-across-dark-gap.jpeg) | A horizontal tape across the dark band on the left side from photo 06. |
| [13](evidence/truck/13-tape-narrow-strip-edge.jpeg) | A horizontal tape from the left side's front edge, next to the cab, to where the lit area starts. |
| [14](evidence/truck/14-led-pixel-closeup-tape.jpeg) | Close-up of the LED pixels with a tape, probably along the top edge of the dark square from photo 15. |
| [15](evidence/truck/15-tape-dark-square.jpeg) | A person measuring a dark square of about 25 cm inside a lit area, along the panel's lower edge. |
| [Video 1](evidence/truck/16-video-1.mp4), [video 2](evidence/truck/17-video-2.mp4) | 576 × 1024, 30 fps (about 28 s) and 832 × 464, 60 fps (about 12 s). Reviewed from extracted frames on 2026-12-01. Video 1 pans around the truck while what looks like the phone's Photos app is mirrored on all three sides. Video 2 pans around the cab and the left side, which shows one landscape picture. See [Photo measurements](#photo-measurements). |

What the photos suggest, none of it confirmed:

- **The phone-to-HDMI path reaches the screens.** Both the phone's mirrored interface (01) and test videos (02–07) appear on the panels.
- **The phone's picture can light all three faces at full height.** In video 1 the mirrored picture first lit only a low band. After the owner zoomed in with two fingers, it filled the full 200 cm height of the left side, rear and right side as one continuous picture. Only the last 74–80 cm of the right side stayed dark. The source was system mirroring, not the Camioane player, and the video doesn't show where each face reads the HDMI frame.
- **Only the lower part of each screen is lit.** On the rear screen the lit region is roughly 40–45% of the screen's height, and the vertical tape in photos 08 and 09 reads about 86 cm, against 200 cm for the screen.
- **App-side cause confirmed in the old players:** centred aspect-fit scaled a 2304 × 512 composite in a 1920 × 1080 mode to about 1920 × 427 and moved it about 327 rows down. Its 49 px gap became about 41 px. Photos 05 and 07 show the same geometry with different content: on the rear panel, a lit block at approximately x 0–389, a 41 px gap, then a strip at x 430–512, rows 287–511. That repeated geometry points to the playback pipeline. The actual negotiated mode and TB60 offsets/scaling were not recorded, so these photos do not establish the exact controller transform. The updated players remove automatic fit/centring and expose calibration.
- **The horizontal offsets are also unverified for HDMI.** The editor places its copies at x = 0, 1024 and 1585 (from the ViPlex photos), and `contain` centres each copy inside its region. ViPlex was not involved in HDMI playback, so these positions do not necessarily match where the TB60 reads each physical screen from the HDMI frame. The [photo measurements](#photo-measurements), remeasured on 2026-11-29, support contiguous panels from x 0 (Version B), with the rear at 1024.
- **Rear screen layout (photo 07, estimated from the photo).** A large lit block about 150 × 85–89 cm, about 16:9, labelled "WHITE MARGIN TEST | 1920 x 1080"; a dark gap of about 16 cm; and a narrow lit block about 32 cm wide. Together they span the screen's full width, bottom-aligned.
- **Test video.** The "WHITE MARGIN TEST" video is not one of the app's bundled samples (`flower.mp4` is 960 × 540 and `truck_screen.mp4` is 2304 × 512), so it was picked from the phone. The negotiated HDMI mode during the test was not recorded.
- **Photo 07 does not isolate the source-file dimensions or controller transform.** The text “1920 × 1080” belongs to the advertisement and is not evidence of the HDMI mode. In a converted composite, automatic aspect-fit also shrinks region boundaries and gaps, so the narrower block/gap/strip does not on its own prove additional TB60 scaling. Record the negotiated mode and native calibration-grid corner readings to distinguish app placement from controller mapping.
- **Pixel pitch.** Measured in photo 14 at about 4.05 mm ± 4%: see [Photo measurements](#photo-measurements). Together with the other evidence this supports 2.56 px/cm (P3.91, where a 128 × 256 px segment is 50 × 100 cm).

A poster for the AUR "Trenul Unirii" event (1 December 2026) from the same day is kept in [evidence/creative](evidence/creative/trenul-unirii-poster.jpeg). It is advertising content, not a hardware photo.

### Photo measurements

Read from the photos on 2026-11-26. Tape readings are measured; sizes taken from a photo against the screen's 200 cm frame are estimates, about ±2–5 cm. "Lit" and "dark" describe the test pictures, which the old player shrank to 1920 px wide.

| Photo | Screen and place | Reading |
| --- | --- | --- |
| 01 | Left side and rear | The mirrored phone picture fills the full 200 cm height and runs from the front of the left side, across the corner, onto the rear. |
| 05, 07 | Rear, head-on (estimated from photo 07) | Lit block about 152 cm, dark band about 17 cm, strip about 32 cm; lit height about 86–89 cm. |
| 08, 09 | Rear, right strip, vertical tape | Lit height about 86 cm. |
| 10 | Rear, right strip, horizontal tape | About 32–34 cm from the right edge to the dark band. |
| 06, 12 | Left side, about 33 cm from the rear corner (remeasured 2026-11-29; previously noted as 67 cm) | Dark band about 21 cm wide. |
| 13 | Left side, front edge next to the cab | The first 20 cm of LEDs are dark. |
| 11 | Right side, cab end next to the open cabinet | About 74 cm of dark LEDs; the tape's starting point is out of frame. |
| 14 | LED close-up | LED spacing of 28.8 photo pixels against 70.8 photo pixels per tape centimetre: about 4.05 mm ± 4%. |
| 15, 14 | Bottom edge of a lit screen | Dark square about 25 × 25 cm. |
| Video 1 (read 2026-12-01) | Right side, mirrored phone screen | Last lit pixels about 220–226 cm from the rear corner, so about 74–80 cm dark at the cab end. Estimated from perspective in two frames, about ±5 cm. |
| Video 1 (read 2026-12-02) | All three faces, after the owner zoomed in | The picture fills the full 200 cm height of the left side, rear and right side. The left side is lit to its cab end. |
| Video 2 (read 2026-12-01) | Left side | Lit across its full width and height by one landscape picture. The panel above the cab is dark. The source of the picture was not recorded. |

What these suggest, inferred and unconfirmed:

- **2.56 px/cm (P3.91) holds.** Photo 14 alone cannot separate a 3.91 mm pitch from 4 mm. P3.91 fits everything else: 512 rows fill the 200 cm height (photo 01), a 128 × 256 px segment is the standard 500 × 1000 mm cabinet, the 25 cm square is one standard 64 × 64 px module, and the measured 400 + 200 + 300 cm equal 2304 px. A 4 mm pitch would make the screens 204.8 cm high and 921.6 cm around.
- **The picture runs front-left → rear.** Photo 01 puts the phone's left edge at the front of the left side and continues it onto the rear, so the HDMI frame's x axis runs from the cab end of the left side towards the rear, and presumably on along the right side.
- **Correction (2026-11-29): the lit block beside the left side's rear corner is about 33 cm wide, not 67 cm.** At the bottom edge of photo 06 the tape-measured 21 cm band spans 112 px and the block, nearer the camera, 185 px. Photo 04 gives the same 33 cm from the vanishing point and the 50 cm cabinet seams, and its diagonal crosses the corner without repeating.
- **One model fits every reading: Version B panels from x 0, with the 2304 px picture drawn 2112 LEDs wide (scale 0.917).** The model was chosen after seeing the readings, so treat it as the leading estimate, not a measurement:

  | Reading | Model | Measured |
  | --- | ---: | ---: |
  | Dark LEDs at the left side's front (photo 13) | 19 cm | 20 cm |
  | Dark band on the left side (photos 06, 12) | 21 cm | 21 cm |
  | Lit block beside the rear corner (photos 04, 06) | 33 cm | 33 cm |
  | Rear: lit, dark, strip (photos 05, 07, 10) | 150, 17.5, 32 cm | 152, 17, 32–34 cm |
  | Dark LEDs at the right side's cab end (photo 11) | 75 cm | 74 cm |
  | Lit height (photos 08, 09), for a frame 1056 px high | 85 cm | 86 cm |

  In video 1 the mirrored picture also runs from left to rear to right without repeating, and its last lit pixels on the right side match the 75 cm dark end, although the source was system mirroring and not our player. The cause of the 2112 px width is unknown: the HDMI mode was not recorded, and it is not the 1920 px assumed earlier. 1920 × 1.1 is 2112, but a centred 1920 × 1080 frame scaled by 1.1 with no offset would light only about 60 cm.
- **The test composite was probably not contain everywhere (2026-12-01).** In photo 07 the rear block and strip start at the same height, about 88 cm above the bottom edge. Assuming a Version A composite at scale 0.917 in a frame 1056 px high, contain on the left and cover on the middle and right put all three tops at y ≈ 293. Contain on all three would put them at y ≈ 293, 396 and 343. The [truck LED reference](Truck-LED-Screens-and-Signal.md#what-the-truck-tests-showed) lists the explanations that remain and the readings that separate them.
- **The dark bands on the left side are not missing LEDs (2026-12-01).** Video 2 shows the whole side lit, including the cab end and the area near the rear corner.
- **Superseded:** the earlier reading that the rear starts near HDMI x 891 assumed the 67 cm block and a 1920 px frame. Its rear figures (152, 17, 32 cm) also fit the model above.
- **The right side** is lit from the rear corner and dark towards the cab (photo 02), as a frame narrower than 2304 px would leave it. The unknown tape start in photo 11 keeps that reading weak. Video 1 is a separate estimate.
- **Possible dead LED module.** The square in photo 15 is dark inside an otherwise white picture, aligned with the panel's bottom edge and exactly one module in size. Check it with a full-white picture before attributing it to the video.

## Monitor check (2026-12-02)

Until this check, the player had reached real HDMI only in its first version, on the truck on 19 November. On 2 December the Release build installed on 29 November drove an Acer monitor from the iPhone 15 Pro Max. The adapter, cable and iOS version were not recorded. The 1080p grid looked sharp and the 720p grid soft, so the monitor is probably 1920 × 1080 native. Photos are in [evidence/monitor](evidence/monitor/).

| Check | Result | Photo |
| --- | --- | --- |
| Display and modes | The app reported **1920 × 1080** and offered 640 × 480, 720 × 480, 720 × 576, 800 × 600, 1024 × 768, 1280 × 720, 1152 × 864, 1280 × 800, 1280 × 960, 1440 × 900, 1280 × 1024, 1680 × 1050, 1920 × 1080 and 3840 × 2160. | [02](evidence/monitor/02-calibration-offered-modes.webp) |
| **Grilă** at 1920 × 1080 | Labels run to 1792 across and 1024 down, the border shows on all four edges and the cells are square. The monitor neither cropped nor stretched the frame. | [01](evidence/monitor/01-grid-1920x1080.webp) |
| Mode switch | Choosing 1280 × 720 in **Calibrare ecrane** changed the output: the grid ended at 1152 across and 640 down. Choosing 1920 × 1080 switched back. The simulator had never switched modes. | [04](evidence/monitor/04-grid-1280x720-after-switch.webp) |
| Placement | `flower.mp4` (960 × 540) played on HDMI. At 1:1 from 0,0 it filled the top-left quarter. | [03](evidence/monitor/03-flower-1to1-top-left.jpg) |
| Truck video at 1:1 | The 2304 × 512 sample used the top 512 rows. Its first two copies were whole and the third was cut at the monitor's right edge, x 1920. The black gaps between copies belong to the sample's Version A layout. | [05](evidence/monitor/05-truck-video-1to1.webp) |
| **Cadre**, **1:1 din stânga-sus** | Left (x 0–1024) and rear (x 1024–1536) were complete: white border, yellow corners and round circle. The right panel (x 1536–2304) was cut at x 1920, through its circle. Magenta filled the rows below 512, which no panel reads; on a monitor that is expected. | [06](evidence/monitor/06-cadre-1to1-top-left.webp) |
| **Cadre**, **Întins pe tot cadrul** | Left x 0–853, rear x 853–1280 and right x 1280–1920, each y 0–1080, with every border and corner and no magenta. The circles were tall ovals, as expected on a display that does not stretch its input. | [07](evidence/monitor/07-cadre-stretched.webp) |

What this establishes: the phone, its adapter and the current native player put the video and the test pictures where the app says, read a display's offered modes and switch between them. On the truck, the same list shows directly whether the TB60 offers a mode at least 2304 px wide. The check says nothing about the TB60's modes, mapping or scaling.

Not checked yet: **Playlist HDMI** on a real display, ten minutes of playback with the phone dimmed, unplugging and reconnecting, switching apps, locking, the phone's crop warning text, and Android.

## Working ViPlex layout

The owner supplied these photos of a working ViPlex Express playlist. Positions below refer to the editor canvas; their correspondence to the car's left, right and rear screens still needs confirmation (the [measured sizes](#measured-physical-screen-sizes) suggest left, back, right in that order).

| Video region | X | Y | Width | Height | Photo |
| --- | ---: | ---: | ---: | ---: | --- |
| Left in editor | 0 | 0 | 1018 | 512 | [IMG_3667](evidence/viplex/left-video-region.jpg) |
| Middle in editor | 1024 | 0 | 512 | 512 | [IMG_3668](evidence/viplex/middle-video-region.jpg) |
| Right in editor | 1585 | 0 | 719 | 512 | [IMG_3669](evidence/viplex/right-video-region.jpg) |

The regions span **2304 × 512 pixels**: the rightmost edge is 1585 + 719 = 2304. This matches the apparent canvas dimensions in the window title. There are gaps of **6 pixels** and **49 pixels** between the widgets. Preserve them when reproducing this layout.

These are widget dimensions, not confirmed native panel dimensions. In particular, the widths **1018** and **719** are not multiples of 128 and therefore cannot describe the full width of a rectangular grid of complete 128 × 256-pixel segments in either orientation. Keep the photographed widget values as evidence; do not use them to infer segment counts or replace them with rounded values without checking the screen configuration. The photos show the playlist editor, not the active HDMI signal or receiving-card mapping; working ViPlex playback alone does not establish phone-to-HDMI compatibility.

## Preparing videos

For this layout, conversion can produce **one 2304 × 512 composite video** containing three copies of an advertisement, or different content in each region. Position and size each copy using the table above, leaving the gaps black. This could be automated on the backend; it is not implemented yet.

Source advertisements may be 1920 × 1080, but must be adapted to each region's aspect ratio:

- **Fit with padding:** preserve the whole image and its proportions.
- **Crop to fill:** fill the region while cutting off some content; check that logos and text remain visible.
- **Stretch:** fills the region but distorts the image; avoid this for advertisements.

**Video file dimensions and HDMI output dimensions are separate.** Playing a 2304 × 512 file does not force the phone to output that HDMI mode. A standard 1920 × 1080 signal cannot preserve the current 2304-pixel-wide arrangement pixel-for-pixel without adapting the layout or controller mapping/scaling.

## HDMI placement and calibration

After sign-in, open **Calibrare ecrane** from the **Playlist HDMI** home screen ([how it works](../mobile/README.md#screen-calibration)): it saves one rectangle per physical panel, draws each panel's outline natively and converts clips to those positions. The single X/Y/scale and the placement controls described below belonged to the phone's direct HDMI test, which was removed on 2026-12-03 after the playlist worked on the truck. They are kept as a record. The calibration grid remains in **Calibrare ecrane** as **Grilă**.

On the truck, with **Cadre** showing, check every panel for its own name, the whole white border, all yellow corners, a round circle and no magenta stripes. Record the HDMI mode, the offered modes, the final rectangles and a photo of each panel here, and confirm in the app only then.

The HDMI test defaults to **1:1 at the top-left**: composite pixel `(x,y)` is HDMI pixel `(x,y)`. A placement `(X,Y,scale)` draws the current video's display size `(w,h)` at `(X,Y,round(w × scale),round(h × scale))`. Anything outside the HDMI frame is cropped; the app never automatically shrinks or centres it. A 2304 × 512 composite in a 1920 × 1080 mode therefore loses **384 px on the right** at the default placement. Rotation/display aspect is accounted for by the native video's presentation size; iOS also disables overscan compensation.

The **HDMI placement** controls in the phone's HDMI test show the current mode, offered mode sizes and current video size. X/Y accept integer offsets −4096…4096 with 1/8/64 px steps; scale is 10–400%, with 100%, fit-width and fit-height shortcuts. Fit changes scale and preserves offsets. Changes apply live and persist per phone for the test, independently of the account, editor resolutions and uploaded files. The test's list of offered modes is read-only; on iPhone, calibration can select an offered mode. The app never sets custom timings.

**Calibration grid** replaces the video with a native black grid covering the negotiated HDMI frame. Thin lines are spaced 64 px apart, brighter lines 128 px apart, coloured lines 512 px apart, with `x,y` labels at every 128 px intersection and a 2 px border. The grid stays in HDMI coordinates when placement changes. Turn it off to inspect the adjusted video. Stop clears the grid; it is not saved between sessions.

On the truck:

1. Connect HDMI, open the test and turn **Calibration grid** on.
2. On each panel, read the grid coordinates at its top-left and bottom-right corners, using the labelled intersections and intervening grid lines. Record the physical panel name with each pair.
3. If the TB60 reads its canvas origin from HDMI `(ox,oy)`, set **X = ox**, **Y = oy**.
4. If the TB60 scales incoming pixels by `k`, set the app scale to **1/k** (enter **100/k %**). Turn the grid off and inspect the sample while adjusting X/Y and scale. A single uniform transform cannot repair inconsistent per-panel mappings.
5. Record the negotiated mode, offered modes, all corner readings and final X/Y/scale. Play the 2304 × 512 sample and verify every region's edges on all three screens.

The owner does not use ViPlex (decided 2026-12-02), and the project's vendor documents set a custom EDID only through ViPlex. The phone therefore chooses among the modes the TB60 already offers. A mode at least 2304 px wide keeps the full canvas at 1:1. With standard modes, coverage depends on the TB60 stretching its input or on the installer remapping the faces in NovaLCT. See [Covering every LED without ViPlex](Truck-LED-Screens-and-Signal.md#covering-every-led-without-viplex). Until then, the warning identifies the portions cropped by the HDMI frame; reducing scale changes the pixel mapping and needs a matching controller configuration.

## Resolution and file limits

| Item | Limit or starting choice |
| --- | --- |
| Working content canvas | **2304 × 512**, based on the supplied ViPlex photos. |
| Source video starting choice | **1920 × 1080**, at **30 or 60 fps**, before composition. This is not the confirmed HDMI output mode. |
| Documented standard HDMI input maximum | **1920 × 1200 at 60 Hz**, progressive; interlaced input is unsupported. |
| Video duration through HDMI | No TB60 HDMI-specific maximum is documented. Continuous playback depends on the phone and app. |
| Video file size through HDMI | The TB60 receives frames, not the video file. Phone storage and player capabilities determine practical limits. |
| TB60 USB file restriction | Files must be less than 4 GB for USB playback; this restriction does **not** apply to HDMI. |
| Upload through our backend | Default **100 MiB** per file (104,857,600 bytes), unless overridden by `UPLOAD_MAX_FILE_SIZE_BYTES`. |
| Backend configuration ceiling | Currently **2,147,483,647 bytes**, or 2 GiB minus one byte. No maximum video duration is currently enforced. |

The TB60's advertised 4K decoding capability applies to onboard playback; it does not establish standard 4K HDMI input support. Its custom EDID dimensions range from 512 to 4096 on each axis, with a documented custom-resolution pixel-clock ceiling of 153 MHz. **2304 × 512 is a candidate custom HDMI mode to test**, subject to phone/adapter support, timing and installed firmware. Alternatively, a standard output mode needs a validated layout and mapping/scaling configuration.

Sources: [TB60 HDMI and USB limits, page 7](TB60-Specifications-V1.2.5.pdf#page=7), [backend upload configuration](../backend/src/config/files.ts), [backend upload behavior](../backend/README.md#uploaded-files).

## Phone app requirements

- Maintain a tested list of phone models and adapters. A USB-C connector alone does not establish video-output support. See [Apple display compatibility](https://support.apple.com/en-us/105099) and [Samsung wired display compatibility](https://www.samsung.com/us/support/answer/ANS10001955/).
- Show the advertisement on the external display and controls on the phone. Android provides the [Presentation API](https://developer.android.com/reference/android/app/Presentation). Our Expo app uses native integration and needs a [custom development/production build](https://docs.expo.dev/workflow/customizing/).
- Plan charging, heat management, playback recovery and content caching. For an initial implementation, downloading before playback avoids dependence on cellular reception; the existing backend does not implement HTTP range playback.
- On the truck, verify that a started playlist can play local clips past the one-hour token deadline, including after a cable reconnect and explicit Play. Server imports require a fresh sign-in. Leaving the playlist after expiry signs out. The HDMI test and calibration keep their native deadline. [Mobile session behavior](../mobile/README.md#sign-in-and-sessions)

## First hardware check

1. Confirm the segment units and installed orientation, then record the segment columns, rows and native pixel dimensions for each side. Read the existing NovaLCT screen connection configuration to verify which canvas region reaches each side and whether any canvas areas are unused. Preserve a configuration backup before changes.
2. Record the HDMI modes the TB60 offers and the one the phone selects, the installed firmware and the phone/adapter's supported output modes. EDID, Scale and the source-control mode are ViPlex settings, which the owner doesn't use; ask the installer for their values.
3. Follow [HDMI placement and calibration](#hdmi-placement-and-calibration): use the native grid to record each panel’s corner coordinates, then verify all three regions, proportions and edges with the composite video. Read the rear screen's top-left corner first: the [photo measurements](#photo-measurements) suggest x = 1024.
4. Show a full-white picture and look for dark 25 × 25 cm modules; photo 15 shows one at the bottom edge of a screen.
5. Check charging, extended playback, phone locking, incoming calls, session expiry, app restarts and HDMI disconnection/reconnection.

ViPlex documents an HDMI Preferred mode, which only the installer could have set here. Recovery from a frozen phone app must be tested separately from loss of the HDMI signal. The actual vehicle installation has not yet been validated for this setup.
