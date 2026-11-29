import type { HdmiPlayer } from '../../modules/hdmi-player'

/** Native retains failed teardown resources, so the second call can retry. False when both failed. */
export async function releaseHdmi(player: HdmiPlayer, id: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await player.release(id)
      return true
    } catch { /* Retry once. */ }
  }
  return false
}
