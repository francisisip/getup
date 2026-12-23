import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const as = (role: string, id: string | null, sql: string) =>
  db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}; select set_config('test.uid', '${id ?? ''}', true);`)
    return (await tx.query<Record<string, unknown>>(sql)).rows
  })

beforeAll(async () => {
  db = new PGlite()
  // The parts of Supabase the schema relies on.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    grant usage on schema auth, storage, public to anon, authenticated;
    grant all on storage.objects to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');`)
  const files = ['schema', 'outfits', 'stylist', 'mannequin', 'hardening'].map((f) =>
    readFileSync(`supabase/${f}.sql`, 'utf8'),
  )
  for (const sql of [...files, ...files]) await db.exec(sql) // Running them twice must be harmless.
})

const add = `insert into public.items (name, category, original_path) values ('Tee', 'top', '${A}/x.jpg') returning user_id`

test('a new piece belongs to the person who added it', async () => {
  expect(await as('authenticated', A, add)).toEqual([{ user_id: A }])
})
test('nobody else can see, change or delete it', async () => {
  expect(await as('authenticated', B, 'select * from public.items')).toHaveLength(0)
  expect(await as('authenticated', B, `update public.items set name = 'Mine' returning id`)).toHaveLength(0)
  expect(await as('authenticated', B, 'delete from public.items returning id')).toHaveLength(0)
  expect(await as('authenticated', A, 'select * from public.items')).toHaveLength(1)
})
test('nobody can add a piece in another name', async () => {
  await expect(
    as(
      'authenticated',
      B,
      `insert into public.items (user_id, name, category, original_path) values ('${A}', 'Tee', 'top', '${A}/x.jpg')`,
    ),
  ).rejects.toThrow(/row-level security/)
})
test('signed-out visitors get nothing', async () => {
  await expect(as('anon', null, 'select * from public.items')).rejects.toThrow(/permission denied/)
  await expect(as('anon', null, `select public.use_ai('iron', 5)`)).rejects.toThrow(/permission denied/)
})
test('photos stay in their owner’s folder', async () => {
  await as(
    'authenticated',
    A,
    `insert into storage.objects (bucket_id, name) values ('closet', '${A}/1.jpg')`,
  )
  await expect(
    as('authenticated', B, `insert into storage.objects (bucket_id, name) values ('closet', '${A}/2.jpg')`),
  ).rejects.toThrow(/row-level security/)
  expect(await as('authenticated', B, 'select * from storage.objects')).toHaveLength(0)
  expect(await as('anon', null, 'select * from storage.objects')).toHaveLength(0)
})
test('the AI counter stops at the limit, per person', async () => {
  const use = async (id: string) =>
    (await as('authenticated', id, `select public.use_ai('iron', 2) as ok`))[0].ok
  expect([await use(A), await use(A), await use(A), await use(B)]).toEqual([true, true, false, true])
  await expect(as('authenticated', A, 'update public.ai_use set used = 0')).rejects.toThrow(
    /permission denied/,
  )
})
test('the daily heartbeat works without signing in', async () => {
  await as('anon', null, 'select public.heartbeat()')
  await as('anon', null, 'select public.heartbeat()')
  expect((await db.query('select * from public.heartbeat')).rows).toHaveLength(1)
})

