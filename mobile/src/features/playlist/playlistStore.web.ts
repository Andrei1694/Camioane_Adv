import type { PlaylistStore } from './types'
import { defaultRepeat } from './repeatPreference'

export function createPlaylistStore(_userId: string, _assertActive: () => void): PlaylistStore {
  const unavailable = async (): Promise<never> => { throw new Error('Playlistul HDMI este disponibil în aplicația instalată pe telefon.') }
  return { open: async () => [], load: async () => [], original: ({ name, size }) => ({ uri: '', name, size }), uri: () => '',
    playbackHeld: () => false, setPlaybackHeld: () => {}, readRepeat: () => defaultRepeat, saveRepeat: () => {},
    addLocal: unavailable, setFits: unavailable, setPrepared: unavailable, remove: unavailable, move: unavailable }
}
