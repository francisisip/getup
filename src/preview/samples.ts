import { load } from '../lib/image'
import type { CategoryId } from '../config'
import { arrange, dayOf } from '../lib/outfit'
import type { Details, Item, Outfit, Store } from '../types'

/** Drawn clothes for the preview only. The real app starts empty. */
const tee = 'M70 14 C82 30 118 30 130 14 L172 32 L196 84 L160 98 L156 84 L157 214 C120 220 80 220 43 214 L44 84 L40 98 L4 84 L28 32 Z'
const long = 'M72 14 C84 28 116 28 128 14 L166 28 C182 70 192 140 196 196 L168 202 L152 96 L154 216 C120 221 80 221 46 216 L48 96 L32 202 L4 196 C8 140 18 70 34 28 Z'
const folds = (d: string) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"/>`
const wrap = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="s" x1="0" x2="1"><stop stop-color="#000" stop-opacity=".16"/><stop offset=".22" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>${body}</svg>`
const shape = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"/>${extra}<path d="${d}" fill="url(#s)"/>`

const pants = (fill: string, extra = '', leg = 'M40 8 H140 L156 250 L104 254 L92 92 H88 L76 254 L24 250 Z') => wrap(180, 262, shape(leg, fill, extra))
const stripes = Array.from({ length: 9 }, (_, i) => `<path d="M0 ${44 + i * 19} H200" stroke="#22315c" stroke-width="6"/>`).join('')

