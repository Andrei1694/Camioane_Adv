import { TaurusVideoMode, TaurusVideoSource } from '@novastar/taurus';
import type {
  TaurusLedScreenConfiguration,
  TaurusPlayerInfo,
  TaurusResolution,
  TaurusVideoSources,
} from '@novastar/taurus';

import type { PlayerReport, ReadResult } from './readPlayer.ts';

// The combined canvas photographed in ViPlex and assumed by the apps. See
// hardware_docs/Truck-LED-Screens-and-Signal.md#where-each-pixel-goes.
const EXPECTED_CANVAS = { width: 2304, height: 512 };

function line(text = '') {
  console.log(text);
}

function heading(text: string) {
  line();
  line(text);
}

function field(label: string, value: string) {
  line(`  ${label}: ${value}`);
}

function failed(result: ReadResult<unknown>): result is { ok: false; error: string } {
  if (result.ok) return false;
  field('Could not read', result.error);
  return true;
}

function resolution({ width, height, frameRate }: TaurusResolution) {
  return `${width} × ${height} @ ${frameRate} Hz`;
}

function videoModeName(mode: TaurusVideoMode) {
  switch (mode) {
    case TaurusVideoMode.HdmiPreferred:
      return 'HDMI preferred (falls back to the internal player when HDMI drops)';
    case TaurusVideoMode.Manual:
      return 'Manual (stays on the selected source)';
    case TaurusVideoMode.Scheduled:
      return 'Scheduled (the player switches sources on a stored schedule)';
  }
}

function videoSourceName(source: TaurusVideoSource) {
  return source === TaurusVideoSource.Hdmi
    ? 'HDMI (synchronous)'
    : 'Internal player (asynchronous)';
}

function onOff(value: boolean) {
  return value ? 'on' : 'off';
}

export function printPlayer(player: TaurusPlayerInfo) {
  heading(`Found ${player.productName || 'Taurus player'} "${player.aliasName}" at ${player.address}`);
  field('Serial number', player.sn);
  field('Model ID', String(player.modelId));
  field('Platform', player.platform || 'not reported');
  field('Canvas reported by discovery', `${player.width} × ${player.height}, rotation ${player.rotation}`);
  field('Management port', `${player.tcpPort} (${player.privacy ? 'TLS' : 'plain TCP'})`);
  field('FTP port', player.ftpPort === undefined ? 'not reported' : String(player.ftpPort));
  if (player.loginedUsernames?.length) {
    field('Signed in now', player.loginedUsernames.join(', '));
  }
}

function printVideo(report: PlayerReport) {
  heading('Video source');
  if (!failed(report.videoConfiguration)) {
    const configuration = report.videoConfiguration.value;
    field('Policy', videoModeName(configuration.mode));
    field('Selected source', videoSourceName(configuration.source));
    field('Scaling', onOff(configuration.scaling));
    field('Output offset', `X ${configuration.offset.x}, Y ${configuration.offset.y}`);
  }
  if (report.currentVideoSource.ok) {
    field('Showing now', videoSourceName(report.currentVideoSource.value));
  } else {
    field('Showing now', `could not read (${report.currentVideoSource.error})`);
  }
}

function printSources(sources: TaurusVideoSources) {
  for (const source of sources.sources) {
    const kind = source.internal ? 'built-in player' : source.connected ? 'signal present' : 'no signal';
    line(`  ${source.name || `Source ${source.source}`} (${kind})`);
    line(`    Current: ${resolution(source)}`);
    if (source.supportedResolutions.length) {
      line('    Offered modes:');
      for (const mode of source.supportedResolutions) {
        line(`      ${mode.width} × ${mode.height} @ ${mode.frameRates.join(', ') || '?'} Hz`);
      }
    }
    line(`    Custom resolution: ${source.supportsCustomResolution ? 'supported' : 'not supported'}`);
    const hdmi = source.hdmi;
    if (hdmi) {
      line(`    HDMI limits: width ${hdmi.minWidth ?? '?'}–${hdmi.maxWidth ?? '?'}, height ${hdmi.minHeight ?? '?'}–${hdmi.maxHeight ?? '?'}, pixel limit ${hdmi.pixelUpperLimit ?? '?'}`);
    }
  }
}

