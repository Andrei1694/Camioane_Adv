import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import type { HdmiStatus } from '../../../modules/hdmi-player'
import { sameSize } from './profile'
import type { Size } from './profile'

/**
 * A reconnected display starts in its preferred mode, so ask once per connection for the mode the
 * truck was calibrated in. A mode chosen later on the calibration screen is left alone.
 */
export function useProfileMode(status: HdmiStatus | null, frame: Size | null, setMode: (width: number, height: number) => void) {
  const asked = useRef(false)
  const display = status?.display
  const modes = status?.modes
  useEffect(() => {
    if (!display) { asked.current = false; return }
    if (!frame || !modes || asked.current) return
    asked.current = true
    if (Platform.OS === 'ios' && !sameSize(display, frame) && modes.some((mode) => sameSize(mode, frame))) setMode(frame.width, frame.height)
  }, [display, modes, frame, setMode])
}
