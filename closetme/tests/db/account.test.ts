import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, USER_A as A, USER_B as B } from "./setup";

let t: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  t = await createTestDb();
});

describe("provador sem IA", () => {
  it("não guarda mais autorização de imagem nem cota de provas", async () => {
    const cols = await t.db.query<{ n: number }>(
      `select count(*)::int n from information_schema.columns
       where table_name = 'user_preferences' and column_name = 'try_on_consent_at'`,
    );
    expect(cols.rows[0].n).toBe(0);
    await expect(
      t.as(A, `select public.consume_try_on_quota(5)`),
    ).rejects.toThrow(/does not exist/);
  });
});

describe("exclusão de conta (RF28)", () => {
  it("apaga em cascata todos os dados do usuário e preserva os dos outros", async () => {
    await t.as(
      A,
      `insert into public.garments (name, category, colors, styles, seasons) values ('X', 'top', array['black'], array['casual'], array['summer'])`,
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
      (select count(*) from public.user_preferences where user_id='${A}') as n`);
    expect(Number(left.rows[0].n)).toBe(0);
    const others = await t.as(
      B,
      `select count(*)::int c from public.custom_occasions`,
    );
    expect(others.rows[0].c).toBe(1);
  });
});
