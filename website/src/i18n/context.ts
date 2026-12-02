import { createContext, useContext } from 'react'
import type { Language } from './Language'
import { ro } from './ro'
export const LanguageContext = createContext({ language: 'ro' as Language, setLanguage: (_language: Language) => {}, copy: ro })
export function useLanguage() {
  return useContext(LanguageContext)
}
