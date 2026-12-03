import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import { selectionAsync } from 'expo-haptics'

export function useReduceMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (active) setReduced(value) }).catch(() => {})
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

export function selectionFeedback(reduced: boolean) {
  if (!reduced && Platform.OS !== 'web') void selectionAsync().catch(() => {})
}
