import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

import { discoverTaurusPlayers, TaurusClient } from '@novastar/taurus';
import type { TaurusPlayerInfo } from '@novastar/taurus';

import { printPlayer, printReport } from './format.ts';
import { readPlayer } from './readPlayer.ts';

const USAGE = `Read-only check of a NovaStar Taurus player (TB60) on the local network.

Usage: npm run probe -- [--host <ip>] [--sn <serial>] [--timeout <ms>] [--out <file.json>]

  --host     Ask this address directly instead of broadcasting (e.g. 192.168.0.10).
  --sn       Pick this player when several answer, or log in to --host
             when discovery gets no reply.
  --timeout  How long to wait for discovery replies, in ms (default 2000).
  --out      Also save everything that was read as JSON.

Set TAURUS_PASSWORD (in .env or the environment) to log in and read settings.
Without it the probe only lists the players that answer discovery.`;

interface Target {
  host: string;
  sn: string;
  port?: number;
  privacy?: boolean;
  player?: TaurusPlayerInfo;
}

function parseOptions() {
  const { values } = parseArgs({
    options: {
      host: { type: 'string' },
      sn: { type: 'string' },
      timeout: { type: 'string', default: '2000' },
      out: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) {
    throw new Error('--timeout must be a positive whole number of milliseconds');
  }
  return { ...values, timeout };
}

function withoutKey(player: TaurusPlayerInfo): Omit<TaurusPlayerInfo, 'key'> {
  const safe = { ...player };
  delete safe.key;
  return safe;
}

function chooseTarget(
  players: TaurusPlayerInfo[],
  host: string | undefined,
  sn: string | undefined,
): Target {
  if (sn) {
    const player = players.find((candidate) => candidate.sn === sn);
    if (player) {
      return { host: player.address, sn, port: player.tcpPort, privacy: player.privacy, player };
    }
    if (host) return { host, sn };
    throw new Error(`No player with serial number ${sn} answered`);
  }
  const [player] = players;
  if (players.length === 1 && player) {
    return {
      host: player.address,
      sn: player.sn,
      port: player.tcpPort,
      privacy: player.privacy,
      player,
    };
  }
  if (players.length > 1) throw new Error('Several players answered; choose one with --sn');
  throw new Error(
    'No Taurus player answered. Join the player\'s Wi-Fi hotspot or its wired LAN '
      + '(factory address 192.168.0.10), turn off any VPN, allow incoming UDP in the '
      + 'firewall, and try --host. If discovery stays silent, pass --host and --sn together.',
  );
}

async function saveReport(path: string, target: Target, report: unknown) {
  await mkdir(dirname(path), { recursive: true });
  const player = target.player ? withoutKey(target.player) : { address: target.host, sn: target.sn };
  const document = { probedAt: new Date().toISOString(), player, report };
  await writeFile(path, `${JSON.stringify(document, null, 2)}\n`);
  console.log(`\nSaved ${path}`);
}

async function main() {
  const options = parseOptions();
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const via = options.host ?? 'broadcast on every network interface';
  console.log(`Looking for Taurus players (${via}, ${options.timeout} ms)…`);
  const players = await discoverTaurusPlayers(options.host, options.timeout);
  for (const player of players) printPlayer(player);

  const target = chooseTarget(players, options.host, options.sn);
  const password = process.env.TAURUS_PASSWORD;
  if (!password) {
    console.log('\nTAURUS_PASSWORD is not set, so only discovery ran.');
    return;
  }

  const client = await TaurusClient.connect({
    host: target.host,
    port: target.port,
    privacy: target.privacy,
  });
  try {
    const login = await client.login({ sn: target.sn, password, clientName: 'camioane-probe' });
    if (!login.logined) throw new Error('The player refused the login; check the password');
    console.log(`\nSigned in to ${target.sn} at ${target.host}`);

    const report = await readPlayer(client);
    printReport(report);
    if (options.out) await saveReport(options.out, target, report);
  } finally {
    client.close();
  }
}

try {
  await main();
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
