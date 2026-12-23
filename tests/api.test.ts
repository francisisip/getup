import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { POST as iron } from '../api/iron'
import { GET as keepalive } from '../api/keepalive'
import { POST as mannequin, prompt as dressPrompt, readPlan } from '../api/mannequin'
import { POST as style, prompt, read } from '../api/style'
import { POST as tag } from '../api/tag'

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])
const PNG = [0x89, 0x50, 0x4e, 0x47, 9]
const calls: { url: string; init: RequestInit }[] = []
let allowed: unknown = true
let provider: () => Response = () => new Response('{}')

beforeEach(() => {
  calls.length = 0
  allowed = true
  Object.assign(process.env, {
    VITE_SUPABASE_URL: 'https://db.test',
    VITE_SUPABASE_KEY: 'public',
    CLOUDFLARE_ACCOUNT_ID: 'acc',
    CLOUDFLARE_API_TOKEN: 'secret-cf',
    GEMINI_API_KEY: 'secret-g',
    CRON_SECRET: 'cron',
  })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init })
    if (String(url).startsWith('https://db.test')) return Response.json(allowed)
    return provider()
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const ask = (headers: Record<string, string> = {}, body: BodyInit = JPEG) =>
  new Request('https://app.test/api', {
    method: 'POST',
    body,
    headers: { authorization: 'Bearer me', 'content-type': 'image/jpeg', ...headers },
  })

test('ironing sends the photo and returns the picture', async () => {
  provider = () => Response.json({ success: true, result: { image: Buffer.from(PNG).toString('base64') } })
  const res = await iron(ask({ 'x-backdrop': 'gray' }))
  expect(res.status).toBe(200)
  expect(res.headers.get('content-type')).toBe('image/png')
  expect([...new Uint8Array(await res.arrayBuffer())]).toEqual(PNG)
  const form = calls[1].init.body as FormData
  expect(calls[1].url).toBe(
    'https://api.cloudflare.com/client/v4/accounts/acc/ai/run/@cf/black-forest-labs/flux-2-klein-4b',
  )
  expect((form.get('input_image_0') as File).size).toBe(6)
  expect(form.get('prompt')).toContain('medium gray')
})
test('no sign-in means no AI call', async () => {
  const res = await iron(
    new Request('https://app.test', {
      method: 'POST',
      body: JPEG,
      headers: { 'content-type': 'image/jpeg' },
    }),
  )
  expect(res.status).toBe(401)
  expect(calls).toHaveLength(0)
})
test('over the personal limit, Cloudflare is not called', async () => {
  allowed = false
  const res = await iron(ask())
  expect(res.status).toBe(429)
  expect(calls).toHaveLength(1)
})
test('a used-up free allowance gets a clear message', async () => {
  provider = () =>
    Response.json(
      {
        success: false,
        errors: [{ code: 4006, message: 'you have used up your daily free allocation of 10,000 neurons' }],
      },
      { status: 429 },
    )
  const res = await iron(ask())
  expect((await res.json()).message).toMatch(/used up for today/)
})
test('wrong files are refused', async () => {
  // The label says JPEG, but the file is a web page. It is refused before the allowance is touched.
  expect((await iron(ask({}, '<html></html>'))).status).toBe(415)
  expect(calls).toHaveLength(0)
  expect((await iron(ask({}, new Uint8Array(3_000_001)))).status).toBe(413)
})
test('naming cleans up what the model says', async () => {
  const say = {
    name: ' Blue shirt ',
    category: 'spaceship',
    brand: 7,
    colors: ['Blue', 'Blue', ''],
    tags: ['Boxy'],
    occasions: ['Office', 'Moon'],
  }
  provider = () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(say) }] } }] })
  expect(await (await tag(ask())).json()).toEqual({
    name: 'Blue shirt',
    category: 'top',
    brand: '',
    colors: ['Blue'],
    pattern: '',
    material: '',
    tags: ['boxy'],
    occasions: ['Office'],
  })
})
test('naming survives an empty answer', async () => {
  provider = () => Response.json({ candidates: [] })
  expect((await tag(ask())).status).toBe(502)
})
test('only Vercel can call the daily check-in', async () => {
  expect((await keepalive(new Request('https://app.test'))).status).toBe(401)
  expect(
    (await keepalive(new Request('https://app.test', { headers: { authorization: 'Bearer cron' } }))).status,
  ).toBe(200)
})

const wish = (body: unknown) =>
  new Request('https://app.test/api/style', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { authorization: 'Bearer me', 'content-type': 'application/json' },
  })
const says = (outfits: unknown) =>
  Response.json({
    candidates: [
      { content: { parts: [{ text: 'thinking', thought: true }, { text: JSON.stringify({ outfits }) }] } },
    ],
  })
const closet = ['top | White tee', 'bottom | Jeans', 'shoes | Loafers']