const PIECES: [Partial<Details> & Pick<Details, 'name' | 'category'>, string][] = [
  [{ name: 'White heavyweight tee', category: 'top', colors: ['White'], pattern: 'Plain', material: 'Cotton', tags: ['boxy'], occasions: ['Everyday', 'Going out'] },
    wrap(200, 222, shape(tee, '#fbfaf7', `<path d="M70 14 C82 38 118 38 130 14" fill="none" stroke="#d9d6cf" stroke-width="5"/>`) + folds('M58 190 C70 170 62 150 60 128 M142 194 C134 172 142 156 142 132'))],
  [{ name: 'Navy striped long sleeve', category: 'top', colors: ['White', 'Navy'], pattern: 'Striped', material: 'Cotton', tags: ['long sleeve'], occasions: ['Everyday', 'Date'] },
    wrap(200, 224, `<clipPath id="c"><path d="${long}"/></clipPath>` + shape(long, '#f4f1ea', `<g clip-path="url(#c)">${stripes}</g>`) + folds('M152 98 L156 74 M48 98 L44 74'))],
  [{ name: 'Sky blue oxford shirt', category: 'top', colors: ['Light blue'], pattern: 'Plain', material: 'Cotton', tags: ['button-down'], occasions: ['Office', 'Date'] },
    wrap(200, 224, shape(long, '#a9c8ea', `<path d="M72 14 L100 44 L128 14 L120 8 H80 Z" fill="#8fb4dc"/><path d="M72 14 L88 56 L100 40 L112 56 L128 14 L100 40 Z" fill="#c2daf3" stroke="#86aad2" stroke-width="1.500"/><path d="M100 42 V218" stroke="#86aad2" stroke-width="2"/>${[70, 100, 130, 160, 190].map((y) => `<circle cx="104" cy="${y}" r="2.600" fill="#fff"/>`).join('')}<path d="M118 80 h24 v24 l-12 6 l-12 -6 Z" fill="none" stroke="#86aad2" stroke-width="2"/>`) + folds('M152 98 L156 72 M48 98 L44 72'))],
  [{ name: 'Burgundy ribbed knit', category: 'top', colors: ['Burgundy'], pattern: 'Plain', material: 'Knit', tags: ['cozy'], occasions: ['Office', 'Everyday'] },
    wrap(200, 224, `<clipPath id="k"><path d="${long}"/></clipPath>` + shape(long, '#7d2038', `<g clip-path="url(#k)">${Array.from({ length: 26 }, (_, i) => `<path d="M${i * 8} 0 V224" stroke="#66162c" stroke-width="2.500"/>`).join('')}</g><path d="M70 12 C84 34 116 34 130 12" fill="none" stroke="#5a1226" stroke-width="8"/>`))],
  [{ name: 'Black zip hoodie', category: 'layer', colors: ['Black'], pattern: 'Plain', material: 'Cotton', tags: ['oversized'], occasions: ['Everyday', 'Travel'] },
    wrap(200, 224, shape(long, '#2a2a2f', `<path d="M66 20 C62 -4 138 -4 134 20 C126 44 110 52 100 58 C90 52 74 44 66 20 Z" fill="#1c1c20"/><path d="M100 56 V218" stroke="#9a9aa2" stroke-width="3"/><path d="M58 150 L86 138 V190 H56 Z M142 150 L114 138 V190 H144 Z" fill="none" stroke="#47474e" stroke-width="2.500"/><path d="M90 54 v36 M110 54 v30" stroke="#d6d6da" stroke-width="3" stroke-linecap="round"/>`))],
  [{ name: 'Light wash denim jacket', category: 'layer', colors: ['Blue'], pattern: 'Plain', material: 'Denim', tags: ['cropped'], occasions: ['Going out', 'Everyday'] },
    wrap(200, 206, `<g transform="scale(1 .92)">${shape(long, '#6f97c4', `<path d="M70 12 L92 46 L100 36 L108 46 L130 12 Z" fill="#5b83b0" stroke="#dba965" stroke-width="1.500"/><path d="M100 38 V218 M48 74 H152 M62 74 L74 214 M138 74 L126 214" stroke="#dba965" stroke-width="1.800" fill="none" stroke-dasharray="5 2.500"/><path d="M60 78 h26 v24 l-13 7 l-13 -7 Z M114 78 h26 v24 l-13 7 l-13 -7 Z" fill="#6289b5" stroke="#dba965" stroke-width="1.500"/>${[66, 96, 126, 156, 186].map((y) => `<circle cx="105" cy="${y}" r="3" fill="#c98b45"/>`).join('')}`)}</g>`)],
  [{ name: 'Straight dark jeans', category: 'bottom', colors: ['Navy'], pattern: 'Plain', material: 'Denim', tags: ['high waist'], occasions: ['Everyday', 'Date', 'Going out'] },
    pants('#2f4468', `<path d="M39 26 H141 M90 26 V74 M44 30 C48 48 56 52 66 50 L68 26 M136 30 C132 48 124 52 114 50 L112 26" fill="none" stroke="#c99a5c" stroke-width="1.800"/><circle cx="90" cy="17" r="3.500" fill="#c99a5c"/><path d="M50 100 L48 248 M130 100 L132 248" stroke="#46608c" stroke-width="7" stroke-opacity=".55"/>`)],
  [{ name: 'Stone wide trousers', category: 'bottom', colors: ['Beige'], pattern: 'Plain', material: 'Linen', tags: ['wide leg', 'pleated'], occasions: ['Office', 'Date'] },
    pants('#d8c7a4', `<path d="M42 24 H138 M66 24 L58 246 M114 24 L122 246 M90 24 V80" stroke="#b7a47d" stroke-width="2" fill="none"/>`, 'M44 8 H136 L168 250 L100 254 L92 94 H88 L80 254 L12 250 Z')],
  [{ name: 'Olive pleated skirt', category: 'bottom', colors: ['Olive'], pattern: 'Plain', material: 'Cotton', tags: ['midi'], occasions: ['Office', 'Going out'] },
    wrap(180, 214, shape('M58 8 H122 L170 200 C120 212 60 212 10 200 Z', '#6e7244', `<path d="M56 24 H124" stroke="#565a34" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${66 + i * 10} 26 L${32 + i * 24} 206" stroke="#565a34" stroke-width="2"/>`).join('')}`))],
  [{ name: 'Red slip dress', category: 'dress', colors: ['Red'], pattern: 'Plain', material: 'Satin', tags: ['midi'], occasions: ['Date', 'Formal'] },
    wrap(160, 272, `<path d="M56 4 L52 48 M104 4 L108 48" stroke="#a81f2c" stroke-width="3.500" fill="none"/>` + shape('M50 44 C64 40 72 52 80 58 C88 52 96 40 110 44 C112 78 108 96 114 116 C126 170 140 216 146 258 C104 270 56 270 14 258 C20 216 34 170 46 116 C52 96 48 78 50 44 Z', '#c92a38') + folds('M66 120 C60 170 50 210 48 250 M96 122 C102 172 108 214 114 248'))],
  [{ name: 'Canvas low sneakers', category: 'shoes', colors: ['White'], pattern: 'Plain', material: 'Canvas', tags: ['comfy'], occasions: ['Everyday', 'Travel'] },
    wrap(210, 104, ['translate(28 -8) scale(.92)', 'translate(0 6)'].map((t) => `<g transform="${t}">${shape('M14 26 C30 34 48 30 60 20 C78 44 112 54 146 58 C164 62 170 70 170 80 H10 C8 60 10 44 14 26 Z', '#f6f3ec', '<path d="M66 28 l12 -8 M78 38 l12 -9 M92 46 l11 -9" stroke="#8a8478" stroke-width="3.500" stroke-linecap="round"/><path d="M14 44 C24 48 34 46 42 42" stroke="#ff6a2b" stroke-width="5" fill="none"/>')}<path d="M8 78 H172 C174 90 168 94 158 94 H16 C8 94 6 88 8 78 Z" fill="#e2dccf"/><path d="M8 84 H172" stroke="#b9b1a0" stroke-width="2"/></g>`).join(''))],
  [{ name: 'Brown leather loafers', category: 'shoes', colors: ['Brown'], pattern: 'Plain', material: 'Leather', tags: ['classic'], occasions: ['Office', 'Formal'] },
    wrap(210, 92, ['translate(28 -8) scale(.92)', 'translate(0 4)'].map((t) => `<g transform="${t}">${shape('M12 24 C34 34 56 34 72 24 C96 30 128 42 152 50 C168 56 172 64 172 74 H10 C8 56 8 40 12 24 Z', '#6e3d22', '<path d="M70 26 C84 40 82 52 74 62 M94 34 C104 44 104 54 98 64" fill="none" stroke="#4a2612" stroke-width="3"/><path d="M78 44 L102 46" stroke="#4a2612" stroke-width="7"/>')}<path d="M10 73 H173 V80 H46 V86 H10 Z" fill="#2c1a10"/></g>`).join(''))],
  [{ name: 'Natural canvas tote', category: 'bag', colors: ['Cream'], pattern: 'Plain', material: 'Canvas', tags: ['fits laptop'], occasions: ['Everyday', 'Office', 'Travel'] },
    wrap(160, 206, `<path d="M50 82 C48 4 112 4 110 82" fill="none" stroke="#c4ae7f" stroke-width="8"/>` + shape('M16 76 H144 L150 196 C104 202 56 202 10 196 Z', '#e9dcbc') + folds('M30 100 C34 130 28 160 32 184 M128 104 C124 134 132 160 126 182'))],
  [{ name: 'Forest green cap', category: 'hat', colors: ['Green'], pattern: 'Plain', material: 'Cotton', tags: ['sporty'], occasions: ['Everyday', 'Workout'] },
    wrap(200, 116, shape('M34 84 C30 30 66 8 100 8 C136 8 160 34 158 84 C120 74 74 74 34 84 Z', '#2c5b41', '<path d="M98 8 C92 32 92 56 94 76 M98 8 C124 24 134 50 134 78 M98 8 C70 24 58 50 58 79" fill="none" stroke="#1f4530" stroke-width="2"/>') + '<circle cx="98" cy="8" r="5" fill="#1f4530"/><path d="M92 78 C130 70 178 78 194 100 C160 104 126 96 90 98 C72 98 50 92 34 86 C52 80 72 76 92 78 Z" fill="#234c36"/>')],
]

const LOOKS: [string, string[], string[], number[]][] = [
  ['Office Monday', ['Office'], ['Sky blue oxford shirt', 'Stone wide trousers', 'Brown leather loafers', 'Natural canvas tote'], [2, 9]],
  ['Weekend errands', ['Everyday'], ['White heavyweight tee', 'Straight dark jeans', 'Canvas low sneakers', 'Black zip hoodie', 'Forest green cap'], [4]],
  ['Dinner date', ['Date'], ['Red slip dress', 'Brown leather loafers'], [6]],
]

export async function addSamples(store: Store) {
  const made = new Map<string, Item>()
  const ratios = new Map<string, number>()
  for (const [details, svg] of [...PIECES].reverse()) {
    const img = await load(new Blob([svg], { type: 'image/svg+xml' }))
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    c.getContext('2d')!.drawImage(img, 0, 0)
    const png = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No picture'))), 'image/png'))
    const item = await store.create({ brand: '', pattern: '', material: '', colors: [], tags: [], occasions: [], notes: '', ...details }, { original: png, picture: 'cutout', shown: png })
    made.set(item.name, item)
    ratios.set(item.id, c.width / c.height)
  }
  const now = new Date()
  for (const [name, occasions, names, ago] of [...LOOKS].reverse()) {
    const placed = names.map((n) => ({ item: made.get(n)! }))
    const o: Outfit = await store.saveOutfit({ name, occasions, pieces: arrange(placed, (i: { id: string; category: CategoryId }) => ratios.get(i.id)!) })
    for (const n of ago) {
      await store.addWear({ day: dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n)), outfit_id: o.id, name: o.name, pieces: o.pieces })
    }
  }
}
