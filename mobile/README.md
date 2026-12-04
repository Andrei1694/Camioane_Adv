# Camioane Driver (mobile)

An Expo (React Native) app for the LED-screen trucks. It signs in with an existing account, keeps the session in the device's secure storage, prepares videos for the truck's three LED panels, and plays them as a looping HDMI playlist on Android and iPhone builds. The backend has no route, shift or fleet API yet, so the account sheet explains that assignments are unavailable.

Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router, TanStack Query and Zustand.

## Accounts

There is no registration. An administrator creates accounts on the web dashboard's Users page (`../admin`). ADMIN, OPERATOR, DRIVER and USER can all open the mobile app, including **Playlist HDMI**. File visibility remains controlled by the server's existing permissions; enabling a mobile role grants no access to another account's files.

Sign in with `admin` / `admin` to open an offline Operator preview without a backend login. It works in every build, including a Release build installed on a phone with no Metro server or API. The app remembers this local Operator preview for 30 days from sign-in, even across restarts without signal. The preview stores its deadline on the phone and has access only to local tools. Signing out clears it immediately. Development mode prefills these values and mentions them on the sign-in screen; Release builds show empty fields. Replace the fields with your real account details to use normal sign-in.

## Development

Requirements: Node.js 24+ and npm. To run the app, use either the Expo Go app on a phone on the same Wi-Fi as your computer, or an iOS Simulator (macOS with Xcode) or Android emulator (Android Studio).

Native development on this machine uses the deployed Railway API. For a local backend, follow `../backend/README.md`. Start the app from `mobile/`.

```sh
npm ci
npm start
```

For clip preparation and HDMI, install a development build as described below, then open the development server from that app. To preview sign-in in Expo Go, run `npx expo start --go`; Expo Go displays an explanation instead of enabling the native converter and HDMI player. The browser can't prepare clips or play on HDMI either.

To run the same driver app in a browser:

```sh
npm run web
```

Open `http://localhost:5173`. This uses the same port as the admin dashboard, so stop the dashboard first if it is running. For browser sign-in, point the app at a backend that already allows this origin (see API address below). Browser sessions use the current tab's `sessionStorage`, survive reloads, and end when the tab closes. Native apps continue to use secure device storage.

### API address

Release uses `https://camioaneadv-production.up.railway.app` from the tracked `.env.production`. On this machine, the ignored `.env.local` sets the same `EXPO_PUBLIC_API_BASE_URL` for native development. Metro embeds this public value in the bundle. Restart Metro after changing it, and rebuild to change an installed Release app.

For browser development, Railway does not allow localhost origins. Set `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000` in `.env.development.local` and run `npm run web` against a local backend that allows the page's exact origin (`FRONTEND_ORIGIN`). Expo SDK 58 gives this file priority over `.env.local` and the shell in development. Remove the development override to use Railway again. Native apps send no browser origin. Without either local file, development falls back to Metro’s host (the page’s host on web) on port 3000.

## Sign-in and sessions

- The app signs in with `POST /users/mobile/login` and checks the account with `GET /users/me` before any signed-in screen renders. It checks again when the app returns to the foreground with a valid token. A failed network recheck keeps the verified screens and local playback mounted.
- The phone securely stores the access token, renewal credential and original 30-day deadline. Before a server request, it silently renews short-lived access when needed. Reopening or renewal never moves the deadline. Sessions saved by an older build keep their original one-hour expiry until the next sign-in.
- Expiry signs you out unless playback has started on the open Playlist HDMI screen. That screen keeps local controls until you leave, including after Pause, Stop, an interruption or HDMI disconnection. Protected requests and server imports are blocked after expiry. Leaving then signs you out. Rejected renewal, a repeated 401, or manual sign-out ends playback.
- If the initial check or renewal fails because the API is unreachable, the app keeps the saved account. Tap **Reîncearcă** when signal returns, or **Ieși din cont** to clear it. For a cold start without signal, use the offline preview with its own prepared playlist.

## Checks