function printHdmi(report: PlayerReport) {
  heading('HDMI input');
  if (report.hdmiInputResolution.ok) {
    field('Advertised to the source (EDID)', resolution(report.hdmiInputResolution.value));
  } else {
    field('Advertised to the source (EDID)', `could not read (${report.hdmiInputResolution.error})`);
  }
  if (!failed(report.videoSources)) printSources(report.videoSources.value);
}

function printScreens(configuration: TaurusLedScreenConfiguration) {
  for (const screen of configuration.screens) {
    line(`  Screen ${screen.id}: ${screen.size.width} × ${screen.size.height} px, offset (${screen.offset.x}, ${screen.offset.y}), ${screen.receivingCards.length} receiving-card regions on ${screen.portNumber} ports`);
    const regions = [...screen.receivingCards].sort((a, b) => a.x - b.x || a.y - b.y);
    for (const card of regions) {
      line(`    Port ${card.port + 1}, card ${card.connection + 1}: x ${card.x}–${card.x + card.width - 1}, y ${card.y}–${card.y + card.height - 1} (${card.width} × ${card.height})`);
    }
  }
}

function printLedScreen(report: PlayerReport) {
  heading('LED screen (physical canvas, independent of HDMI)');
  if (!failed(report.ledScreenConfiguration)) printScreens(report.ledScreenConfiguration.value);

  heading('Receiving cards');
  if (failed(report.receivingCards)) return;
  for (const card of report.receivingCards.value) {
    const model = card.modelId === undefined ? 'model ?' : `model 0x${card.modelId.toString(16)}`;
    const versions = `FPGA ${card.fpgaVersion ?? '?'}, MCU ${card.mcuVersion ?? '?'}`;
    line(`  Port ${card.port + 1}, card ${card.receivingCard + 1}: ${card.error ?? `${model}, ${versions}`}`);
  }
}

function printBrightness(report: PlayerReport) {
  heading('Brightness');
  if (!failed(report.brightness)) {
    const brightness = report.brightness.value;
    field('Level', brightness.ratio === undefined ? 'not reported' : `${brightness.ratio}%`);
    if (brightness.brightness !== undefined) field('Raw value', String(brightness.brightness));
  }
  field('Ambient light sensor', report.ambientBrightness.ok
    ? String(report.ambientBrightness.value)
    : report.ambientBrightness.error);
}

function printTruckChecks(report: PlayerReport) {
  heading(`Checks against the ${EXPECTED_CANVAS.width} × ${EXPECTED_CANVAS.height} truck canvas`);
  const screen = report.ledScreenConfiguration.ok
    ? report.ledScreenConfiguration.value.screens[0]
    : undefined;
  if (screen) {
    const matches = screen.size.width === EXPECTED_CANVAS.width
      && screen.size.height === EXPECTED_CANVAS.height;
    field('LED canvas', matches ? 'matches' : `differs: ${screen.size.width} × ${screen.size.height}`);
  }
  const hdmi = report.videoSources.ok
    ? report.videoSources.value.sources.find((source) => !source.internal)
    : undefined;
  if (!hdmi) return;
  const wide = hdmi.supportedResolutions.filter((mode) => mode.width >= EXPECTED_CANVAS.width);
  field(
    `Offered HDMI modes at least ${EXPECTED_CANVAS.width} wide`,
    wide.length ? wide.map((mode) => `${mode.width} × ${mode.height}`).join(', ') : 'none',
  );
  const maxWidth = hdmi.hdmi?.maxWidth;
  if (hdmi.supportsCustomResolution && maxWidth !== undefined) {
    field('Custom mode can reach the canvas width', maxWidth >= EXPECTED_CANVAS.width ? 'yes' : `no (max ${maxWidth})`);
  }
}

export function printReport(report: PlayerReport) {
  printVideo(report);
  printHdmi(report);
  printLedScreen(report);
  printBrightness(report);
  printTruckChecks(report);
}
