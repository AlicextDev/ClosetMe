import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, USER_A as A, USER_B as B } from "./setup";

let t: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  t = await createTestDb();
});

const setConsent = (value: "now()" | "null") =>
  `insert into public.user_preferences (user_id, try_on_consent_at) values ($1, ${value})
   on conflict (user_id) do update set user_id = excluded.user_id,
   try_on_consent_at = excluded.try_on_consent_at returning try_on_consent_at`;

describe("provador virtual: consentimento e cota (RF20–RF24, RNF14)", () => {
  it("registra e retira o consentimento", async () => {
    expect(
      (await t.as(A, setConsent("now()"), [A])).rows[0].try_on_consent_at,
    ).not.toBeNull();
    expect(
      (await t.as(A, setConsent("null"), [A])).rows[0].try_on_consent_at,
    ).toBeNull();
  });

  it("outro usuário não vê nem altera o consentimento", async () => {
    const seen = await t.as(
      B,
      `select count(*)::int c from public.user_preferences`,
    );
    expect(seen.rows[0].c).toBe(0);
    const upd = await t.as(
      B,
      `update public.user_preferences set try_on_consent_at=now() where user_id='${A}'`,
    );
    expect(upd.affectedRows).toBe(0);
  });

  it("libera 5 gerações por dia por usuário", async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 6; i++) {
      results.push(
        (await t.as(A, `select public.consume_try_on_quota(5) ok`)).rows[0].ok,
      );
    }
    expect(results).toEqual([true, true, true, true, true, false]);
    expect(
      (await t.as(B, `select public.consume_try_on_quota(5) ok`)).rows[0].ok,
    ).toBe(true);
  });

  it("a tabela de uso é inacessível pelo app e sem login não há cota", async () => {
    await expect(t.as(A, `select * from private.try_on_usage`)).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      t.asAnon(`select public.consume_try_on_quota(5)`),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("exclusão de conta (RF28)", () => {
  it("apaga em cascata todos os dados do usuário e preserva os dos outros", async () => {
    await t.as(
      A,
      `insert into public.garments (name, category, color, styles, season) values ('X', 'top', 'black', array['casual'], 'summer')`,
    );
    await t.as(
      A,
      `insert into public.custom_occasions (name, styles) values ('Festa', array['elegant'])`,
    );
    await t.as(
      B,
      `insert into public.custom_occasions (name, styles) values ('Festa', array['elegant'])`,
    );

    await t.db.exec(`delete from auth.users where id='${A}'`);

    const left = await t.db.query<{ n: number }>(`select
      (select count(*) from public.garments where user_id='${A}') +
      (select count(*) from public.outfits where user_id='${A}') +
      (select count(*) from public.custom_occasions where user_id='${A}') +
      (select count(*) from public.user_preferences where user_id='${A}') +
      (select count(*) from private.try_on_usage where user_id='${A}') as n`);
    expect(Number(left.rows[0].n)).toBe(0);
    const others = await t.as(
      B,
      `select count(*)::int c from public.custom_occasions`,
    );
    expect(others.rows[0].c).toBe(1);
  });
});
