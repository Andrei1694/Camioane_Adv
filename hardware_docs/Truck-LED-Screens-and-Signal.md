# Truck LED screens and signal reference

**One NovaStar TB60 drives all three faces.** A phone or computer sends one picture over HDMI. The controller maps parts of that picture to receiving cards in the truck, and the cards drive the LEDs. To show a complete ad to someone standing on each side, place a copy in each face’s part of the picture. The owner confirmed the controller count and measured the faces. The installed port wiring, native pixel map and actual HDMI timing still need a reading on the truck. [Vehicle record](Phone-HDMI-Playback.md) · [NovaLCT V5.9.2, screen connections, pp. 27–30](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=27)

```text
Phone → video-capable adapter ──┐
                                ├→ HDMI IN → live picture ──┐
Computer → extended HDMI output ┘                           │
                                                            ├→ TB60 LED canvas
VNNOX or USB media → internal player ───────────────────────┘

LED canvas → LED OUT ports → receiving cards → cabinets → LED modules
                                                on the left, rear and right

The installed route from each port to each cabinet is unknown.
```

**The owner does not use ViPlex** (decided 2 December 2026). Procedures here work without it, and settings that only ViPlex can change are treated as fixed. See [Covering every LED without ViPlex](#covering-every-led-without-viplex).

This reference covers project documentation available on **2 December 2026**. Vendor PDF links use physical page numbers, counting the cover.

| If you need to… | Start here |
| --- | --- |
| Check how certain a figure is | [What is known and what is missing](#what-is-known-and-what-is-missing) |
| Make videos cover every face | [Covering every LED without ViPlex](#covering-every-led-without-viplex) |
| Size a creative or locate an edge | [The three faces](#the-three-faces) · [Where each pixel goes](#where-each-pixel-goes) · [Preparing the artwork](#preparing-the-artwork) |
| Connect a source or run a show | [Controller connections and limits](#controller-connections-and-limits) · [Playing an ad](#playing-an-ad) · [Operating the controller](#operating-the-controller) |
| Log in to the controller or find a saved setting | [Reaching the controller](#reaching-the-controller) · [Where each setting lives](#where-each-setting-lives) |
| Diagnose a picture or measure the truck | [What the truck tests showed](#what-the-truck-tests-showed) · [If the picture looks wrong](#if-the-picture-looks-wrong) · [Field checklist and recording sheet](#field-checklist-and-recording-sheet) |

## What is known and what is missing

**Owner** means the owner stated or measured it. **Photographed** means it is visible in the evidence. **Inferred** means it was calculated from those and still needs a reading. **Unknown** means no project source gives it.

| Fact | Best current value | Status | What settles it |
| --- | --- | --- | --- |
| Controller | One NovaStar TB60 for all three faces | Owner | A photo of its label, for the revision and serial number |
| Vehicle | White Ford cab, a Transit by its shape, with a box body. The mudflap label reads PROSERVICE and a second word resembling CAROSERII. [Video 2](evidence/truck/17-video-2.mp4) · [Left mudflap](evidence/truck/04-side-rear-large-video.jpeg) | Photographed, builder unconfirmed | Ask the owner whether that company built the body and who fitted the screens |
| Faces | Three. The dark panel above the cab shows no picture in video 2 | Owner, photographed | Ask the owner whether that panel is an LED |
| Face sizes | 400 × 200, 200 × 200 and 300 × 200 cm | Owner, tape | Confirm that the side figures are height × width |
| Combined canvas | 2304 × 512, in the ViPlex playlist title | Photographed | NovaLCT readback, or the screen width and height VNNOX Care reports |
| Pixels per face | 1024, 512 and 768 wide, 512 high | Inferred | Receiving-card export |
| Pixel pitch | P3.91. The photo gives 4.05 mm ± 4% | Inferred | Panel datasheet |
| Cabinets | 128 × 256 segments, read as pixels. 36 in total | Owner for the figure, inferred for units and count | Installer, cabinet label |
| Direction of x | Cab end of the left side, across the rear, along the right side | Photographed | Grid readings |
| Where each face reads the HDMI frame | Version B from x = 0 | Inferred | **Grilă** and **Cadre** on the truck |
| Picture width on the LEDs on 19 November | About 2112 columns | Inferred, fitted to the readings | HDMI mode and grid readings. **Scale** and **Output Position** come from the installer |
| How much of the faces the phone's picture lights | Full height on all three faces, as one continuous picture. The left face is lit to its cab end and the right face dark for its last 74–80 cm. [Video 1](evidence/truck/16-video-1.mp4) | Photographed, system mirroring zoomed in by the owner | **Grilă** on the right face's cab end. Grid lines there mean the app can reach it |
| Negotiated HDMI mode | | Unknown | The phone app, [field checklist](#field-checklist-and-recording-sheet) step 2 |
| EDID, Scale, Output Position, source-control mode | | Unknown, set only through ViPlex | Ask the installer. The owner does not use ViPlex |
| TB60 hardware revision and firmware | | Unknown | Label, NovaLCT, or the VNNOX player list for a bound player |
| Port wiring, receiving-card models, redundancy | | Unknown | NovaLCT screen connection export |
| Panel power, weather rating, brightness, LED refresh | | Unknown | Installer records |
| Light sensor, relays, cellular, GPS and RF modules | | Unknown | Look at the sockets, ask the installer |
| Dead module | One dark square of about 25 × 25 cm on a lower edge | Photographed, cause unknown | **Alb** on the truck |
| Phone and adapter combinations | iPhone 15 Pro Max with an unrecorded adapter drove a 1080p monitor on 2 December: modes read and switched, test pictures and 1:1 placement correct. None certified on the TB60. [Monitor check](Phone-HDMI-Playback.md#monitor-check-2026-12-02) | Tested on a monitor | The same phone and adapter on the truck, then the playlist and lifecycle [checks](../mobile/README.md#hardware-verification) |
| Other trucks in the fleet | | Unknown | Business plan O-01 and O-02 |
| Customer file formats and spot length | | Open product decision | Business plan O-20 |

The business-plan questions are in [BUSINESS_PLAN.md](../BUSINESS_PLAN.md). Documents to request are listed under [supplier-dependent documents](README.md#supplier-dependent-documents).

## The three faces

Dimensions below are **width × height**, as viewed facing each screen. The owner supplied the centimetre measurements on 19 November. The pixel columns are a working model obtained by assigning 512 rows to the common 200 cm height. This gives 2.56 pixels/cm. A receiving-card export would establish the installed counts. [Measured sizes and derivation](Phone-HDMI-Playback.md#measured-physical-screen-sizes)

| Truck face | Measured size | Shape | Inferred native pixels | Inferred cabinets, columns × rows* |
| --- | ---: | ---: | ---: | ---: |
| Left · Stânga | 400 × 200 cm | 2:1 | 1024 × 512 | 8 × 2 = 16 |
| Rear · Spate (middle in the editor) | 200 × 200 cm | 1:1 | 512 × 512 | 4 × 2 = 8 |
| Right · Dreapta | 300 × 200 cm | 3:2 | 768 × 512 | 6 × 2 = 12 |
| Unwrapped around the truck | 900 × 200 cm | 4.5:1 | 2304 × 512 = 1,179,648 pixels | 36 total |

| Truck face | Area | Inferred LEDs | Inferred 64 × 64 modules | Facing it, left edge to right edge |
| --- | ---: | ---: | ---: | --- |
| Left, driver side | 8 m² | 524,288 | 128 | Cab to rear corner |
| Rear | 4 m² | 262,144 | 64 | Left corner to right corner |
| Right, passenger side | 6 m² | 393,216 | 96 | Rear corner to cab |
| Whole truck | 18 m² | 1,179,648 | 288 | |

The whole truck has about 57% of the pixels of one 1920 × 1080 picture. The areas come from the tape. The other totals follow from the inferred grid. [Simulator panel data](../admin/src/pages/SimulatorPage/truckScreen.ts)

\* The owner reported **128 × 256 segments** on 11 November. These counts assume the units are pixels and each cabinet is upright, 128 pixels wide. At the inferred pitch, one cabinet measures about 50 × 100 cm and contains eight 64 × 64-pixel modules of about 25 × 25 cm each. If the cabinets are rotated, the corresponding grids would be 4 × 4, 2 × 4 and 3 × 4. If the reported units are millimetres, the segment count requires a separate pixel specification. An upright 128 × 256 cabinet holds 32,768 pixels. The installer’s cabinet model, orientation and count are open. [Segment report](Phone-HDMI-Playback.md#screen-segments) · [Close-up with tape](evidence/truck/14-led-pixel-closeup-tape.jpeg)

**Pixel pitch** is the distance between adjacent LED pixel centres. The close-up gives about **4.05 mm ± 4%**. The height calculation gives **2000 mm ÷ 512 = 3.90625 mm**, usually called **P3.91**. Both P3.91 and P4 fit the photo alone. P3.91 also fits the measured widths and the apparent cabinet seams. At P4, 512 rows would measure 204.8 cm and 2304 columns would span 921.6 cm. [Photo measurements](Phone-HDMI-Playback.md#photo-measurements)

## Where each pixel goes

Four sizes can differ during a single playback. The **source file** contains the original ad. A **composite file** places one or more copies on a canvas. The **HDMI frame** is the picture size the source actually transmits. The **panel map** assigns a rectangle of the controller’s picture to each physical face. An export changes the file, the phone or computer chooses the HDMI mode, and the TB60 configuration determines which LEDs receive each part. [HDMI placement record](Phone-HDMI-Playback.md#hdmi-placement-and-calibration) · [ViPlex Express V4.1.1, pp. 36–39](ViPlex-Express-User-Manual-V4.1.1.pdf#page=36)

The diagram unwraps the three faces onto one horizontal axis, increasing from the cab end of the left side, across the rear and toward the right-side cab. The photos support that direction. Each character spans 32 pixels horizontally, with partial blocks approximating the two small gaps. All regions run from y = 0 through y = 511. The table gives the exact edges. [Mirrored picture at the rear corner](evidence/truck/01-side-rear-phone-mirror.jpeg) · [Field video](evidence/truck/16-video-1.mp4)

```text
   0                               1024            1536                    2304
A  ███████████████████████████████▊▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒ ▐▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
B  ████████████████████████████████▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
   █ left                           ▒ rear          ▓ right
```

| Part of canvas | A · photographed ViPlex playlist widgets | B · inferred physical faces |
| --- | --- | --- |
| Left | x 0–1017, width 1018. [Left widget photo](evidence/viplex/left-video-region.jpg) | x 0–1023, width 1024 |
| Before rear | x 1018–1023, gap of 6 | Faces touch at x 1024 |
| Rear | x 1024–1535, width 512. [Middle widget photo](evidence/viplex/middle-video-region.jpg) | x 1024–1535, width 512 |
| Before right | x 1536–1584, gap of 49 | Faces touch at x 1536 |
| Right | x 1585–2303, width 719. [Right widget photo](evidence/viplex/right-video-region.jpg) | x 1536–2303, width 768 |

**Both layouts can describe the same truck.** Version A records where someone placed three videos in a working ViPlex playlist. An undersized widget can leave black pixels on a fully wired panel. Version B predicts the full LED surfaces from the tape measurements. The web converter’s fallback uses A, as the former mobile converter did. The phone calibration and web simulator start with B, explicitly unconfirmed. A saved web preset or a measured phone profile can supply different rectangles. [Web converter layout](../admin/src/pages/ScreenVideoPage/screenLayout.ts) · [Mobile converter layout](../mobile/src/features/screen/screenLayout.ts) · [Phone panel profile](../mobile/src/features/truck-screen/profile.ts) · [Simulator geometry](../admin/src/pages/SimulatorPage/truckScreen.ts)

**What the ViPlex photos also show.** The playlist is named `filme` and its title carries **(2304x512)**. Page 1 holds three separate video widgets with three different clip lists, totalling 721 s on the left, 474 s in the middle and 129 s on the right. Each face therefore loops on its own clock, and the three faces already showed different content. The ViPlex version and the source resolutions are not visible. Playing three clips at once from the TB60 is subject to the onboard decoding limits [below](#which-limits-apply-to-which-playback-path). [Left](evidence/viplex/left-video-region.jpg) · [Middle](evidence/viplex/middle-video-region.jpg) · [Right](evidence/viplex/right-video-region.jpg)

**If the controller stretches its whole input.** The calibration and simulator can also describe a TB60 that scales the full HDMI frame onto the 2304 × 512 canvas. Each face then reads a full-height rectangle. These are calculated from Version B and are not a reading from the truck. [Stretched layout](../mobile/src/features/truck-screen/profile.ts)

| HDMI frame | Left | Rear | Right |
| --- | --- | --- | --- |
| 1920 × 1080 | x 0–852, width 853, height 1080 | x 853–1279, width 427, height 1080 | x 1280–1919, width 640, height 1080 |
| 1920 × 1200 | x 0–852, width 853, height 1200 | x 853–1279, width 427, height 1200 | x 1280–1919, width 640, height 1200 |
| 1280 × 720 | x 0–568, width 569, height 720 | x 569–852, width 284, height 720 | x 853–1279, width 427, height 720 |

### Worked example with a 1920 × 1080 signal

Play a 2304 × 512 composite at **X = 0, Y = 0, 100%**, with one file pixel per HDMI pixel. The signal carries x = 0–1919 and all 512 content rows. **2304 − 1920 = 384** columns fall past its right edge. If the truck reads Version B at 1:1, the right face receives x = 1536–1919, the first 384 of its 768 columns. Its other 384 columns, about **150 cm**, stay dark. The unused 568 HDMI rows below the picture cannot carry those missing columns in that mapping. A different controller scaling or panel map changes the outcome. The iOS simulator reproduced the 384 px / 150 cm result. The vehicle’s negotiated mode is still unknown. [Phone calibration and simulator result](../mobile/README.md#screen-calibration)

With **fit to width**, 1920 ÷ 2304 scales the picture to about 1920 × 427. The old player also centred it vertically, placing its top near y = 327 in a 1080-row frame. A controller reading only the first 512 rows would then see dark upper rows and only part of the picture below. This illustrates how the lower-band symptom can arise. The truck photos and the later reconstruction are documented [below](#what-the-truck-tests-showed). [Old-player geometry](Phone-HDMI-Playback.md#photo-measurements)

### Covering every LED without ViPlex

In the project's vendor documents, custom EDID, the HDMI **Scale** switch, **Output Position** and the source-control modes (Manual, Scheduled, HDMI Preferred) are set only through ViPlex Express or ViPlex Handy. The owner does not use ViPlex, so treat these as fixed at whatever the truck has now. Only the installer can change them, with their own tools. A face is fully covered when the HDMI picture reaches every one of its LEDs **and** the copy placed there fills it.

**1. Get the picture to every LED.**

1. Press the TB60’s front **SWITCH** until its light is solid green. That is the HDMI (synchronous) source.
2. Connect the phone, open **Calibrare ecrane** and show **Cadre**. Each face must show its own name, the whole white border and all four yellow corners. A missing edge or corner means that part of the face gets no picture. The app reports the loss in pixels and centimetres.
3. Read the modes the TB60 offers in **Calibrare ecrane**. Without ViPlex the phone can only choose from this list. If one is at least 2304 px wide, pick it on iPhone in the **Calibrare ecrane** mode list, then press **Folosește cadrul …** and **1:1 din stânga-sus**. Picking a mode worked on a monitor on 2 December. That gives one HDMI pixel per LED.
4. If only standard modes such as 1920 × 1080 are offered, the app cannot light LEDs that the TB60 does not take from the picture. Try **Întins pe tot cadrul**, which describes a TB60 that already stretches its whole input. If **Cadre** then shows every border, the faces are covered, slightly softened by the resizing.
5. Otherwise ask the installer to remap the faces in NovaLCT, NovaStar’s separate setup tool, so all three read inside a 1920 × 1080 picture at one pixel per LED. Use the stacked layout below. Every phone offers 1920 × 1080, and the layout uses 1,179,648 of its 2,073,600 pixels. NovaLCT’s complex-screen editor lets cabinets be dragged or positioned in a table. Whether the installed cards allow this layout is for the installer to confirm, after exporting a backup. Then enter the same rectangles in **Calibrare ecrane**, check **Cadre** and confirm. Prepared playlist clips become 1536 × 1024. [NovaLCT V5.9.2, pp. 27–30](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=27)
6. If all faces are offset by the same amount, check NovaLCT **Coordinate** before moving **Toate panourile** in the app.

| Face | Contiguous, in a mode at least 2304 wide | Stacked, in 1920 × 1080 |
| --- | --- | --- |
| Left | 0, 0, 1024, 512 | 0, 0, 1024, 512 |
| Rear | 1024, 0, 512, 512 | 1024, 0, 512, 512 |
| Right | 1536, 0, 768, 512 | 0, 512, 768, 512 |

Rectangles are (x, y, width, height) in HDMI pixels. Both layouts assume the inferred native sizes. Neither has been tried on the truck.

**2. Fill each face.**

- In **Playlist HDMI**, set **Încadrare** to **umple, taie marginile** on every face. The automatic choice fills only when at most 25% would be cut, so a 16:9 ad gets black bars on the square rear by default. Filling the rear cuts 44% of a 16:9 ad’s width, so keep text and logos inside the central 1080 × 960 of a 1920 × 1080 master.
- For direct playback from a computer in **Redare pe ecran**, the composite must match the truck’s layout exactly. Use a web **Ecran camion** preset with the rectangles above, each set to cover. For the stacked layout use a 1920 × 1080 canvas.

**3. Check.** Show **Alb** to find dead modules, then play a real ad and walk around the truck. Before visiting, the web **Simulator ecran** can preview a layout from the frame and rectangles entered under **Semnal HDMI**.

## Controller connections and limits

| TB60 connection or setting | What it does |
| --- | --- |
| **HDMI IN** | Accepts a live HDMI 1.3 source in synchronous mode. The front **SWITCH** indicator is solid green in synchronous mode and off in internal/asynchronous mode. Pressing **SWITCH** changes between the two, so an accidental press takes the screens off the HDMI picture. Interlaced signals are unsupported. [TB60 V1.2.5, pp. 5–7](TB60-Specifications-V1.2.5.pdf#page=5) |
| **LED OUT 1–4** | Four gigabit RJ45 outputs send mapped pixel data to receiving cards. All four can be primary, or two primary with two backups. A screen can span several ports. Redundancy requires the matching wiring and configuration. [TB60 V1.2.5, pp. 3, 6](TB60-Specifications-V1.2.5.pdf#page=3) · [NovaLCT V5.9.2, pp. 27–35](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=27) |
| **HDMI OUT** | Provides an HDMI loop output, rated up to 1920 × 1200 at 60 Hz progressive. Both HDMI ports list HDCP 1.3/1.4. The truck’s LED cabinets receive data from **LED OUT**. [TB60 V1.2.5, pp. 6–7](TB60-Specifications-V1.2.5.pdf#page=6) |
| **ETHERNET, USB-B, Wi-Fi** | The separate gigabit control port connects the player to a computer, LAN or Internet connection. USB-B connects a control computer. Wi-Fi can provide a player hotspot (AP) or join a router (STA). For a direct wired PC connection the quick-start uses a DHCP service on the PC. NovaLCT has its own. On a router-managed LAN the router assigns addresses. [TB60 V1.2.5, pp. 4–7](TB60-Specifications-V1.2.5.pdf#page=4) · [Taurus quick start, connection and login panels](Taurus-Quick-Start-Guide-3rd-Generation-V1.0.2.pdf#page=1) |
| **RESET, ON/OFF, SIM and antennas** | Holding the front **RESET** button for **5 seconds restores factory settings**. Do not use it to clear a playback problem. The rear panel has the **ON/OFF** switch, the Wi-Fi antenna (2.4 GHz), 4G on COM 1, GPS on COM 2 and a reserved RF connector. The SIM slot is at the front. The 4G module is sold separately. [TB60 V1.2.5, pp. 5–7](TB60-Specifications-V1.2.5.pdf#page=6) |
| **USB-A, audio and sensors** | USB-A supports local media, file copying and firmware operations. The 3.5 mm audio output is fixed at 48 kHz. The vendor also specifies 48 kHz for embedded HDMI input audio when using the multifunction-card audio path. Two sensor sockets support compatible brightness or temperature/humidity sensors. Cellular, GPS and RF functions require suitable optional hardware. [TB60 V1.2.5, pp. 3–7](TB60-Specifications-V1.2.5.pdf#page=3) |
| **Controller power and environment** | V1.2.5 lists 100–240 V AC, 50/60 Hz, 0.6 A, 18 W maximum consumption, 25 W recommended supply power, −20 to +60 °C operating temperature, 0–80% RH non-condensing and IP20. Storage is −40 to +80 °C. The box is 274.3 × 139 × 40 mm and 1230.4 g. The vendor says not to wet or wash it. The truck was photographed at a car wash with a cabinet door open, so confirm where the TB60 sits. These are controller specifications. The panels’ power budget, weather rating, cooling and truck electrical drawings require installer records. [TB60 V1.2.5, pp. 9–10](TB60-Specifications-V1.2.5.pdf#page=9) · [Missing installation documents](README.md#supplier-dependent-documents) |

The TB60 has a quad-core ARM A55 at 1.8 GHz and runs Android 11. V1.1.0 states that third-party applications are unsupported, so the Camioane app belongs on a phone or computer connected to **HDMI IN**. Express has an advanced page for installing software, which does not establish vendor support for it. [TB60 V1.2.5, pp. 4 and 10](TB60-Specifications-V1.2.5.pdf#page=4) · [TB60 V1.1.0, p. 8](TB60-Specifications-V1.1.0.pdf#page=8) · [ViPlex Express V4.1.1, p. 83](ViPlex-Express-User-Manual-V4.1.1.pdf#page=83)

### Reaching the controller

| Need | What the documentation says |
| --- | --- |
| Computer | NovaLCT runs on Windows and needs the .NET Framework. Bring a Windows laptop for any mapping work. [NovaLCT V5.9.2, pp. 114 and 117](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=114) |
| Wired address | The factory static address is **192.168.0.10**, and the computer must be on the same segment. A direct NovaLCT cable connection needs DHCP enabled on the player and **Plug-in > DHCP Service** on the PC. The automatic re-addressing in Taurus 5.1.0+ works through ViPlex Express, so it does not apply here. [Express V4.1.1, pp. 7 and 11](ViPlex-Express-User-Manual-V4.1.1.pdf#page=7) · [Express V4.0.0, p. 7](ViPlex-Express-User-Manual-V4.0.0.pdf#page=7) · [NovaLCT V5.9.2, p. 7](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=7) |
| Wi-Fi hotspot | The default name ends in the last 8 digits of the serial number. V1.2.5 and Express 4.1.1 start it with the model, V1.1.0 and VNNOX 7.2.0 with “AP”. The password is on the SSID label. The hotspot and a router connection can run together. [TB60 V1.2.5, p. 5](TB60-Specifications-V1.2.5.pdf#page=5) · [TB60 V1.1.0, p. 4](TB60-Specifications-V1.1.0.pdf#page=4) · [VNNOX V7.2.0, p. 12](VNNOX-Standard-User-Manual-V7.2.0.pdf#page=12) |
| Login | The user is **admin**. The default password is on the SSID label. Older manuals print a shared default, so check whether this unit still uses one and ask the installer to change it. The password screens in the manuals are in ViPlex. [NovaLCT V5.9.2, p. 10](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=10) · [Handy V4.4.0, p. 16](ViPlex-Handy-User-Manual-V4.4.0.pdf#page=16) |
| ViPlex-only functions | Screen topology in ViPlex, downgrade, rendering mode, `.vnnoxbackup` configuration export and debugging logs need ViPlex’s Advanced Login. They are outside this setup. NovaLCT covers the screen configuration. [Express V4.1.1, p. 66](ViPlex-Express-User-Manual-V4.1.1.pdf#page=66) |
| Internet path | V1.2.5 uses wired, then Wi-Fi, then 4G. V1.1.0 says the networks coexist from firmware 4.5.0. [TB60 V1.2.5, p. 5](TB60-Specifications-V1.2.5.pdf#page=5) · [TB60 V1.1.0, p. 4](TB60-Specifications-V1.1.0.pdf#page=4) |
| NovaLCT cannot find the player | Check power and the Wi-Fi antenna, that both devices share a LAN or the hotspot, that the VPN is off, and the firewall. [Express V4.1.1, p. 10](ViPlex-Express-User-Manual-V4.1.1.pdf#page=10) |

### Which limits apply to which playback path?

| Path | Limits and practical meaning |
| --- | --- |
| **Live HDMI from phone or PC** | Standard input up to **1920 × 1200 at 60 Hz**, progressive. The TB60 receives frames. Clip length, file size, decoding and local storage depend on the source device. The manuals give no HDMI-specific clip-duration limit. [TB60 V1.2.5, p. 7](TB60-Specifications-V1.2.5.pdf#page=7) · [Vehicle playback notes](Phone-HDMI-Playback.md#resolution-and-file-limits) |
| **Custom HDMI timing** | EDID is the list of timings the controller advertises to the source. V1.2.5 gives custom width and height ranges of **512–4096 px** and a custom pixel-clock ceiling of **153 MHz**. Changing the EDID is documented only in ViPlex, which this project does not use. The phone therefore chooses among the modes the TB60 already offers. **2304 × 512** would be a candidate if the installer sets it. At 60 Hz its picture alone is **70.8 million pixels per second**, and about 78 MHz with reduced blanking (CVT-RB estimate). Both are calculations, well under 153 MHz. V1.1.0’s range of 512 × 512 to 4096 × 560 at 60 Hz also contains it. Record what the phone/adapter or computer actually selected, including refresh rate where available. [TB60 V1.2.5, p. 3](TB60-Specifications-V1.2.5.pdf#page=3) · [HDMI input, p. 7](TB60-Specifications-V1.2.5.pdf#page=7) · [TB60 V1.1.0, p. 6](TB60-Specifications-V1.1.0.pdf#page=6) |
| **Controller LED load** | **2,300,000 pixels** total, ordinary maximum width and height 4096 each. The 1,179,648-pixel working canvas is **51.3%** of the total. The project documents give no limit per LED OUT port for the TB60. NovaLCT shows the installed usage under **Port Capacity**. The separate ultra-long configuration lists widths up to 23,040 subject to its own constraints. Neither number establishes a phone output timing. [TB60 V1.2.5, p. 3](TB60-Specifications-V1.2.5.pdf#page=3) · [ViPlex Express V4.1.1, ultra-long configuration, p. 69](ViPlex-Express-User-Manual-V4.1.1.pdf#page=69) · [NovaLCT V5.9.2, p. 28](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=28) |
| **Onboard decoding** | V1.2.5 lists 1 GB RAM, 32 GB internal storage and simultaneous capacities of 1 × 4K, 2 × 1080p, 5 × 720p, 6 × 480p or 6 × 360p. H.264 goes up to 4096 × 2304 at 30 fps / 80 Mbps, HEVC to the same size at 60 fps / 100 Mbps. Bitrates are ideal-case ceilings. It also lists MPEG-4, VP8, VP9, JPEG, BMP, GIF, PNG and WebP with codec-specific limits. GIF reaches 1920 × 1088 at up to 10 fps at that size. Videos between 2K and 4K are treated as 4K. Pictures and the listed video codecs start at 64 × 64. H.264 files may be MP4, AVI, MKV or MOV, HEVC files MP4, MKV or MOV. The internal resolution must exceed the configured screen resolution. The mosaic section gives its default as 1080p, so a 2304-wide canvas needs the setting checked. The 4K claim concerns file decoding. [TB60 V1.2.5, p. 4](TB60-Specifications-V1.2.5.pdf#page=4) · [Media tables, pp. 10–11](TB60-Specifications-V1.2.5.pdf#page=10) · [Express V4.1.1, pp. 38 and 62](ViPlex-Express-User-Manual-V4.1.1.pdf#page=38) |
| **USB drive at the controller** | V1.2.5 lists FAT32/NTFS, drives of **2–128 GB**, and files **larger than zero and smaller than 4 GB**. Express supports plug-and-play with the drive attached, copy-and-play to local storage, and a separately enabled simple USB mode for numbered files. Those USB workflows are prepared or enabled in ViPlex, so they are not part of this setup. [TB60 V1.2.5, p. 7](TB60-Specifications-V1.2.5.pdf#page=7) · [ViPlex Express V4.1.1, pp. 16–17](ViPlex-Express-User-Manual-V4.1.1.pdf#page=16) · [Simple USB, pp. 60–61](ViPlex-Express-User-Manual-V4.1.1.pdf#page=60) |
| **Camioane Files upload** | Project default **100 MiB** (104,857,600 bytes). The configured ceiling is **2,147,483,647 bytes**. MP4 validation checks for a usable video stream, dimensions and positive duration. There is no configured maximum spot duration. Server media is downloaded as a whole file. [Upload configuration](../backend/src/config/files.ts) · [Uploaded files](../backend/README.md#uploaded-files) |
| **VNNOX cloud media** | Standard V7.2.0 lists a 5 GB cloud library, rejects dimensions below 48 × 48, and calls for transcoding above 4096 × 2304. Its appendix suggests 24/25/30 fps, roughly 8 Mbps at 1080p and 35–45 Mbps at 4K. These recommendations apply to that vendor workflow. [VNNOX V7.2.0, pp. 28–30](VNNOX-Standard-User-Manual-V7.2.0.pdf#page=28) · [Media guidance, p. 59](VNNOX-Standard-User-Manual-V7.2.0.pdf#page=59) |

**Check the installed revision before relying on a limit.** TB60 V1.1.0 lists H.264 at 60 fps, higher simultaneous counts (2 × 4K or 6 × 1080p), Ext4/FAT32 USB, custom EDID height up to 3680, and a downscale-only full-screen mode limited to 1920 × 1080 sources under its stated conditions. V1.2.5 changes those limits and refers detailed scaling boundaries to a separate guide. Taurus firmware V5.1.0 adds HDMI upscaling and configuration import/export. Its release requires NovaLCT 5.9.2+, Express 4.1.1+, Handy 6.0.0+ and VNNOX Care App 2.5.0+. The truck firmware and effect of its scale switch are open. Four documents the manuals rely on are not in the project: *HDMI Video Source Scaling Instructions*, *Ultra-Long-Screen Solution Configuration Guide*, *Multi-Screen Mosaic Configuration Guide* and the datasheet of the installed receiving card. [Older TB60 specification, pp. 4–9](TB60-Specifications-V1.1.0.pdf#page=4) · [Newer TB60 specification, p. 7](TB60-Specifications-V1.2.5.pdf#page=7) · [Taurus V5.1.0 release notes](Taurus-Firmware-Release-Notes-V5.1.0.txt)

## Preparing the artwork

Design for the person who can see **one face** as the truck passes. A design stretched around the whole truck can put a headline on the left and its phone number around the corner. For artwork composed by hand, use the measured shapes **2:1, 1:1 and 3:2**, keeping the complete message on each intended face. The Camioane converters currently take **one source clip** and let you frame its three copies individually. To use different material on each face, supply an already-composed file for direct playback, laid out to the truck’s rectangles. [Romanian LED guide, pp. 6–9](../Ghid%20ecrane%20LED%2C%20con%C8%9Binut%20%C8%99i%20scalare.pdf#page=6) · [Web converter](../admin/DESIGN.md#van-screen-video)

For a **1920 × 1080** source, assuming a fully visible Version B panel, **contain** centres the whole image and leaves black bars. **Cover** fills the face by cropping the source around its centre. Bar sizes below are on the LED surface. Crops are expressed in **source** pixels so the designer can place the artwork accurately. [Original framing examples, pp. 6–7](../Ghid%20ecrane%20LED%2C%20con%C8%9Binut%20%C8%99i%20scalare.pdf#page=6) · [Phone framing calculation](../mobile/src/features/truck-screen/profile.ts)

| Face | Contain · what stays black | Cover · what gets cut | Phone playlist’s initial choice |
| --- | --- | --- | --- |
| Left, 1024 × 512 | About 57 px on each side | 60 source rows at top and bottom, 11% of height overall | Cover |
| Rear, 512 × 512 | 112 px above and below | 420 source columns on each side, 44% of width overall | Contain |
| Right, 768 × 512 | 40 px above and below | 150 source columns on each side, 16% of width overall | Cover |

If all three faces use centred cover, the intersection visible on all three is **1080 × 960 at the centre of the 1920 × 1080 source**. The square rear limits the width and the wide left face limits the height. Leave space inside that rectangle for text and logos. The physical screen should show a circle as round. An oval indicates a proportion error somewhere between artwork, composition and controller scaling.

The existing creative guide suggests one short message, a prominent logo or call to action, bold readable type, strong contrast, slow motion and a clean loop. It estimates about **40 LED pixels of letter height at 15 m**, or **80 px at 30 m**, and suggests checking the result from the actual viewing distance. Fine 1–2 px strokes can disappear. Its rule of thumb for the closest comfortable viewing distance is the pitch in millimetres read as metres, about **4 m** here. It also asks for no strobing effects, because other drivers see the screens, and for one master per shape. At native size those are **1024 × 512, 512 × 512 and 768 × 512**. Large white fields raise glare and power demand, particularly at night. Use manual, scheduled or sensor-controlled **screen brightness** for the installation. Dimming the handset only affects the operator’s display. [Creative guidance, pp. 2, 7 and 8](../Ghid%20ecrane%20LED%2C%20con%C8%9Binut%20%C8%99i%20scalare.pdf#page=8) · [ViPlex Express V4.1.1, screen controls](ViPlex-Express-User-Manual-V4.1.1.pdf#page=39)

For a general-purpose source, the project uses H.264 MP4, even output dimensions and typically 30 fps. A 1920 × 1080 master is a practical starting point. Native conversion produces AAC when the source has audio. Browser exports can use Opus when AAC encoding is unavailable. On iOS the phone’s converter keeps 12 Mbps per 2304 × 512 picture and scales with the pixel count between 2 and 50 Mbps. Android uses its encoder’s default and the browser its high-quality setting. Phone playlist copies stay on the phone. Web results end in **(ecran camion – preset).mp4**. The HDMI players loop muted, so put the message in the image. Customer spot duration and delivery-format policy remain product decisions. [Mobile clip conversion](../mobile/README.md#clip-conversion) · [Web editor](../admin/README.md#video-editor) · [Business plan, open question O-20](../BUSINESS_PLAN.md)

## Playing an ad

| What the operator has | Where to go | What reaches the output |
| --- | --- | --- |
| Original ads for a phone playlist | **Calibrare ecrane**, then **Playlist HDMI** | The phone prepares one copy per physical face using its saved calibration. |
| An already-composed truck MP4 | Computer **Redare pe ecran** | The whole file is placed once. Start at X = 0, Y = 0, 100%. |
| One MP4 to convert and share | Web **Ecran camion** | A new MP4 contains three copies using the selected editor layout. |
| A framing or signal question before visiting the truck | Web **Simulator ecran** | A browser preview shows the clip, the HDMI frame and what each modelled face receives. |
| A show that should run from the TB60 | Publish remotely with VNNOX. ViPlex publishing and ViPlex-prepared USB playlists are not used here | The internal player runs its downloaded/copied media when the internal source is selected. |

### Phone playlist

1. Use the installed Camioane app on a video-output-capable phone with a compatible adapter and cable. The phone must expose a separate external display. The connector shape alone cannot establish that capability. The custom native player is available in Camioane development and production builds. Press the TB60’s **SWITCH** until it is solid green (HDMI) and complete [field calibration](#field-checklist-and-recording-sheet) for this combination. [Phone requirements](Phone-HDMI-Playback.md#phone-app-requirements) · [Mobile HDMI playback](../mobile/README.md#hdmi-playback)
2. Sign-in opens **Playlist HDMI**. Tap **Adaugă videoclipuri**, then choose **Adaugă din Poze**, **Adaugă din Fișierele telefonului** or **Adaugă din Fișiere (server)**. Local sources include supported MP4, MOV and M4V files. Server imports use MP4 and require a signed-in account with access. The offline preview can use local files. Each account keeps its ordered list, originals and prepared copies on this phone. [Playlist workflow](../mobile/README.md#playlist-hdmi)
3. Keep the app open for preparation. **Pregătește pentru ecrane** prepares pending clips. Each face initially uses cover while it loses at most 25% of a source dimension, otherwise contain. The calculation uses the visible physical area in centimetres, allowing rectangular input scaling to preserve proportions on the LEDs. Use **Încadrare** per face and **Previzualizează** to inspect the prepared file. A changed calibration or fit can mark clips **De refăcut**. Prepare them again. If a face has less than 64 HDMI pixels visible on either axis, preparation requires a corrected profile. [Phone panel and preparation calculations](../mobile/src/features/truck-screen/profile.ts) · [Playlist controls](../mobile/src/features/playlist/PlaylistScreen.tsx)
4. Press **Redă**. Prepared clips play at 0,0 and 100%, loop in order and work locally once downloaded. **Oprește** blacks the output and rewinds the list. Editing the list or reconnecting HDMI requires **Redă** again. Keep the app foregrounded and dim the handset for a show. On the iOS simulator, moving Home blacked the external picture while playback time advanced. Android 11+ implements a foreground playback service, older Android pauses on leaving the app, and actual lock behaviour depends on the device. Calls can interrupt either platform. A started playlist can continue locally past the one-hour login deadline while it stays open. Server access then requires sign-in. Calibration uses the session deadline. [Playlist and hardware verification](../mobile/README.md#playlist-hdmi) · [iPhone background observation](../mobile/README.md#iphone-background-playback)

**Already have a composite?** Play it from a computer in **Redare pe ecran**. The phone’s direct **HDMI test** and its **Ecrane camioane** converter were removed on 2026-12-03, once the playlist worked on the truck. Importing the composite into **Playlist HDMI** makes *each face show a reduced copy of the complete three-face composite*, subject to its fit. The playlist always prepares its input. [Playlist preparation](../mobile/src/features/playlist/prepareClip.ts)

**Direct placement.** **Redare pe ecran** places a composite with X/Y offsets and a scale. If the grid establishes that the controller samples from HDMI origin (ox, oy), place the image there. If a uniform controller enlargement by factor k is independently established, use 100/k percent to compensate. One global transform can correct only a common offset and scale. The phone playlist instead uses a per-phone panel profile. [Display playback](../admin/README.md#display-playback) · [Playlist calibration](../mobile/README.md#screen-calibration)

### Converting, simulating and playing from a computer

- **Web conversion.** Open **Ecran camion** as an administrator, choose a local MP4 or open a video from **Fișiere**, then preview each face. Select a shared preset or edit the canvas and regions. The photographed Version A preset starts with contain on all three. Canvas sides must be even, 16–4096 px. Region widths may be odd. **Convertește și salvează în Fișiere** exports a new file in the browser and uploads it. Shared presets are stored by the backend. [Web converter](../admin/DESIGN.md#van-screen-video) · [Preset rules and seeded layout](../backend/README.md#screen-presets)
- **Web simulator.** Open **Simulator ecran** or **Simulează** on an MP4. **Trei copii** models the phone playlist. **1:1** places the file once at the top left. **Automat** uses 1:1 for exactly 2304 × 512 and three copies otherwise. Under **Semnal HDMI**, enter the actual frame and each panel’s source rectangle. The view shows which LEDs go dark beyond the frame, losses in pixels and cm, and optional cabinet/module guides. This browser retains signal settings. **Întinde pe toată imaginea** works for frames 288–6144 px wide and 64–4096 px high, subject to each face staying at least 64 px. It models geometry only. Brightness, viewing angle and the truck’s actual routing require observation. [Simulator guide](../admin/README.md#truck-screen-simulator)
- **Computer HDMI output.** In **Redare pe ecran**, select a single MP4 or an ordered playlist. Extend the desktop to the TB60, choose **Deschide fereastra de redare**, move that window to the connected display if necessary, and select **Ecran complet** in it. The controller window stays on the computer. Check the displayed output frame, 1:1 placement, offsets, clipping and grid before pressing **Redă**. The operating system chooses the HDMI timing. Browser playlists are stored per account in this browser, and placement is stored per browser. Stop blacks the output. [Display playback](../admin/README.md#display-playback) · [Output controls](../admin/src/pages/DisplayPage/components/OutputPanel.tsx)

### Where each setting lives

| Setting | Stored | Lost or separate when |
| --- | --- | --- |
| Panel calibration and confirmation | Per phone, `truck-screen.json` | Another phone is used. Calibrate it again |
| Playlist HDMI list, originals and prepared copies | Per account on one phone, `hdmi-playlist/<userId>/` | Another account or phone. The server holds no playlist |
| Calibration grid | Session only | Stop, an error or expiry |
| Web screen presets | Shared on the server, administrators only | Deleted there. Phones do not read them |
| Simulator signal | Per browser, `camioane.simulator.v1` | Site data is cleared |
| **Redare pe ecran** placement | Per browser, `camioane.display-placement.v1` | Site data is cleared |
| **Redare pe ecran** playlists | Per account in one browser, IndexedDB `camioane-display` | Site data is cleared, or the browser reclaims storage |
| Source-control mode, EDID, Scale, Output Position, schedules | In the TB60, set through ViPlex, which the owner does not use | Factory reset. Ask the installer for the values and a backup |
| Brightness | In the TB60. NovaLCT or VNNOX can set it | Factory reset |
| Screen connection and card settings | In the TB60 and receiving cards | A new configuration is sent or saved. Export a backup first |

[Mobile storage](../mobile/README.md#playlist-hdmi) · [Profile storage](../mobile/src/features/truck-screen/profileStorage.ts) · [Simulator settings](../admin/src/pages/SimulatorPage/useSimulatorSettings.ts) · [Display placement](../admin/src/pages/DisplayPage/usePlacement.ts) · [Display playlists](../admin/src/pages/DisplayPage/playlistStore.ts) · [Preset API](../backend/README.md#screen-presets)

## Operating the controller

**Source selection.** Without ViPlex, select HDMI with the front **SWITCH** button: solid green is HDMI, off is the internal player. VNNOX can also switch the source remotely for a bound player. ViPlex’s **Current Source** page holds the control modes (**Manual**, **Scheduled**, **HDMI Preferred**), the input EDID and frame rate, the internal resolution and the Taurus HDMI **Scale** switch. On this truck they stay as the installer left them, so ask which mode is active. A scheduled mode could switch the screens back to internal content on its own. Recovery after cable loss and recovery when a phone freezes with a valid HDMI signal are separate field tests. Direct HDMI works with downloaded content without VNNOX or Internet access. [TB60 V1.2.5, p. 6](TB60-Specifications-V1.2.5.pdf#page=6) · [Video source switching API](api/api-180498657.md) · [ViPlex Express V4.1.1, pp. 36–39](ViPlex-Express-User-Manual-V4.1.1.pdf#page=36) · [Vehicle hardware checks](Phone-HDMI-Playback.md#first-hardware-check)

**Internal playback and publishing.** This project does not use ViPlex, so local publishing is out and remote publishing goes through VNNOX. For reference, ViPlex Express on Windows and ViPlex Handy on iOS/Android can discover and authenticate to a player on a local network. Prepare a solution at the screen’s canvas size, lay out pages and media, publish it, inspect transfer status, then select the internal source. ViPlex Express can store playlists locally on the controller for scheduled playback. Handy’s live view, screenshots, controls and transcoding support depend on the target model. Handy’s TU-series wireless mirroring and HDMI widgets have different hardware requirements. [ViPlex Express V4.1.1, pp. 22–33](ViPlex-Express-User-Manual-V4.1.1.pdf#page=22) · [ViPlex Handy V6.0.0, pp. 5–8](ViPlex-Handy-User-Manual-V6.0.0.pdf#page=5) · [Handy features by device](developer/ViPlex-Handy-User-Manual-V6.0.0.md)

**Brightness, blackout, freeze and power.** The controller can apply manual or scheduled brightness. Without ViPlex, set it in NovaLCT under **Settings > Brightness**, or through VNNOX for a bound player. Automatic brightness requires a compatible connected light sensor and logical sensor configuration. A black-screen command keeps the installation powered. NovaLCT **Freeze** holds the picture at a frame, and **Normal** restores ordinary output. Electrical power switching needs a wired, configured relay. Check these settings independently when the player is reachable and the screens appear dark or stuck. Installed sensors, relay channels, daytime/night-time setpoints and actual panel luminance have yet to be recorded. [NovaLCT V5.9.2, pp. 55–56](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=55) · [ViPlex Express V4.1.1, pp. 39–44](ViPlex-Express-User-Manual-V4.1.1.pdf#page=39) · [Sensor configuration, pp. 75–76](ViPlex-Express-User-Manual-V4.1.1.pdf#page=75) · [NovaLCT V5.9.2, pp. 85–93](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=85)

**More than one controller.** The vendor also uses “synchronous playback” for several players showing identical locally stored content in time. That feature requires compatible players, matching plans and synchronized clocks using NTP, GPS or RF. Optional modules are required for GPS/RF. Enabling it reduces simultaneous decoding capacity. Multi-player mosaic is another configuration with its own model, firmware, resolution and HDMI-chaining requirements. The three faces here share one TB60 and one live frame. [Taurus synchronous playback V1.6.7, pp. 4–6](Taurus-Synchronous-Playback-Implementation-Instructions-V1.6.7.pdf#page=4) · [TB60 V1.2.5, p. 5](TB60-Specifications-V1.2.5.pdf#page=5) · [ViPlex Handy V6.0.0, pp. 45–47](ViPlex-Handy-User-Manual-V6.0.0.pdf#page=45)

**What the receiving cards do.** A receiving card addresses modules according to their dimensions, rotation, wiring order and cabinet position. NovaLCT exposes card-dependent settings for LED refresh, grayscale and driver timing. For a service call, record the ad’s frames per second, the negotiated HDMI refresh in Hz, and the receiving card’s LED refresh setting separately. A 30 fps ad or a 60 Hz HDMI readout establishes only its own rate. For uneven brightness or colour between cabinets, NovaLCT manages brightness/chroma correction coefficients, including factory and application copies on supported cards. The phone’s panel calibration sets geometry. The installed refresh, driver IC, scan settings and correction data require the installer’s readback. [NovaLCT V5.9.2, module and cabinet setup, pp. 13–23](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=13) · [Card performance, pp. 36–42](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=36) · [Brightness and chroma calibration, pp. 45–53](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=45)

**Position and mapping controls inside the controller.** Several vendor settings can move or repeat the picture before any app setting matters. Read them and note the values before changing anything.

| Control | What it does |
| --- | --- |
| Handy **Output Position** | Sets the start position of the video output, in manual source mode. The older Handy manual calls it an offset position. ViPlex only, so ask the installer for its value. [Handy V6.0.0, p. 30](ViPlex-Handy-User-Manual-V6.0.0.pdf#page=30) · [Handy V4.4.0, p. 16](ViPlex-Handy-User-Manual-V4.4.0.pdf#page=16) |
| NovaLCT **Coordinate** | Sets the start position of the display image on the screen. [NovaLCT V5.9.2, p. 30](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=30) |
| Express **Scale** | On or off only, and on Taurus only for the HDMI source. It has no size fields. ViPlex only, so ask the installer for its value. [Express V4.1.1, pp. 38–39](ViPlex-Express-User-Manual-V4.1.1.pdf#page=38) |
| NovaLCT screen quantity | One screen when several ports feed parts of one picture, several when ports feed separate screens. Either choice shapes the panel map. [NovaLCT V5.9.2, p. 27](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=27) |
| NovaLCT blank areas | A blank position takes canvas space and lights nothing. [NovaLCT V5.9.2, pp. 28–29](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=28) |
| NovaLCT **Enable Mapping** and **Test Pattern** | Show the card connection information or a pattern on the LEDs, from the sending card, a port or a receiving card. [NovaLCT V5.9.2, p. 30](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=30) |

**Actions that can cost a show.** Leave these to the installer, with a backup saved first.

- **Reset the Starting Coordinate of Receiving Card**, offered when sending card settings to all cards, sets every card to (0, 0). Every card then shows the top-left of the picture. [NovaLCT V5.9.2, p. 22](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=22)
- **Send to HW** and **Save** in NovaLCT’s screen connection write the card layout to the hardware. [NovaLCT V5.9.2, p. 30](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=30)
- Never cut power during a firmware upgrade. The player restarts. A downgrade clears the database and keeps only the screen configuration and IP parameters. [Express V4.1.1, pp. 64–65](ViPlex-Express-User-Manual-V4.1.1.pdf#page=64)
- Holding **RESET** for 5 seconds erases the installation’s settings. [TB60 V1.2.5, p. 6](TB60-Specifications-V1.2.5.pdf#page=6)

**Other controller settings worth recording.** These are ViPlex settings, so record what the installer reports. A **Preset Image** plays if playlists are lost, and a **Startup Logo** can show at power-on. Both are JPG or PNG at the screen size. Color temperature on Taurus has three levels. Express keeps alarm and operation logs for the last 7 days and exports them as .xlsx. [Express V4.1.1, pp. 43, 60 and 71–72](ViPlex-Express-User-Manual-V4.1.1.pdf#page=60)

### Remote scheduling, monitoring and proof of playback

| Operator question | What the vendor documentation establishes |
| --- | --- |
| Can I deliver and schedule a solution remotely? | VNNOX requires a bound player, matching server region, Internet connectivity and account permissions. Offline delivery can wait for reconnection. Pages have validity periods and time slots. In VNNOX calendar overlaps the highest-priority time frame wins, while overlapping page slots follow page order. Local ViPlex playlist schedules have their own ordering. Check the player clock and time zone. The API also documents emergency insertion/cancellation and progress callbacks for normal publishing. [VNNOX V7.2.0, pp. 30–40](VNNOX-Standard-User-Manual-V7.2.0.pdf#page=30) · [Normal publishing](api/api-180502121.md) · [Emergency insertion](api/api-180502122.md) · [Local scheduling](developer/ViPlex-Express-User-Manual-V4.1.1.md) |
| Can I change or inspect a setting? | The vendor APIs document immediate and scheduled brightness, screen state and source switching, plus screenshot, volume, time and power functions. Many require advanced permission and are limited to the account’s workgroups. A successful send and a reported player setting are separate results. Use the running-status response or source-change notification to check execution. [Source switching](api/api-180498657.md) · [Runtime settings](api/api-186309730.md) · [Source-change notifications](api/api-186379152.md) · [Control catalogue](api/README.md) |
| Can I see where hardware failed? | With VNNOX Care binding and compatible reporting hardware, monitoring can expose controller and port status, receiving-card positions and redundancy, cabinet/module alarms, and sensor values such as temperature, voltage and fan state. A camera requires its own setup. Care topology is a readout that can corroborate an installer’s map. Care also reports the screen’s **width and height**, and the controller’s resolution and video source, which could check 2304 × 512 remotely. The resolution field is documented as empty on some versions. The actual truck’s installed reporting hardware and access entitlements are unknown. [Screen size and brightness](api/api-181820141.md) · [Controller operating parameters](api/api-188113043.md) · [Receiving-card topology](api/api-198265532.md) · [Cabinet/module monitoring](api/api-188115020.md) · [NovaLCT monitoring, pp. 74–85](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=74) |
| What proves that an ad played? | Track command acceptance, media download, player-reported playback and observed light on the physical face as four different events. A player screenshot captures a moment. Play reports identify what the player recorded. The cloud reports reach back three months, with at most 30 days per request and 7 for batch details. One VNNOX edition excludes the current day. Express can export a play log from the controller for up to 30 days, as .xls or .csv. The documentation provides no established per-ad proof for a phone’s external HDMI frames. A photo or on-truck observation can verify actual face visibility during a test. [Screenshot API](api/api-180502120.md) · [Single-player play details](api/api-188120581.md) · [Batch play reports](api/api-189311783.md) · [VNNOX V7.2.0, p. 56](VNNOX-Standard-User-Manual-V7.2.0.pdf#page=56) · [VNNOX V7.50.0, p. 27](VNNOX-Standard-User-Manual-V7.50.0.pdf#page=27) · [Express V4.1.1, p. 81](ViPlex-Express-User-Manual-V4.1.1.pdf#page=81) · [Business plan, §11](../BUSINESS_PLAN.md) |

Camioane currently provides file storage, presets, conversion, local HDMI playback and simulation. Automated campaign delivery to controllers and collection of playback records are product requirements awaiting integration. The vendor documentation covers more functionality than the project exposes. Binding, credentials/permissions, device identity, optional hardware and the supplier’s local-control SDK remain dependencies for those future workflows. [Current product capabilities](../admin/PRODUCT.md#capabilities-and-constraints) · [Hardware integration boundaries](developer/README.md#integration-boundaries) · [VNNOX account and resource management](VNNOX-System-Management-User-Manual-V1.1.0.pdf)

## What the truck tests showed

The 19 November 2026 photos show a phone feeding the TB60 over HDMI. ViPlex was used for the separate playlist-editor photos. The truck test used an older player that fitted and centred the video. No one recorded the negotiated timing or controller scale settings during that test. The rear-screen image below is useful because you can compare two different ads against the same physical edges. [Truck test record](Phone-HDMI-Playback.md#photos-of-the-car-2026-11-19) · [Rear screen with a different ad](evidence/truck/05-rear-head-on.jpeg)

<img src="evidence/truck/07-rear-white-margin-test.jpeg" width="420" alt="Rear LED face showing a large lit block at lower left, a dark gap, and a narrow lit strip at lower right during the phone HDMI test.">

| What the evidence shows | What it establishes or how to investigate |
| --- | --- |
| Phone controls and a continuous picture wrap around the truck. | The HDMI path reached the LEDs. The visible phone controls are evidence of system mirroring during that shot. For ad playback, use a separate external display with the Camioane controls on the handset. [Photo 01](evidence/truck/01-side-rear-phone-mirror.jpeg) · [Video 1](evidence/truck/16-video-1.mp4) |
| Video lights only a lower band on the sides and rear. On the rear the lit height is about 86–89 cm of 200 cm. | The previous player’s centring can account for a vertical displacement. The label “1920 × 1080” visible in the ad describes content. Determine the actual signal from the external-display readout and its grid. [Right side](evidence/truck/02-side-rear-open-cabinet.jpeg) · [Left side](evidence/truck/03-side-rear-lower-band.jpeg) · [Rear vertical tape, top](evidence/truck/08-tape-vertical-lit-area.jpeg) and [bottom](evidence/truck/09-tape-vertical-bottom-edge.jpeg) |
| Rear face, left to right, shows a lit block about 152 cm wide, a roughly 17 cm gap, then about 32–34 cm of light. | The repeat across different content points to placement or mapping. Compare the native HDMI grid with a known composite to isolate source framing. Estimates scaled from photos carry about ±2–5 cm uncertainty. [Rear head-on](evidence/truck/05-rear-head-on.jpeg) · [Margin test](evidence/truck/07-rear-white-margin-test.jpeg) · [Strip tape](evidence/truck/10-tape-horizontal-lit-edge.jpeg) |
| The left face shows about 20 cm dark at the cab end, a 21 cm dark band near the rear, and a **33 cm** lit block between that band and the rear corner. | The 29 November remeasurement corrects the former 67 cm estimate. The older estimate that the rear begins at HDMI x ≈ 891 depended on that reading. The corrected evidence favours investigating x = 1024 first. [Front edge](evidence/truck/13-tape-narrow-strip-edge.jpeg) · [Measured band](evidence/truck/12-tape-across-dark-gap.jpeg) · [Block](evidence/truck/06-side-rear-test-blocks.jpeg) · [Cross-corner detail](evidence/truck/04-side-rear-large-video.jpeg) |
| The cab end of the right face has about 74 cm dark. The tape’s start is outside the photograph. | This is weaker support for a picture that ends before reaching the far right. Video 1 gives a second estimate below. A native grid on that face gives a direct check. [Right edge tape](evidence/truck/11-tape-horizontal-panel-edge.jpeg) · [Right face in context](evidence/truck/02-side-rear-open-cabinet.jpeg) |
| Video 1 pans around the truck while what looks like the phone’s Photos app is mirrored. The picture first lights only a low band. After the owner zoomed in with two fingers, it fills the full height of all three faces and runs left, rear, right without repeating. The left face is lit to its cab end. On the right face its last lit pixels are about **220–226 cm** from the rear corner, leaving about **74–80 cm** dark at the cab. | **The TB60 puts the phone’s HDMI picture on all three faces at full height**, so the phone can light them. Only the right face’s cab end stayed dark. The edge is estimated from perspective in two frames, about ±5 cm. It agrees with the 74 cm tape reading although the source was system mirroring and not the Camioane player. That supports a picture ending near LED column 2112 whatever the app does. It does not give the HDMI mode. [Video 1](evidence/truck/16-video-1.mp4) |
| Video 2 shows the left face lit across its full width and height by one landscape picture. The panel above the cab stays dark. | The cab-end and band areas that were dark in other photos can light, so those gaps are not missing LEDs. The source of this picture was not recorded. [Video 2](evidence/truck/17-video-2.mp4) |
| A dark square about 25 × 25 cm lies along a lower edge inside lit content. | The corner post and the pocket in the frame resemble the rear end of the right face in photo 02. If so, it is the bottom row, second module from the rear corner, at x 1600–1663 and y 448–511 under Version B at 1:1. A module-sized fault is possible. Show a uniform white field across those same LEDs and compare with the grid and another clip. Record the cabinet/module location if the square stays dark. [Dark square](evidence/truck/15-tape-dark-square.jpeg) · [LED close-up](evidence/truck/14-led-pixel-closeup-tape.jpeg) |

**What the 2112 figure means.** A reconstruction fitted *after* the measurements places contiguous Version B faces from x = 0 and draws the 2304-pixel composite across about **2112 LEDs** (2112 ÷ 2304 ≈ 0.917). It predicts a 19 cm dark start at the left, the 21 cm band, the 33 cm block, rear widths of 150 / 17.5 / 32 cm, and a 75 cm dark end at the right. With an assumed frame height of 1056 it predicts about 85 cm lit vertically. These are fitted estimates. The data do not establish which device produced the scaling or what signal timing was on the cable. The November guide’s x ≈ 891 and its description of shared test/playlist placement predate the remeasurement and the per-panel playlist profile. [Corrected measurements and model](Phone-HDMI-Playback.md#photo-measurements) · [November guide, pp. 7–10](../Ghid%20ecrane%20LED%2C%20con%C8%9Binut%20%C8%99i%20scalare.pdf#page=7) · [Current calibration](../mobile/README.md#screen-calibration)

**What fits both axes.** The horizontal edges match Version A’s regions drawn at 2112 ÷ 2304. The left copy would span x 49–884, the middle region 939–1408 and the right region 1453–2112. The vertical reading adds something. The rear block and strip start at the same height, about 88 cm above the bottom edge in photo 07. Assuming a Version A composite, one with **contain on the left and cover on the middle and right** would put all three tops at y ≈ 293 and light about 85 cm. With contain on all three, the tops would be at y ≈ 293, 396 and 343. So the test composite was probably not contain everywhere. This is inferred and nobody recorded its settings. [Rear, head-on](evidence/truck/07-rear-white-margin-test.jpeg) · [Vertical tape](evidence/truck/08-tape-vertical-lit-area.jpeg)

At least three explanations remain, all calculated after the fact:

| Explanation | Fits | How to tell |
| --- | --- | --- |
| A frame with a 2:1 shape scaled equally on both axes. Examples are 2112 × 1056 at 1:1 and 1920 × 960 at 1.1 | Width, lit height | Read the negotiated mode |
| 1920 × 1080 scaled by 1.1, with the faces starting about 70 LED rows lower in the picture. **1920 × 1.1 = 2112** exactly | Width, lit height | Read NovaLCT **Coordinate** and the grid’s y at each top edge. Ask the installer for **Output Position** |
| 1920 × 1080 scaled by 1.1 across and about 0.89 down | Width, lit height | Check whether the circle in **Cadre** is round |

Scaling a centred 1920 × 1080 frame by 1.1 with no offset would light only about 60 cm, so that alone does not fit. A 2112 × 1056 mode at 60 Hz would need roughly 148 MHz with reduced blanking, inside the 153 MHz ceiling.

### If the picture looks wrong

| Symptom | First check | What to look at next |
| --- | --- | --- |
| All faces dark | Check external display detection, active **Play/Redă**, and whether the TB60’s **SWITCH** light is solid green (HDMI). Stop intentionally produces black. | On the TB60, **PWR** steady red indicates supply, **SYS** flashing every 2 s indicates normal OS, **RUN** every 4 s indicates no video source, and **RUN** every 0.5 s indicates normal FPGA operation. V1.1.0 lists no video source as every 1 s. **SYS** steady or off means an operating-system fault, and **RUN** steady or off an FPGA loading fault. **CLOUD** is off with no Internet, steady with Internet, every 2 s with VNNOX, every 1 s while upgrading and every 0.5 s while copying from USB. Check screen blackout/brightness and relay state. **CLOUD** tracks connectivity, which local HDMI can operate without. [TB60 V1.2.5, p. 8](TB60-Specifications-V1.2.5.pdf#page=8) · [TB60 V1.1.0, p. 7](TB60-Specifications-V1.1.0.pdf#page=7) · [Screen status](ViPlex-Express-User-Manual-V4.1.1.pdf#page=39) |
| All panels are shifted, letterboxed or cut on one edge | Compare file dimensions, negotiated mode, source placement and controller scaling. Turn on the native grid. | If the raw grid starts in the expected place but the video has bars, inspect contain/cover and the composite’s baked-in gaps. If the grid itself is cut, measure the rectangle on each face. [HDMI placement](Phone-HDMI-Playback.md#hdmi-placement-and-calibration) |
| Wrong label, repeated section, stretched circle or mixed neighbours | Display **Cadre** and compare the labelled borders with the physical faces. | Correct the per-phone rectangles for distinct sampled areas. If two faces read the same HDMI pixels, independent pictures require a controller map change. Read back the NovaLCT configuration first. [Phone calibration](../mobile/README.md#screen-calibration) · [NovaLCT screen connections](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=27) |
| Every card or face shows the same top-left part of the picture | Compare two faces on the grid. The same x,y labels on both confirm it. | Receiving-card starting coordinates may have been reset to (0, 0). Restore the saved configuration with the installer. [NovaLCT, p. 22](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=22) |
| All faces shifted by the same amount | Read the grid at each top-left corner. | Check NovaLCT **Coordinate**, and ask the installer for **Output Position** and **Scale**, before changing the phone profile. [Position controls](#operating-the-controller) |
| Sparkle, flicker or dropouts on one chain | Note whether it follows one cabinet row or one port. | Run NovaLCT **Bit Error Detection** and use **Locate**, then check that cable and card. [NovaLCT V5.9.2, pp. 102–103](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=102) |
| NovaLCT cannot find the player | Check power, antenna, network, VPN and firewall. | [Reaching the controller](#reaching-the-controller) |
| One face, cabinet or square remains dark on the white test | Confirm the white field reaches that location by checking the whole frame and known visible edges. | A fixed boundary at a cabinet or module seam calls for the installer to check its mapped port, receiving card, data chain and power. “No Screen” in NovaLCT can also mean the configuration needs to be read from the player. [NovaLCT monitoring](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=79) · [NovaLCT “No Screen”, pp. 116–117](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=116) |
| Playback stalls, the phone UI appears, or the picture disappears after locking | Bring the app to the foreground, check the selected external display, then press Play after any interruption or reconnect. | Compare the local looping sample with the suspect file. Observe the actual LEDs while dimming, locking and reconnecting. A phone progress indicator can advance while HDMI is black. [Phone hardware verification](../mobile/README.md#hardware-verification) · [Background observations](../mobile/README.md#iphone-background-playback) |

**What has been verified since the truck photos.** The 2304 × 512 converter produced an inspected H.264/AAC file on an iPhone 15 Pro Max. In a separate iOS 18.6 simulator test at 1920 × 1080, the calibration outlines, right-edge loss, mixed-source preparation, transitions and loop restart were checked. Those checks establish file and simulator behaviour. On 2 December the iPhone drove a 1080p monitor through an adapter: it read the offered modes, switched to 1280 × 720 and back, and showed **Grilă**, both **Cadre** layouts and 1:1 video where the app placed them. The playlist, long playback and interruptions were not tried. [Monitor check](Phone-HDMI-Playback.md#monitor-check-2026-12-02) Certifying a particular phone/adapter, Android runtime, TB60 scaling or an uninterrupted show requires a physical test of that combination. [Converter verification](../mobile/README.md#converter-implementation-and-verification) · [Simulator calibration checks](../mobile/README.md#screen-calibration)

## Field checklist and recording sheet

1. **Identify and record the installation.** Note the truck, date, phone/computer, OS, app build, adapter, cable and charging arrangement. Photograph the TB60 label and connected ports. Record firmware, source setting and any optional relays, sensors or network modules. In NovaLCT, read the current screen configuration and export a backup before changing settings. Capture the port sequence, card models, row/column orientation, start coordinates and redundant connections. Useful exports include screen connection `.scr`, system `.scfg` and the model-appropriate receiving-card `.rcfgx`, `.rcfg` or `.ncp`. Note **Port Capacity**, **Coordinate**, the screen quantity and any blank areas. **Enable Mapping** shows the card connection information. The **Orientation** pattern in **Plug-in > Test Tool** draws card and module lines from sizes you enter, through the computer’s HDMI output, so it checks a guess and does not read the wiring. Readback, sending settings and saving to hardware are separate actions. [NovaLCT V5.9.2, pp. 24–35](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=24) · [Test Tool, pp. 103–105](NovaLCT-Multimedia-Player-User-Manual-V5.9.2.pdf#page=104)
2. **Measure the signal before adjusting it.** Connect the source to **HDMI IN** and press **SWITCH** until it is solid green. Record the modes offered and the mode selected. In the phone app, **Calibrare ecrane** shows the readout, and on iPhone it can request one of the offered modes. Record whether a mode at least 2304 px wide is offered and actually selected. EDID, Scale, Output Position and the source-control mode can only be read in ViPlex, so record the installer’s values or mark them unknown. The browser depends on the computer’s display settings for this information. [Covering every LED](#covering-every-led-without-viplex) · [Phone calibration](../mobile/README.md#screen-calibration)
3. **Read each face using Grilă.** The native grid covers the negotiated frame independently of the clip. Lines are spaced 64 px apart, brighter at 128 px, coloured at 512 px, and labelled at 128 px intersections. Read the HDMI coordinates at each face’s top-left and bottom-right visible points. Note direction, any dark edge, any repeated area and whether coordinates increase as expected. Record a clipped or unreadable corner as such. Photograph each face head-on. [Native grid instructions](Phone-HDMI-Playback.md#hdmi-placement-and-calibration)
4. **Fit and confirm the panel frames.** In **Calibrare ecrane**, use **Folosește cadrul …** to adopt the current mode when appropriate. Start with **1:1 din stânga-sus** for contiguous 1:1, or **Întins pe tot cadrul** if measurements show the controller scales the whole input across the canvas. After a NovaLCT remap, enter the [stacked layout](#covering-every-led-without-viplex). Use **Toate** to move everything together, or select a face and adjust X, Y, width and height. The range **Cadre** prints ends one past the last pixel, so “x 1024–1536” covers 1024 through 1535. In **Cadre** verify each face’s own name, whole white border, four yellow corners, round circle and absence of magenta stripes. Confirm on the truck with the matching mode connected and **Cadre** displayed. Record any remaining loss. [Calibration controls](../mobile/src/features/truck-screen/CalibrationScreen.tsx) · [Expected pattern](../mobile/README.md#screen-calibration)
5. **Check the LEDs and the artwork separately.** Use **Alb** for a uniform field at 70% white and inspect any fixed dark square. Then return to video, play the known composite directly at 100%, and inspect edges and text on all faces. Re-prepare original playlist clips after calibration. Check a landscape source and a square or portrait one through a transition and back to the first clip. [Test pattern implementation](../mobile/modules/hdmi-player/ios/HdmiCalibrationView.swift) · [Playlist workflow](../mobile/README.md#playlist-hdmi)
6. **Check a show under operating conditions.** Run across multiple loops for at least ten minutes, including ten minutes with the handset dimmed. Record whether the LEDs keep moving, charging and heat behaviour, pause/stop, a call, background/lock, cable unplug/reconnect and explicit Play. After reconnect, check the negotiated mode again. Test local clips with Internet unavailable and a started playlist across session expiry. If the installer set **HDMI Preferred**, record separately what happens on cable removal and when a connected source stops updating. [Mobile hardware checks](../mobile/README.md#hardware-verification) · [Source fallback checks](Phone-HDMI-Playback.md#first-hardware-check)

### Session record

Use one copy of the tables per truck and source combination. Enter observations directly from the session. For pixel rectangles, **(x, y, width, height)** starts at the top-left in HDMI pixels. If a corner reading is the **last visible pixel**, add one when converting the coordinate difference to a width or height. For example, x = 1024 through 1535 inclusive is 512 pixels wide.

| Record on site | Observed value |
| --- | --- |
| Date, truck, operator, photo/video references | |
| Phone/computer, OS, Camioane build, adapter, cable and charging | |
| TB60 revision and firmware, NovaLCT version, backup reference | |
| SWITCH light, and the installer’s EDID, Scale, Output Position and source-control mode | |
| NovaLCT Coordinate, screen quantity, blank areas, Port Capacity | |
| TB60 location, weather exposure, label and network login tested | |
| Offered modes, selected width × height, Hz where exposed, mode after reconnect | |
| Playlist profile/frame and confirmation state, or **Redare pe ecran** X/Y/scale | |
| Data and power routing, card/cabinet models, pitch, segment units and orientation | |
| Loop/dim/lock/call/expiry/reconnect observations, elapsed time, operator action | |

| Physical face | Port and card chain | HDMI top-left / last visible bottom-right | Final (x, y, width, height) | Border, corners, circle, stripes, dark area and photo |
| --- | --- | --- | --- | --- |
| Left · Stânga | | | | |
| Rear · Spate | | | | |
| Right · Dreapta | | | | |

The most informative outstanding records are the **NovaLCT screen connection export** and **three head-on photographs of the native grid with the negotiated mode recorded**. Together they can resolve how the LEDs are wired and where each face samples the incoming frame. The installer is also the source for panel and power-supply models, load ratings, cooling, mounting, cable routes, service procedures and calibration backups. [Outstanding installation records](README.md#supplier-dependent-documents)

## Source inventory

| Collection searched | Where to find the originals |
| --- | --- |
| Truck measurements, HDMI history and visual evidence | The dated field record includes the photo measurements and corrections. Evidence includes 15 truck stills, two field videos, three ViPlex screenshots and seven photos from the 2 December monitor check. `PHOTO-2026-11-19-15-14-50.jpg` is a byte-identical copy of photo 02. The separate creative photo is an example of advertising artwork. The photos and videos show people and a number plate, so check before sharing them outside the project. [Field record](Phone-HDMI-Playback.md) · [Truck evidence](evidence/truck/) · [ViPlex screenshots](evidence/viplex/) · [Creative example](evidence/creative/) |
| Existing LED and artwork guide | The 11-page Romanian guide covers LED construction, signal, scaling, creative guidance and the operator checklist as of 26 November. Use the later dated field and app records for revised measurements and playback behaviour. Superseded points: the rear starting at x ≈ 891, the 67 cm block, one placement shared by test and playlist, a 1080 × 1080 safe square (now 1080 × 960), contain as the app’s only default, the whole app staying on Version A, and playback with the app in the background. [Original guide](../Ghid%20ecrane%20LED%2C%20con%C8%9Binut%20%C8%99i%20scalare.pdf) |
| NovaStar hardware and software | 14 vendor PDFs, including both TB60 specifications, both Express and Handy editions, the NovaLCT manual and release notes, Taurus quick-start and synchronization guides, three VNNOX Standard editions and System Management. The archive also includes the Taurus firmware release text. [Manuals and source provenance](README.md) · [Per-edition notes](developer/README.md) · [Source manifest](sources.json) |
| NovaCloud / VNNOX / VNNOX Care | The 74 local vendor API and schema pages cover onboarding, permissions, player settings, publishing, schedules, control, reports, notifications, screen topology and alarms. Snapshot retrieved 10 November 2026. [API and schema index](api/README.md) |
| Camioane software and requirements | Repository, package, design and product documentation were searched for screen behaviour. The current converter, simulator, native calibration and player implementations resolve differences between older guides and the working tree. [Mobile](../mobile/README.md) · [Admin](../admin/README.md) · [Backend presets](../backend/README.md#screen-presets) · [Product scope](../admin/PRODUCT.md) · [Business requirements](../BUSINESS_PLAN.md) |
