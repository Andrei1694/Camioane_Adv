import { useLanguage } from '../../i18n/context'

export function useAccountText() {
  const { language } = useLanguage()
  function text(ro: string, en: string) { return language === 'ro' ? ro : en }
  function money(minor: number) { return new Intl.NumberFormat(language === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 2 }).format(minor / 100) + ' lei' }
  function date(value: string) {
    const local = new Date(value.includes('T') ? value : value + 'T12:00:00')
    if (!Number.isFinite(local.getTime())) return value
    return new Intl.DateTimeFormat(language === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', ...(value.includes('T') ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' as const } : {}) }).format(local)
  }
  return { language, text, money, date }
}
