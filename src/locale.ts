import { createContext, useContext } from 'react'

export type Locale = 'zh' | 'en'
export const LocaleContext = createContext<Locale>('zh')
export function translate(language: Locale, phrase: string) {
  const divider = phrase.indexOf('|')
  if (divider === -1) return phrase
  return language === 'zh' ? phrase.slice(0, divider) : phrase.slice(divider + 1)
}
const chinese = (phrase: string) => translate('zh', phrase)
const english = (phrase: string) => translate('en', phrase)
export const useText = () => useContext(LocaleContext) === 'zh' ? chinese : english