test('the stylist only returns pieces that exist', async () => {
  provider = () =>
    says([
      { name: ' Easy ', why: 'Works.', pieces: [1, 2, 2, 99, 'x'] },
      { name: 'Ghost', why: '', pieces: [50] },
    ])
  const res = await style(wish({ wish: 'Dinner', pieces: closet, must: [1, 77] }))
  expect(await res.json()).toEqual({ outfits: [{ name: 'Easy', why: 'Works.', pieces: [1, 2] }] })
  const sent = JSON.parse(calls[1].init.body as string).contents[0].parts[0].text
  expect(sent).toContain('1 | top | White tee')
  expect(sent).toContain('must include piece 1.')
})
test('a busy or retired model hands over to the next one', async () => {
  let n = 0
  provider = () =>
    ++n < 3
      ? Response.json({}, { status: n === 1 ? 404 : 429 })
      : says([{ name: 'A', why: 'b', pieces: [1, 2] }])
  expect((await style(wish({ pieces: closet }))).status).toBe(200)
  expect(new Set(calls.slice(1).map((c) => c.url)).size).toBe(3)
})
test('stylist problems get clear messages', async () => {
  provider = () => Response.json({}, { status: 429 })
  expect(await (await style(wish({ pieces: closet }))).json()).toEqual({
    message: expect.stringMatching(/used up for now/),
  })
  expect((await style(wish({ pieces: ['one'] }))).status).toBe(400)
  expect((await style(new Request('https://app.test', { method: 'POST', body: '{}' }))).status).toBe(401)
  allowed = false
  calls.length = 0
  expect((await style(wish({ pieces: closet }))).status).toBe(429)
  expect(calls).toHaveLength(1)
})
test('strange stylist requests are cut down to size', () => {
  const a = read({
    wish: 'x'.repeat(999),
    pieces: Array(999).fill('top | a\nb'),
    liked: [[1, 1, 2], 'no', [9999]],
    passed: [{ pieces: [3], reason: 5 }, null],
  })
  expect([a.wish.length, a.pieces.length, a.pieces[0]]).toEqual([300, 400, 'top | a b'])
  expect(a.liked).toEqual([[1, 2]])
  expect(a.passed).toEqual([{ pieces: [3], reason: '' }])
  expect(prompt(read({}))).toContain('Something nice for an ordinary day.')
})

const plan = [
  [{ name: 'White "tee"\nx', category: 'top' }],
  [{ name: 'Jeans', category: 'bottom' }],
  [
    { name: 'Loafers', category: 'shoes' },
    { name: 'Tote', category: 'bag' },
  ],
]
const outfit = (p: unknown, count: number, type = 'image/jpeg') => {
  const form = new FormData()
  form.append('plan', JSON.stringify(p))
  for (let i = 0; i < count; i++) form.append('image', new Blob([JPEG], { type }), 'a.jpg')
  return new Request('https://app.test/api/mannequin', {
    method: 'POST',
    body: form,
    headers: { authorization: 'Bearer me' },
  })
}
test('the mannequin gets every picture and a matching description', async () => {
  provider = () => Response.json({ result: { image: Buffer.from([0xff, 0xd8, 0xff, 1]).toString('base64') } })
  const res = await mannequin(outfit(plan, 3))
  expect([res.status, res.headers.get('content-type')]).toEqual([200, 'image/jpeg'])
  const form = calls[1].init.body as FormData
  expect(['0', '1', '2', '3'].map((n) => form.has(`input_image_${n}`))).toEqual([true, true, true, false])
  expect([form.get('width'), form.get('height')]).toEqual(['768', '1024'])
  const text = String(form.get('prompt'))
  expect(text).toContain('From the first reference picture: "White tee x" on the upper body.')
  expect(text).toContain(
    'third reference picture: "Loafers" on the feet, both shoes; "Tote" hanging from one hand.',
  )
  expect(JSON.parse(calls[0].init.body as string)).toEqual({ p_kind: 'model', p_limit: 15 })
})
test('the mannequin refuses files that only claim to be pictures', async () => {
  const form = new FormData()
  form.append('plan', JSON.stringify([[{ name: 'Tee', category: 'top' }]]))
  form.append('image', new Blob(['<html></html>'], { type: 'image/jpeg' }), 'a.jpg')
  const req = new Request('https://app.test/api', {
    method: 'POST',
    body: form,
    headers: { authorization: 'Bearer me' },
  })
  expect((await mannequin(req)).status).toBe(415)
  expect(calls).toHaveLength(0)
})
test('missing pieces are left bare instead of invented', () => {
  expect(dressPrompt([[{ name: 'Tee', category: 'top' }]])).toMatch(
    /legs as bare gray[\s\S]*feet as bare gray/,
  )
  expect(dressPrompt([[{ name: 'Dress', category: 'dress' }]])).not.toMatch(/legs as bare|upper body as bare/)
})
test('mismatched or odd outfits are refused before anything is counted', async () => {
  for (const bad of [
    outfit(plan, 2),
    outfit([], 0),
    outfit(plan, 3, 'text/html'),
    outfit([[{ name: 'x', category: 'spaceship' }]], 1),
  ])
    expect((await mannequin(bad)).status).toBe(400)
  expect(calls).toHaveLength(0)
  expect(readPlan(Array(5).fill(plan[0]))).toBeNull()
})