```sh
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android --platform ios --output-dir /tmp/camioane-export
npx expo export --platform web --output-dir /tmp/camioane-web-export
```

`npm run lint` prints nothing when there are no issues. The export check bundles both platforms with Metro without a device. There is no test runner yet.

## Builds

`ios/` and `android/` are generated from `app.json` (Continuous Native Generation) and not committed. Use EAS Build (`npx eas-cli@latest build`) or `npx expo prebuild` followed by `npx expo run:ios|android`.

For a local development build, use Node.js 24+ and run one of these from `mobile/`:

```sh
# Android Studio, an Android SDK, and its bundled JDK are required.
npm run build:android -- --device

# macOS, Xcode 27+, CocoaPods, and device signing are required for a physical iPhone.
npm run build:ios -- --device
```

These commands generate the native projects, compile the app, install it on the selected device, and start Metro. Later JavaScript-only changes only need `npm start`. Rebuild after changing native code or dependencies; rerun `npx expo prebuild` after changing app configuration or the HDMI config plugin. Do not edit generated native projects by hand.

The tracked native integration lives in `modules/hdmi-player`. Expo autolinks that local module. Its config plugin adds a separate iOS external-display scene while preserving Expo's phone scene; iOS 27+ also registers a scene accessory at runtime. Android uses a `Presentation` with Media3 ExoPlayer. iOS uses `AVQueuePlayer`, `AVPlayerLooper`, and an external `AVPlayerLayer`. Expo Go cannot load this custom module, and web does not provide HDMI playback.

Before a production build:

- Check the embedded `EXPO_PUBLIC_API_BASE_URL` against the Railway HTTPS address above. Release builds require HTTPS.
- Confirm the placeholder `ios.bundleIdentifier` and `android.package` (`com.camioane.driver`) in `app.json`. They can't change after the app is published.

The icon and splash come from `../assets/app-icon/`. The iOS icon is flattened onto white because the App Store rejects icons with transparency.

## Clip conversion

