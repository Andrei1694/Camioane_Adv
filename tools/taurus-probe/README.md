# Taurus probe

A read-only command-line check of the truck's NovaStar TB60 over the local
network. It finds the player, signs in, and prints what the owner can't see
without ViPlex:
- whether the player is showing HDMI or its built-in player
- the HDMI timing it advertises (EDID) and the modes it offers
- scaling and output offset
- the LED canvas and receiving-card layout
- receiving-card versions and brightness

It ends with checks against the 2304 × 512 canvas the apps assume.

It uses [`@novastar/taurus`](https://github.com/sarakusha/novastar/tree/main/packages/taurus),
an unofficial, reverse-engineered client (MIT). The version is pinned at 0.4.1.
Its tests use a T60, and nobody has confirmed it on a TB60 yet. NovaStar's
official T-SDK has to be requested from the supplier.

## What it never does

The probe sends only read requests. It doesn't change the video source,
scaling, offset, EDID, brightness or screen layout. It doesn't upload files,
apply receiving-card configuration or firmware, or touch calibration. The
library can do all of those; `src/readPlayer.ts` lists the only calls the
probe makes.

## Setup

Use Node.js 24+.

```sh
cd tools/taurus-probe
npm ci
cp .env.example .env   # then fill in TAURUS_PASSWORD
```

The device login user is `admin`. Its password is printed on the player's SSID
label unless the installer changed it; older manuals print a shared default.
Keep the password in `.env` (ignored by Git) rather than on the command line.

## Reaching the player

The computer must be on the same network as the TB60:
- **Wi-Fi hotspot:** the network name ends in the last 8 digits of the serial
  number, and its password is on the SSID label.
- **Wired control port:** the factory static address is `192.168.0.10`, so give
  the computer an address on `192.168.0.x`.

Turn off any VPN. On macOS, allow Node through the firewall if it asks, since
discovery replies come back over UDP.
[Reaching the controller](../../hardware_docs/Truck-LED-Screens-and-Signal.md#reaching-the-controller)
has the details.

## Run

```sh
npm run probe                                   # broadcast discovery, then read
npm run probe -- --host 192.168.0.10            # ask one address
npm run probe -- --out reports/tb60.json        # also save the readings
npm run probe -- --host 192.168.0.10 --sn <SN>  # sign in when discovery is silent
```

Without `TAURUS_PASSWORD` the probe only lists the players that answer.

## Ports and protocol

The library uses three ports:
- **UDP 16601:** discovery.
- **TCP 16606:** management. It uses TLS when the player's privacy mode is on.
  Certificate checks are off because the player uses a self-signed
  certificate.
- **FTP:** reported by discovery, but the probe never uses it.

The register protocol on TCP 5200, which NovaLCT uses, is not touched.

## Output

The printed report numbers ports and cards from 1, like the TB60's
**LED OUT 1–4** labels. The JSON in `--out` keeps the library's zero-based
indices. Reports go in `reports/`, which Git ignores, because they contain the
player's serial number. The discovery `key` field is left out of the JSON.

## Check

```sh
npm run typecheck
```
