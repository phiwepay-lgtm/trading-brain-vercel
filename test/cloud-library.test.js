const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');

test('private-library migration enforces owner isolation using Postgres RLS', async () => {
  // In-memory Postgres with minimal Supabase-compatible auth/storage scaffolding.
  // This validates our SQL/policies, not the deployed project's existing grants or email setup.
  const db = new PGlite();
  const a = '11111111-1111-4111-8111-111111111111';
  const b = '22222222-2222-4222-8222-222222222222';
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create schema storage;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant usage on schema auth, storage to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects (bucket_id text, name text, primary key(bucket_id, name));
      alter table storage.objects enable row level security;
      grant select, insert, delete on storage.objects to anon, authenticated;
      create function storage.foldername(text) returns text[] language sql immutable as $$
        select (string_to_array($1, '/'))[1:array_length(string_to_array($1, '/'), 1)-1]
      $$;
      insert into auth.users values ('${a}'), ('${b}');
    `);
    await db.exec(readFileSync('supabase/migrations/202611280001_private_library.sql', 'utf8'));
    const bucket = await db.query("select * from storage.buckets where id = 'tb-indicators'");
    assert.equal(bucket.rows[0].public, false);
    assert.equal(Number(bucket.rows[0].file_size_limit), 2097152);
    const asUser = async id => {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
      await db.exec('set role authenticated');
    };
    const addIndicator = (owner, id, path = `${owner}/${id}/source.txt`) => db.query(
      'insert into public.tb_indicators (owner_id,id,name,description,category,platform,version,storage_path) values ($1,$2,$3,$4,$5,$6,$7,$8)',
      [owner, id, 'Private research', 'Source', 'Trend', 'TradingView', 'PINE', path],
    );
    await asUser(a);
    await addIndicator(a, 'custom-a');
    await db.query('insert into storage.objects values ($1,$2)', ['tb-indicators', `${a}/custom-a/source.txt`]);
    await db.query('insert into public.tb_favorites (owner_id, study_id) values ($1,$2)', [a, 'custom-a']);
    assert.equal((await db.query('select * from public.tb_indicators')).rows.length, 1);
    await assert.rejects(addIndicator(b, 'custom-forged'), /row-level security/i);
    await assert.rejects(addIndicator(a, 'custom-wrong-path', `${b}/custom-wrong-path/source.txt`), /check constraint/i);
    await assert.rejects(db.query('insert into public.tb_favorites (owner_id,study_id) values ($1,$2)', [a, 'unknown']), /row-level security/i);
    await asUser(b);
    assert.equal((await db.query('select * from public.tb_indicators')).rows.length, 0);
    assert.equal((await db.query('select * from public.tb_favorites')).rows.length, 0);
    assert.equal((await db.query('select * from storage.objects')).rows.length, 0);
    await assert.rejects(db.query('insert into storage.objects values ($1,$2)', ['tb-indicators', `${a}/custom-forged/source.txt`]), /row-level security/i);
    await assert.rejects(db.query('insert into storage.objects values ($1,$2)', ['tb-indicators', `${b}/bad.html`]), /row-level security/i);
    await assert.rejects(db.query('insert into public.tb_favorites (owner_id,study_id) values ($1,$2)', [b, 'custom-a']), /row-level security/i);
    await addIndicator(b, 'custom-b');
    await db.query('insert into public.tb_favorites (owner_id,study_id) values ($1,$2)', [b, 'dark']);
    await db.exec('delete from public.tb_indicators');
    await db.exec('delete from storage.objects');
    await asUser(a);
    assert.equal((await db.query('select * from public.tb_indicators')).rows.length, 1);
    assert.equal((await db.query('select * from storage.objects')).rows.length, 1);
    await assert.rejects(db.exec("update public.tb_indicators set name = 'Modified'"), /permission denied/i);
    await db.exec("reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;");
    await assert.rejects(db.exec('select * from public.tb_indicators'), /permission denied/i);
    assert.equal((await db.query('select * from storage.objects')).rows.length, 0);
  } finally { await db.close(); }
});