Playlist HDMI composes every clip for the truck on the phone (see [Playlist HDMI](#playlist-hdmi)). The rendering code it reuses lives in `src/features/screen/`: `renderVideo` writes the composed MP4, `screenLayout.ts` holds the centred contain/cover `placement` maths, `Preview` plays the playlist's clip preview and `videoFiles` manages temporary cache copies. Output sides must be even numbers from 64 to 4096 px (`resolutionLimits`), the same limits the native converters enforce.

The **Ecrane camioane** editor (`/screen`) and the direct **HDMI test** (`/hdmi-test`) that used to share this code were removed on 2026-12-03, after Playlist HDMI worked on the truck. The dated records below that mention them are kept as history.

The local `modules/screen-video` Expo module uses AVFoundation with the same Core Image compositor for iOS preview and asset-reader/writer export. Android shares a custom video effect between ExoPlayer and Media3 Transformer at the HDMI module's Media3 version (1.11.1), with encoder resolution fallback disabled. Native files stay on disk rather than being loaded wholesale into JavaScript. Session and job identifiers discard stale callbacks. Rebuild both native development apps after adding or changing this module; Expo Go cannot load it.

The iOS compositor renders black when AVFoundation requests a time with no source frame, such as an initial empty edit or an audio-only tail. These valid timeline gaps must not be treated as decoding failures. Reader/player errors still fail normally, and the export session is bounded by the original asset duration. Audio and video use separate reading/writing queues so a blocked read cannot starve the other track. Cancellation runs on a separate control queue and waits for both media queues to drain before settling the conversion promise and allowing temporary-file cleanup.

iOS frame-reading fix verified on 2026-11-19: the reported 1:51 MP4 had its first video frame at 0.04 seconds. The rebuilt app converted it completely on the physical iPhone 15 Pro Max, and cancellation followed by another complete conversion worked without losing the source, framing or previous result. The exported H.264/AAC file was 2304 × 512; an extracted frame showed all three regions and black gaps. Its video/container duration was 111.32 seconds, matching the source video track; the source container reported 111.331791 seconds. Apple decoded both original and exported audio from 0 through 111.291791 seconds, confirming that the decoded audio duration was retained. Type checking, lint, Android/iOS bundle exports and the signed iOS build passed; Swift concurrency and dependency warnings remain. No automated tests or log inspection were used.

## HDMI playback

1. Install a development or Release build and sign in.
2. Connect a video-output-capable phone through a compatible HDMI adapter. For the truck, connect to the TB60's **HDMI IN** and select its HDMI/synchronous input using the controller's existing tools.
3. Open **Calibrare ecrane** to check the frame and the panels, then **Playlist HDMI** to prepare and play clips.

USB-C alone does not guarantee video-output support; screen-mirroring-only adapters may not expose a separate display. The resolution shown is the output mode negotiated by the phone and adapter, not the dimensions of a video file. The native player doesn't stream from the API, set custom HDMI timings or configure TB60 mapping or scaling.

While playing, **Întunecă ecranul telefonului** covers the phone with black at minimum brightness while HDMI keeps playing. Press and hold anywhere for one second to show controls and restore brightness. Ordinary taps do nothing; screen-reader users can activate the overlay with a double-tap. Android Back also wakes the controls.

Use the dim control to keep the controls covered during playback. iPhone can also be locked while HDMI continues; Android must remain unlocked. A new dim operation is available only while actually playing, but buffering preserves an existing or pending dim operation and keeps the phone awake. The controls automatically return and brightness restoration is attempted when playback pauses, stops or fails, HDMI disconnects, the app goes into the background, or you leave the screen (including sign-out and session expiry). Brief iOS overlays that only make the app inactive keep dim mode enabled. On iOS, waking restores the saved brightness; Android returns to the system brightness setting. If dimming fails, the controls stay visible and an error appears.

Leaving iPhone foreground mode restores the phone brightness and closes the dim overlay without pausing HDMI. Dim mode uses the native `expo-brightness` module, so rebuild the development app after adding or updating it. It is unavailable on web. If the app is killed while dimmed on iOS, brightness may stay low until the phone is next locked. For unattended truck use, Guided Access on iOS or app pinning on Android can keep controls restricted; keep the phone connected to a charger.

On both platforms, calibration passes the login expiry in epoch milliseconds to `start(sessionId, expiresAt)`. Playlists pass null because JavaScript manages their deadline. Calibration also uses the saved preview deadline when signed in offline. The native `prepare(sessionId, uris, startIndex = 0)` promise resolves on playable readiness, rejects after media failure cleanup, and is cancelled by replacement, release, or module destruction. Status events reserve `loading` for initial preparation and report `buffering` only while an explicit Play request is waiting for media. Pause, Stop, interruption, disconnection, and backgrounding on Android below API 30 clear that request; late native events cannot resume it or replace the stopped/error state. Rebuild the development app after changing this native contract; a JavaScript reload alone is insufficient.

### HDMI placement, modes and test pictures

The native session API adds `setPlacement(id, x, y, scale)`, `setPattern(id, pattern, panels)` (`off`, `grid`, `panels` or `white`) and `setMode(id, width, height)` (iOS only), rejecting stale/expired sessions and invalid values. Status adds `video` (display size or null), `placement`, `modes`, and `pattern`. iOS observes each current item's `presentationSize`, including queue advances, and uses manual pixel-to-point layout with `.resize` and overscan compensation disabled (checked in the iOS 27 SDK). Android accounts for pixel aspect ratio and uses fixed pixel dimensions with top-left gravity and translation. Calibration and the playlist can select a mode, on iOS. Playlist HDMI always calls `setPlacement` with 0, 0 and 100% right after `start`, because its clips are already composed in HDMI pixels. Anything beyond the HDMI frame is cropped, never fitted or centred.

**Grilă** in Calibrare ecrane draws a grid in native HDMI pixels: 64 px lines, brighter 128 px lines, coloured 512 px lines, `x,y` labels every 128 px and a 2 px frame border. Test pictures are never saved: each visit to the calibration starts at **Oprită**, and the native player also clears them on Stop, a terminal error or session expiry.

The [truck calibration procedure](../hardware_docs/Phone-HDMI-Playback.md#hdmi-placement-and-calibration) explains how to read each panel’s corners. Enter the readings and settings in the [session record](../hardware_docs/Truck-LED-Screens-and-Signal.md#session-record). The owner doesn't use ViPlex, so a custom EDID is not available. [Covering every LED without ViPlex](../hardware_docs/Truck-LED-Screens-and-Signal.md#covering-every-led-without-viplex) gives the options with the modes the TB60 already offers.

Placement verification on 2026-11-26: Node 24 type checking, lint and Android/iOS/web exports passed; Android debug APK and the iOS simulator development app built successfully. The rebuilt simulator app loaded the 2304 × 512 sample without autoplay. In its exposed 720 × 480 external mode, Play, X +64, Y −64, fit width (31.25%), calibration-grid status, Stop clearing the grid, invalid X=4097 rejection, reset, persistence after reopening and the playlist's saved-placement summary were exercised. The browser test and playlist retained their unavailable states. The simulator controls were restored to X=0, Y=0, 100%.

Limits of this verification: the current Device Hub/runtime continued reporting a 720 × 480 mode after requesting 1920 × 1080; external video/grid pixels and the exact 384 px crop at 1920 × 1080 were not visually verified. Android installed on the emulator, but its UI was not accessible through the available controls, so secondary-display runtime checks remain pending. Mixed-size playlist transitions and real truck corner readings remain pending. Physical iPhone installation was blocked by the locked phone and then deferred at the owner's request. Builds retained existing dependency/concurrency warnings; no tests were added and no application/device/Metro logs were inspected.

### iPhone background playback

**Keep the app open during a show.** On 2026-11-29, on an iOS 18.6 simulator with a 1920 × 1080 external display, going Home turned the external display black while the player kept advancing; the picture returned with the app. Whether an iPhone with an adapter behaves the same is unverified, so the app now asks users to keep it open and dim the phone instead.

The HDMI config plugin merges `audio` into `UIBackgroundModes`; regenerate iOS and rebuild after changing it. The audio session activates only when Play succeeds and deactivates on Pause, Stop, failure, or release. Mixing allows other apps to play audio while this video stays muted. No silent helper track, background task loop, or phone video view is added. Calls and other system interruptions may still pause playback and require Play in the foreground. Unplugging HDMI also pauses; reconnecting requires Play.

App-owned cached videos use file protection that permits reads after the first device unlock, so looping can read the file while the phone is locked. Original documents and bundled assets are not modified. Force-quitting or iOS terminating the app ends playback. Apple's [background playback policy](https://developer.apple.com/documentation/avfoundation/avplayer/audiovisualbackgroundplaybackpolicy) is best effort; verify moving HDMI video on the intended phone/adapter/display while another app is open and after the phone fully locks before recording hardware support.

Background playback implementation verified on 2026-11-18: type checking, lint, all three platform exports, and the signed iPhone build passed. The installed app's Info.plist contains the media background mode. The rebuilt app opened on the connected iPhone 15 Pro Max, and the HDMI screen loaded flower.mp4 to Ready to play with the updated instructions. No external display was connected; continued video while switching apps/locking, interruptions, and native expiry while locked remain unverified. Physical HDMI checks remain deferred at the user's request. No automated tests were added or modified.

### Screen calibration

Open **Calibrare ecrane** from the playlist home with HDMI connected. The profile is a
per-phone setting in `Paths.document/truck-screen.json`: the HDMI frame and, for each
panel, the rectangle of that frame its whole LED surface shows. It starts as the native
layout (left 1024, back 512 and right 768 px wide, 512 px high, side by side from 0,0) and
stays **unconfirmed** until you confirm it on the truck.

1. Choose **Folosește cadrul …** if the current HDMI mode differs from the profile's. On
   iPhone you can pick an offered mode; one at least 2304 px wide fits the whole canvas.
2. Show **Cadre**. Each panel must show its own name, the whole white border, all yellow
   corners and a round circle, with no magenta stripes.
3. Otherwise move **Toate** or one panel, with numbers or −64…+64 px steps. Use
   **Întins pe tot cadrul** when the TB60 scales its whole input onto the canvas.
4. Press **Confirm**, then prepare the playlist again. **Alb** (70% white) shows dead
   modules; **Grilă** shows raw HDMI coordinates.

LEDs outside the HDMI frame stay dark. The app says how many pixels and centimetres, and
fits clips into the visible part. Two panels reading the same HDMI pixels is a controller
mapping problem the app can't correct. A reconnected display starts in its preferred mode,
so iOS is asked once per connection for the calibrated one.

Verification on 2026-11-29: Node 24 type checking, lint, Android/iOS/web exports, Android
Kotlin compilation of both native modules and a Release simulator build passed. On an iOS
18.6 simulator with a 1920 × 1080 external display (`xcrun simctl io <device> screenConfig
--display=2 geometry 1920x1080`), the panels picture matched the profile and the cut right
panel was reported as 384 px / 150 cm. H.264, silent vertical, rotated HEVC, HLG HDR and
120 fps test clips imported from Photos and their prepared copies had panel and picture
edges on the computed pixels. A 35-second recording of the external display showed every
transition and the loop restart without a black frame, and the list survived reinstalling.
Stretching to the full frame, re-preparing after recalibration, the preview, disconnecting
and reconnecting also worked. Photos once opened on the external display, because Expo and
React Native present from any foreground scene; the HDMI window now sends pickers and alerts
to the phone, and four later openings across reconnections stayed there. Two H.264 clips
encoded by x264 from flat colours showed wrong greens in the simulator, in Photos too; the Mac
decodes the same files correctly.

Server imports were checked against a local HTTPS stub of `/users` and `/files`: a server clip
was downloaded, prepared and listed with Photos clips; a framing change marked it
**De refăcut**, and removal deleted its original and prepared copy.

Not verified: the TB60's mapping, the real HDMI mode, an iPhone with an adapter, locking a
real phone, Android runtime behaviour, and server imports from the real backend.

The [monitor check on 2026-12-02](#hardware-verification) has since shown **Grilă**, both
**Cadre** layouts, choosing an offered mode and 1:1 placement working on the iPhone with an
adapter. The TB60, the playlist on a real display, locking and Android remain unverified.

### Playlist HDMI

Sign-in opens **Playlist HDMI**. Tap **Adaugă videoclipuri**, then choose from **Poze** (Photos), the phone's
files (MP4, MOV or M4V, including HEVC, HDR and rotated clips), or from **Fișiere** on
the server (MP4, plus MOV for published campaign videos; requires a real account with access to those files). The local preview
account supports phone imports only. Phone and server clips share one list.

Every clip is then converted on the phone into an H.264 MP4 with one copy per LED panel,
at the positions saved in [Calibrare ecrane](#screen-calibration). Only prepared clips
are played. Keep the app open while clips are prepared: backgrounding cancels the
conversion, and **Pregătește pentru ecrane** resumes it. The first preparation picks
each panel's framing from the clip's shape: fill while at most 25% is cropped, otherwise
show the whole clip. Tap the clip row to open its actions. **Încadrare** changes it per panel and **Previzualizează** plays the
prepared file on the phone. Changing the calibration or framing marks the affected clips
**De refăcut**. Photos renders slow-motion clips at their edited speed.

Under **Repetare**, **Playlist** repeats the full list in order (the default), **Videoclip** repeats the current clip, and **Fără repetare** stops after the last clip. Anterior/Următor selects which clip repeats. The phone remembers the mode and repeated clip per account. If that clip is removed, its next playable successor repeats, wrapping to the first clip if needed. An empty playlist waits for a playable clip.

Use Redă/Pauză, Oprește, Anterior/Următor and the row actions **Mută mai sus**, **Mută mai jos** and **Elimină**. Every edit
preserves the current item where possible. Adding, preparing, reordering, framing and removing keep the truck playing; when the prepared clips change, the list reloads and the current clip restarts from its beginning. After Pauză or Oprește, press Redă. Oprește blacks
out HDMI and rewinds the repeated clip, or the first clip in the other modes. The account and action sheets keep playlist focus. Opening **Calibrare ecrane** or signing out ends playlist playback.

On iPhone and Android, the bar below the clip name shows elapsed time and duration.
Drag to choose a time and lift your finger to move the truck video there. A paused
clip holds the selected frame. If the playlist advances during the drag, the bar
follows the new clip and releasing your finger leaves it playing.
The native methods `getProgress(sessionId, clipToken)` and `seek(sessionId, clipToken, seconds)`
use the token from HDMI status to identify the current pass through a clip.

Website campaign videos appear after admin approval. Signed-in drivers, operators and administrators on both routes receive them. When a truck joins or reconnects, it imports missing approved MP4 and MOV originals, newest approval first. It selects that clip when prepared unless another clip is set to repeat. The native player inserts older clips into its queue while keeping the current clip at its playback position. Pauză and Oprește are remembered for that account on the phone until Redă. Reviewing a campaign or uploading its video does not start a fleet import.

For ordinary uploads, while the playlist is on screen with a signed-in account, the app asks the server for its 10 newest files every 5 seconds. The first check only records where to start. Each MP4 uploaded after it is downloaded, prepared and added to the end of the list, one per check and oldest first. In **Videoclip** mode the new clip joins the playlist while the selected clip keeps playing. In the other modes, preparing the upload selects it for playback immediately, even before the first Redă. After Pauză or Oprește it waits for Redă. A failed download is retried on the next checks, up to three times; cancelling it skips the file. Uploads made while the app was closed, or before the first check, are added by hand from **Adaugă din Fișiere (server)**. For ordinary files, drivers and operators only see their own uploads, so the phone must use the account that uploads the clips, or an administrator account. The check stops in the local preview, after the login expires, while another screen is open and while the phone is locked or the app is in the background. iOS does not allow the preparation in the background, so a locked phone catches up once it is unlocked; a clip whose preparation was interrupted is prepared again, not downloaded twice. While the playlist plays, the phone does not lock by itself: use **Întunecă** for a black phone screen instead of locking it. A manually locked iPhone keeps the current clip playing on HDMI, but new videos wait for the unlock.

Each account has its own permanent `Documents/hdmi-playlist/<userId>/playlist.json`
with originals in `videos/` and composed copies in `prepared/`. Lists saved before
preparation existed load as not prepared. Restarting or signing out does not erase the list. Removal
waits for native file readers to detach. iOS marks the playlist directory excluded
from backup and permits its videos to be read after the first unlock. There is no
backend playlist endpoint. Server downloads remain local copies. An active admin can review all uploads. Drivers and operators can import published campaign videos and their own ordinary uploads. Advertisers see their own files. Clips added in offline preview belong to that preview account.

Rebuild the native app for the new playlist API and Android manifest/service.
Once the native player first reports playing or buffering, the open playlist can keep playing local clips past the fixed 30-day sign-in deadline in either mode. Pause, Stop, a call or a disconnected cable keeps that ability until you leave the playlist. You can press Redă to resume. Server files require a fresh sign-in after expiry. A playlist that has never started signs out at expiry. iPhone supports background playback.
On Android 11+ a mediaPlayback foreground service keeps playback active when the
activity backgrounds, with an ongoing **Playing on HDMI** notification that opens
the app. No runtime notification prompt is added; on Android 13+ the notification
may be absent from the drawer without permission. A local wake lock and the
presentation's keep-screen-on flag prevent automatic sleep while playing. Earlier
Android versions retain foreground-only playback. Reconnecting in background
waits for the app to return and requires Play. **Manual locking can still blank
HDMI on Android; dim the phone screen instead until the phone/adapter has been verified.**

Playlist implementation verified on 2026-11-26: Node 24 type checking and lint
passed, as did Android/iOS/web exports, Android HDMI Kotlin compilation and
manifest processing, and an unsigned iPhone app build. Browser local preview
sign-in, Playlist HDMI's unavailable state, reload returning to sign-in, and
navigation through the existing screen editor and HDMI test worked. Xcode emitted
existing toolchain/dependency warnings. Installing the signed build on the paired
iPhone was blocked because it needed unlocking for development services; hardware
checks were left pending at the user's request. No Android device was connected.
Persistent imports, server downloads with a real account, actual multi-item HDMI
output, background/lock playback, session expiry and adapter compatibility remain
unverified on hardware. No automated tests were added or modified.

On 29 November 2026, the Railway Release build was installed and launched on the iPhone 15 Pro Max. A deliberate invalid simulator login showed Railway’s “Invalid email or password” response. With a two-minute local token and a 1920 × 1080 simulated display, playback survived a failed foreground recheck and token expiry. Pause, Stop and Play still worked after expiry, server import was disabled, and leaving signed out. A never-started playlist signed out at expiry. A server 401 during playback signed out and turned the simulated output black. Real-account server downloads, Android runtime and the truck display require separate verification.

On 3 December 2026, the redesigned app ran on the iPhone 16 Pro and 11-inch iPad Pro simulators. In the offline Operator preview, two MP4s imported from Photos, prepared and looped on a simulated 720 × 480 HDMI output. Opening the source sheet kept playback running. Changing the framing marked a clip for preparation again. The dimmed phone woke after a one-second press. Switching the calibration frame to 720 × 480 with the 1:1 template exposed the cropped faces, and fitting the rectangles to that frame removed the crop warning. Calibration stayed unconfirmed. The review also covered the largest iOS text size and the centered iPad layout.

### Hardware verification

Use the [truck field checklist and recording sheet](../hardware_docs/Truck-LED-Screens-and-Signal.md#field-checklist-and-recording-sheet) to capture the negotiated mode, the corners visible on each face, and the result after reconnecting.

Compilation and simulator checks cannot establish physical HDMI compatibility. On each test phone, check:

- No display connected: Play is disabled and the phone never shows video.
- Connect before opening the playlist and while it is already open; both show the display and its resolution.
- Play for at least ten minutes, crossing multiple loop boundaries. Check fitting, black bars, muted audio, and phone controls without a preview.
- Dim while playing and leave the phone dimmed for at least ten minutes across loop boundaries: HDMI continues, the phone stays awake and black at minimum brightness, and ordinary taps do not wake it.
- Press and hold for one second to wake; controls and the earlier iOS brightness or Android system brightness return. Repeat with the screen reader's activate gesture and Android Back.
- While dimmed, disconnect HDMI, switch apps, and open Calibrare ecrane after waking: controls return and brightness is restored. Switching apps on iPhone and Android 11+ must keep HDMI moving; older Android must pause. Also check sign-out and session expiry cleanup, including during a pending dim operation.
- The dim button is disabled unless playback is playing and controls are not busy. It is absent on web.
- Pause, resume, and Stop; Stop must black out HDMI and the next Play must start from the beginning.
- During buffering, confirm that Pause and Stop still work, an existing dim overlay and keep-awake remain active, and playback recovers without another Play. Starting a new dim operation must remain disabled until video is playing.
- Interrupt native playback while dimmed: controls and brightness return, status says Paused, and ending the interruption does not resume playback. Check that late player events after Stop or a decoder failure cannot change the terminal state.
- On Android, add or change another presentation display while playing: the current valid output must remain selected. Removing it may select another eligible display, but the new output stays black until Play.
- Disconnect/reconnect on either platform: require an explicit Play to resume. On Android 11+, go Home and switch apps: HDMI must keep moving, with the playback service active. Verify the notification opens the app (also test denied notification permission), and the phone does not time out. Check manual lock separately: record whether HDMI blanks and use dimming if it does. Older Android must pause when backgrounded. On iPhone, switch apps and fully lock the phone for at least ten minutes: HDMI must keep moving across loop boundaries, with several prepared clips. Unlock/return must preserve playing, paused, or stopped state without restarting the video.
- Open and dismiss Control Center or a brief system alert on iOS while dimmed: playback continues and dim mode remains enabled unless the app actually backgrounds.
- Playlist: add several device MP4s and server MP4s; verify download progress/cancel, preview-account restrictions, up/down reorder and removal. Kill and relaunch, sign in to the same account, and confirm order and files persist. Switch accounts and confirm isolation.
- Playlist: loop at least twice through every item; check next/previous with playing, paused and stopped intent, including wrapping. Remove the playing item and the last item; verify readers detach before file deletion and output stays black until the new list is ready. An edit made while playing must keep or resume playback; one made while paused or stopped must still require Play. Adding an unprepared clip must not blank HDMI.
- Playlist server check: in **Playlist** mode with playback running, upload an MP4 from the admin Files page with the same account and confirm it downloads and prepares without stopping playback, then plays at once, followed by the top of the list. Repeat with the list never started, paused and stopped: it plays at once in the first case and waits for Redă in the other two. Upload two in a row and confirm each plays when it arrives, in upload order. Turn off data during a download and confirm the retry. Leave for Calibrare ecrane, upload, return, and confirm the upload is still added. With playback running and Întunecă on, leave the phone for longer than its Auto-Lock time and confirm it stays unlocked and still picks up an upload. Lock the phone during a preparation, unlock, and confirm the clip is prepared again and plays without a second download.
- Playlist: add an unsupported later item and confirm the error names it; on iOS preflight fails before playback, while Android detects decoder support on transition. Verify recovery by removing the item or retrying preparation.
- Playlist: background/lock the iPhone across item boundaries, including silent MP4s. After Play, let the token expire while backgrounded. Verify playback continues, server import is disabled on return, and Pause/Play, Stop/Play and cable reconnection still work. Leave the playlist and verify sign-out. With playback never started, verify ordinary expiry. On Android, Pause, Stop, HDMI removal and leaving the screen must remove the notification.
- Interrupt network access after a successful session check, background the app and return. The same screen and playback should remain. Before expiry, repeat with a server 401 and verify sign-out and stopped playback.
- Playlist: leave or sign out during picker/download/preparation; no stale session may resume or delete permanent playlist files. Reconnect HDMI while backgrounded and verify return + Play is required.
- Repeat on the actual TB60 installation and confirm its input/mapping separately.

Software verification on 2026-11-18: type checking, Oxlint, and Android/iOS/web bundle exports passed. The Android HDMI module compiled, and unsigned iPhone and simulator builds completed with the latest HDMI source; Xcode emitted toolchain/dependency diagnostics. On the rebuilt iOS simulator, local preview sign-in, HDMI screen entry, picker cancellation, and leaving/reopening the screen worked. Browser preview sign-in, the unavailable HDMI state, Back, and sign-out worked. No automated tests were added or modified. External playback, buffering recovery, interruptions, multi-display switching, and ten-minute looping were not exercised; physical HDMI/TB60 checks were deferred at the user's request.

Monitor check on 2026-12-02: the Release build installed on 29 November drove an Acer 1920 × 1080 monitor from the iPhone 15 Pro Max. The app read the display and its 14 offered modes, switched to 1280 × 720 and back from **Calibrare ecrane**, and placed `flower.mp4`, the 2304 × 512 truck video, **Grilă** and both **Cadre** layouts where expected. The playlist, ten-minute dimmed playback, reconnecting, switching apps and locking were not tried. Results and photos: [Monitor check](../hardware_docs/Phone-HDMI-Playback.md#monitor-check-2026-12-02).

Record actual results here after connecting hardware; no physical device/adapter combination is certified by this change:

| Platform | Phone / OS | Adapter / cable | HDMI mode | 10-minute loop | Reconnect / lifecycle | TB60 result |
| --- | --- | --- | --- | --- | --- | --- |
| Android | Pending | Pending | Pending | Not verified | Not verified | Not verified |
| iPhone | iPhone 15 Pro Max, iOS not recorded | Not recorded | 1920 × 1080 on a monitor; 1280 × 720 also selected | Not verified | Not verified | Not tested |
