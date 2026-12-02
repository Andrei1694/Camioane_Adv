import type {
  TaurusBrightness,
  TaurusClient,
  TaurusLedScreenConfiguration,
  TaurusReceivingCardAddress,
  TaurusReceivingCardVersion,
  TaurusResolution,
  TaurusVideoConfiguration,
  TaurusVideoSource,
  TaurusVideoSources,
} from '@novastar/taurus';

export type ReadResult<T> = { ok: true; value: T } | { ok: false; error: string };

export interface PlayerReport {
  videoConfiguration: ReadResult<TaurusVideoConfiguration>;
  currentVideoSource: ReadResult<TaurusVideoSource>;
  videoSources: ReadResult<TaurusVideoSources>;
  hdmiInputResolution: ReadResult<TaurusResolution>;
  ledScreenConfiguration: ReadResult<TaurusLedScreenConfiguration>;
  receivingCards: ReadResult<TaurusReceivingCardVersion[]>;
  brightness: ReadResult<TaurusBrightness>;
  ambientBrightness: ReadResult<number>;
}

async function read<T>(call: () => Promise<T>): Promise<ReadResult<T>> {
  try {
    return { ok: true, value: await call() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function receivingCardAddresses(
  configuration: TaurusLedScreenConfiguration,
): TaurusReceivingCardAddress[] {
  const addresses = new Map<string, TaurusReceivingCardAddress>();
  for (const screen of configuration.screens) {
    for (const card of screen.receivingCards) {
      addresses.set(`${card.port}:${card.connection}`, {
        port: card.port,
        receivingCard: card.connection,
      });
    }
  }
  return [...addresses.values()];
}

/**
 * Reads the player's settings one request at a time. Every call here is a
 * read request (protocol action 5). Never add a set*, apply*, load*,
 * inspect*, upload or FTP call: those change the player or open the
 * register connection on TCP 5200.
 */
export async function readPlayer(client: TaurusClient): Promise<PlayerReport> {
  const videoConfiguration = await read(() => client.getVideoConfiguration());
  const currentVideoSource = await read(() => client.getCurrentVideoSource());
  const videoSources = await read(() => client.getVideoSources());
  const hdmiInputResolution = await read(() => client.getHdmiInputResolution());
  const ledScreenConfiguration = await read(() => client.getLedScreenConfiguration());
  const receivingCards: ReadResult<TaurusReceivingCardVersion[]> = ledScreenConfiguration.ok
    ? await read(() =>
        client.getReceivingCardVersions(receivingCardAddresses(ledScreenConfiguration.value)),
      )
    : { ok: false, error: 'Skipped because the LED screen configuration could not be read' };
  const brightness = await read(() => client.getBrightness());
  const ambientBrightness = await read(() => client.getEnvironmentBrightness());

  return {
    videoConfiguration,
    currentVideoSource,
    videoSources,
    hdmiInputResolution,
    ledScreenConfiguration,
    receivingCards,
    brightness,
    ambientBrightness,
  };
}
