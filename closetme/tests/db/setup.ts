/// <reference types="node" />
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

/**
 * Postgres em memória (PGlite) com as migrações do projeto aplicadas.
 * Simula o que o Supabase fornece (schemas auth/storage, papéis anon e
 * authenticated) e, como o projeto real, NÃO dá permissões automáticas
 * nas tabelas: cada migração precisa conceder as suas.
 */
export const USER_A = "00000000-0000-0000-0000-00000000000a";
export const USER_B = "00000000-0000-0000-0000-00000000000b";

const MIGRATIONS_DIR = path.resolve(__dirname, "../../supabase/migrations");

export async function createTestDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id serial primary key, bucket_id text, name text);
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    alter table storage.objects enable row level security;
    grant usage on schema public to authenticated, anon;
  `);
  for (const file of fs.readdirSync(MIGRATIONS_DIR).sort()) {
    await db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"));
  }
  await db.exec(`insert into auth.users values ('${USER_A}'), ('${USER_B}')`);

  /** Executa como usuário logado (papel authenticated + auth.uid()). */
  async function as<T = Record<string, any>>(
    uid: string,
    sql: string,
    params?: unknown[],
  ) {
    await db.exec(
      `reset role; select set_config('request.jwt.sub', '${uid}', false); set role authenticated;`,
    );
    try {
      return await db.query<T>(sql, params);
    } finally {
      await db.exec("reset role");
    }
  }

  /** Executa sem login (papel anon). */
  async function asAnon(sql: string) {
    await db.exec("reset role; set role anon");
    try {
      return await db.query(sql);
    } finally {
      await db.exec("reset role");
    }
  }

  return { db, as, asAnon };
}
