import { DESIGN_DETAILS } from '../../shared/catalog'
import type { Item } from '../types'
import { ranked } from './ranked'

/**
 * What a piece can be filtered by. Colors and fabrics are free text, so "Navy" and "Light blue" are
 * both found under Blue, and "Merino" under Wool. Words not listed here keep their own name.
 */
type Family = [label: string, words: RegExp]

const COLORS: Family[] = [
  ['Black', /\b(black|ebony|onyx)\b/],
  ['White', /\b(white|ivory)\b/],
  ['Gray', /\b(gr[ae]y|charcoal|slate|heather)\b/],
  ['Beige', /\b(beige|cream|tan|khaki|camel|sand|stone|taupe|ecru|oatmeal|nude)\b/],
  ['Brown', /\b(brown|chocolate|cognac|coffee|mocha)\b/],
  ['Red', /\b(red|burgundy|maroon|wine|crimson|scarlet|oxblood)\b/],
  ['Pink', /\b(pink|blush|fuchsia|magenta|rose)\b/],
  ['Orange', /\b(orange|rust|terracotta|coral|peach|apricot)\b/],
  ['Yellow', /\b(yellow|mustard)\b/],
  ['Green', /\b(green|olive|sage|mint|emerald|lime)\b/],
  ['Blue', /\b(blue|navy|indigo|cobalt|teal|turquoise|aqua)\b/],
  ['Purple', /\b(purple|lavender|lilac|violet|plum|mauve)\b/],
  ['Gold', /\b(gold|golden)\b/],
  ['Silver', /\bsilver\b/],
]
const FABRICS: Family[] = [
  ['Denim', /\b(denim|jeans?)\b/],
  ['Cotton', /\bcotton\b/],
  ['Linen', /\blinen\b/],
  ['Wool', /\b(wool|woollen|woolen|merino|cashmere|tweed)\b/],
  ['Knit', /\b(knit|knitted)\b/],
  ['Leather', /\bleather\b/],
  ['Suede', /\bsuede\b/],
  ['Silk', /\bsilk\b/],
  ['Satin', /\bsatin\b/],
  ['Chiffon', /\bchiffon\b/],
  ['Lace', /\blace\b(?![- ]?up)/],
  ['Velvet', /\bvelvet\b/],
  ['Corduroy', /\b(corduroy|cord)\b/],
  ['Canvas', /\bcanvas\b/],
  ['Fleece', /\bfleece\b/],
  ['Polyester', /\bpolyester\b/],
  ['Nylon', /\bnylon\b/],
]
/** Other ways to say a detail. The rest are matched by their own name. */
const SPELLINGS: Record<string, RegExp> = {
  ruffled: /\b(ruffles?|ruffled|frills?|frilly|frilled|flounced?)\b/,
  lace: /\blace\b(?![- ]?up)/,
  pleated: /\b(pleats?|pleated)\b/,
  embroidered: /\b(embroidered|embroidery)\b/,
  'puff sleeve': /\b(puff|puffed|puffy|balloon)[- ]sleeves?\b/,
  'off shoulder': /\boff[- ](the[- ])?shoulder\b/,
  'button-down': /\bbutton(ed)?[- ](down|up)\b/,
  collared: /\b(collar|collared)\b/,
  ribbed: /\b(rib|ribbed)\b/,
  cropped: /\b(crop|cropped)\b/,
  bow: /\bbows?\b/,
}
const DETAILS: Family[] = DESIGN_DETAILS.map((d) => [sentence(d), SPELLINGS[d] ?? new RegExp(`\\b${d}\\b`)])

function sentence(s: string) {
  const t = s.trim().toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}
const within = (text: string, families: Family[]) =>
  families.filter(([, words]) => words.test(text.toLowerCase())).map(([label]) => label)

/** The families a value belongs to, or the value itself when it fits none. */
const sorted = (text: string, families: Family[]) => {
  const found = within(text, families)
  return found.length || !text.trim() ? found : [sentence(text)]
}

export const TRAITS = ['color', 'design', 'fabric'] as const
export type Trait = (typeof TRAITS)[number]

/** Chosen in a filter to find the pieces that still need the detail filled in. */
export const MISSING = '?'

const drawn = (i: Item) => [
  ...(i.pattern.trim() ? [sentence(i.pattern)] : []),
  ...within([i.name, i.pattern, ...i.tags].join(', '), DETAILS),
]
const ownTags = (i: Item) => i.tags.filter((t) => t.trim() && !within(t, DETAILS).length).map(sentence)

/** Where a detail was left empty, the name often says it: "White linen shirt". */
const READ: Record<Trait, (i: Item) => string[]> = {
  color: (i) => (i.colors.length ? i.colors.flatMap((c) => sorted(c, COLORS)) : within(i.name, COLORS)),
  fabric: (i) => (i.material.trim() ? sorted(i.material, FABRICS) : within(i.name, FABRICS)),
  design: (i) => [...drawn(i), ...ownTags(i)],
}

export const traitsOf = (item: Item, trait: Trait) => [...new Set(READ[trait](item))]

export const hasTrait = (item: Item, trait: Trait, value: string) => {
  const all = traitsOf(item, trait)
  return value === MISSING ? !all.length : all.includes(value)
}

/**
 * What these pieces can be filtered by, most common first, and whether any still need filling in.
 * Tags that are not a known design detail, like "comfy", are kept apart from the ones that are.
 */
export function choices(items: Item[], trait: Trait) {
  const each = items.map((i) => traitsOf(i, trait))
  const all = ranked(each.flat())
  const design = new Set(items.flatMap(drawn))
  const tags = trait === 'design' ? all.filter((v) => !design.has(v)) : []
  return {
    values: all.filter((v) => !tags.includes(v)),
    tags,
    missing: each.some((found) => !found.length),
  }
}
