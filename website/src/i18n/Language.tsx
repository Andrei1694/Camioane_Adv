import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ro } from './ro'
import { en } from './en'
import { LanguageContext } from './context'

export type Language = 'ro' | 'en'
export type LandingCopy = typeof ro
const dictionaries: Record<Language, LandingCopy> = { ro, en }

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('ro')
  useEffect(() => {
    const previous = document.documentElement.lang
    document.documentElement.lang = language
    return () => { document.documentElement.lang = previous }
  }, [language])
  return <LanguageContext.Provider value={{ language, setLanguage, copy: dictionaries[language] }}>{children}</LanguageContext.Provider>
}

