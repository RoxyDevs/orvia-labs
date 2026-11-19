import type { Locale } from './config'
import type { Dictionary } from './dictionaries/es'
import { es } from './dictionaries/es'
import { en } from './dictionaries/en'
import { pt } from './dictionaries/pt'
import { de } from './dictionaries/de'
import { sv } from './dictionaries/sv'
import { no } from './dictionaries/no'
import { is } from './dictionaries/is'
import { fr } from './dictionaries/fr'
import { it } from './dictionaries/it'
import { nl } from './dictionaries/nl'
import { da } from './dictionaries/da'

const dictionaries: Record<Locale, Dictionary> = { es, en, pt, de, sv, no, is, fr, it, nl, da }

export function getDictionary(lang: Locale): Dictionary {
  return dictionaries[lang]
}
export type { Dictionary }