const spot = `'[{"item_id":"x","x":50,"y":50,"w":40,"z":1}]'`
test('outfits and the calendar are private too', async () => {
  const [o] = await as(
    'authenticated',
    A,
    `insert into public.outfits (name, pieces) values ('Office', ${spot}) returning id, user_id`,
  )
  expect(o.user_id).toBe(A)
  await as(
    'authenticated',
    A,
    `insert into public.wears (day, outfit_id, name, pieces) values ('2026-12-24', '${o.id}', 'Office', ${spot})`,
  )
  for (const table of ['outfits', 'wears']) {
    expect(await as('authenticated', B, `select * from public.${table}`)).toHaveLength(0)
    expect(await as('authenticated', B, `delete from public.${table} returning id`)).toHaveLength(0)
    await expect(as('anon', null, `select * from public.${table}`)).rejects.toThrow(/permission denied/)
  }
  await expect(
    as(
      'authenticated',
      B,
      `insert into public.wears (user_id, day, name, pieces) values ('${A}', '2026-12-24', 'x', ${spot})`,
    ),
  ).rejects.toThrow(/row-level security/)
})
test('deleting an outfit keeps the days it was worn', async () => {
  await as('authenticated', A, 'delete from public.outfits')
  expect(await as('authenticated', A, 'select outfit_id, name from public.wears')).toEqual([
    { outfit_id: null, name: 'Office' },
  ])
})
test('an outfit needs at least one piece', async () => {
  await expect(
    as('authenticated', A, `insert into public.outfits (name, pieces) values ('Empty', '[]')`),
  ).rejects.toThrow(/check constraint/)
})
test('turned-down suggestions are private, and stylist requests are counted', async () => {
  await as(
    'authenticated',
    A,
    `insert into public.passes (item_ids, reason) values (array['${A}']::uuid[], 'Too formal')`,
  )
  expect(await as('authenticated', A, 'select reason from public.passes')).toHaveLength(1)
  expect(await as('authenticated', B, 'select reason from public.passes')).toHaveLength(0)
  await expect(as('anon', null, 'select * from public.passes')).rejects.toThrow(/permission denied/)
  expect(await as('authenticated', A, `select public.use_ai('style', 1) as ok`)).toEqual([{ ok: true }])
  expect(await as('authenticated', A, `select public.use_ai('style', 1) as ok`)).toEqual([{ ok: false }])
  await expect(as('authenticated', A, `select public.use_ai('anything', 1)`)).rejects.toThrow(
    /check constraint/,
  )
})
test('an outfit can keep its mannequin picture', async () => {
  const [o] = await as(
    'authenticated',
    A,
    `insert into public.outfits (name, pieces) values ('Date', ${spot}) returning id, model_path`,
  )
  expect(o.model_path).toBeNull()
  expect(
    await as(
      'authenticated',
      A,
      `update public.outfits set model_path = '${A}/m.jpg', model_key = 'x' where id = '${o.id}' returning model_key`,
    ),
  ).toEqual([{ model_key: 'x' }])
  expect(
    await as('authenticated', B, `update public.outfits set model_path = null returning id`),
  ).toHaveLength(0)
  expect(await as('authenticated', A, `select public.use_ai('model', 1) as ok`)).toEqual([{ ok: true }])
})
test('a piece cannot point at pictures in someone else’s folder', async () => {
  const sql = `insert into public.items (name, category, original_path) values ('Tee', 'top', '${A}/x.jpg')`
  await expect(as('authenticated', B, sql)).rejects.toThrow(/items_own_pictures/)
})
test('oversized details are refused', async () => {
  const sql = `insert into public.items (name, category, original_path, notes) values ('Tee', 'top', '${A}/x.jpg', repeat('a', 1001))`
  await expect(as('authenticated', A, sql)).rejects.toThrow(/items_sizes/)
})
test('a calendar day cannot point at someone else’s outfit', async () => {
  const [o] = await as(
    'authenticated',
    A,
    `insert into public.outfits (name, pieces) values ('Mine', ${spot}) returning id`,
  )
  const sql = `insert into public.wears (day, outfit_id, name, pieces) values ('2026-12-24', '${o.id}', 'x', ${spot})`
  await expect(as('authenticated', B, sql)).rejects.toThrow(/row-level security/)
  expect(await as('authenticated', A, `${sql} returning id`)).toHaveLength(1)
})
test('the owner and date of a piece cannot be edited', async () => {
  for (const change of [`user_id = '${B}'`, 'created_at = now()', `original_path = '${A}/other.jpg'`]) {
    await expect(as('authenticated', A, `update public.items set ${change}`)).rejects.toThrow(
      /permission denied/,
    )
  }
  expect(await as('authenticated', A, `update public.items set in_laundry = true returning id`)).toHaveLength(
    1,
  )
})
