import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, USER_A as A, USER_B as B } from "./setup";

let t: Awaited<ReturnType<typeof createTestDb>>;
let top: string;
let shoe: string;
const occInsert = `insert into public.custom_occasions (name, styles) values ($1, $2) returning id`;
const save = `select public.save_outfit($1, $2, $3::uuid[], $4) id`;

beforeAll(async () => {
  t = await createTestDb();
  const ins = `insert into public.garments (name, category, colors, styles, seasons)
    values ($1, $2, array['black'], array['casual'], array['summer']) returning id`;
  top = (await t.as(A, ins, ["Camiseta", "top"])).rows[0].id;
  shoe = (await t.as(A, ins, ["Tênis", "shoes"])).rows[0].id;
});

describe("preferências (RF14)", () => {
  it("grava e lê só as próprias", async () => {
    await t.as(
      A,
      `insert into public.user_preferences (favorite_styles, favorite_colors, avoided_colors)
       values (array['casual'], array['blue'], array['pink'])`,
    );
    const mine = await t.as(
      A,
      `select favorite_colors from public.user_preferences`,
    );
    expect(mine.rows[0].favorite_colors).toEqual(["blue"]);
    const other = await t.as(
      B,
      `select count(*)::int c from public.user_preferences`,
    );
    expect(other.rows[0].c).toBe(0);
  });

  it("recusa cor favorita e evitada ao mesmo tempo e estilo inválido", async () => {
    await expect(
      t.as(
        A,
        `update public.user_preferences set avoided_colors=array['blue']`,
      ),
    ).rejects.toThrow();
    await expect(
      t.as(
        B,
        `insert into public.user_preferences (favorite_styles) values (array['punk'])`,
      ),
    ).rejects.toThrow();
  });

  it("o upsert do supabase-js funciona e não grava em nome de outro", async () => {
    // Mesmo formato do PostgREST: user_id entra no SET do ON CONFLICT.
    const upsert = `insert into public.user_preferences (user_id, weekly_suggestions) values ($1, false)
      on conflict (user_id) do update set user_id = excluded.user_id,
      weekly_suggestions = excluded.weekly_suggestions returning weekly_suggestions`;
    const r = await t.as(A, upsert, [A]);
    expect(r.rows[0].weekly_suggestions).toBe(false);
    await expect(t.as(A, upsert, [B])).rejects.toThrow(/row-level security/);
  });
});

describe("ocasiões personalizadas (RF19)", () => {
  let gym: string;
  let otherUserOccasion: string;

  beforeAll(async () => {
    gym = (await t.as(A, occInsert, ["Academia", ["sporty"]])).rows[0].id;
    otherUserOccasion = (await t.as(B, occInsert, ["Academia", ["casual"]]))
      .rows[0].id;
  });

  it("nome repetido (sem diferenciar maiúsculas) é recusado só para o mesmo usuário", async () => {
    await expect(
      t.as(A, occInsert, [" academia ", ["casual"]]),
    ).rejects.toThrow();
    expect(otherUserOccasion).toBeTruthy();
  });

  it("exige ao menos um estilo e limita a 20 por usuário", async () => {
    await expect(t.as(A, occInsert, ["Festa", []])).rejects.toThrow();
    for (let i = 0; i < 19; i++)
      await t.as(A, occInsert, [`Ocasião ${i}`, ["casual"]]);
    await expect(t.as(A, occInsert, ["Extra", ["casual"]])).rejects.toThrow();
  });

  it("salva look com ocasião personalizada e guarda o nome", async () => {
    const id = (await t.as(A, save, ["work", "casual", [top, shoe], gym]))
      .rows[0].id;
    const row = (
      await t.as(
        A,
        `select occasion, occasion_name, custom_occasion_id from public.outfits where id=$1`,
        [id],
      )
    ).rows[0];
    expect(row).toMatchObject({
      occasion: "custom",
      occasion_name: "Academia",
      custom_occasion_id: gym,
    });

    await t.as(A, `delete from public.custom_occasions where id=$1`, [gym]);
    const after = (
      await t.as(
        A,
        `select occasion_name, custom_occasion_id from public.outfits where id=$1`,
        [id],
      )
    ).rows[0];
    expect(after).toEqual({
      occasion_name: "Academia",
      custom_occasion_id: null,
    });
  });

  it("não usa ocasião de outro usuário nem salva 'custom' sem nome", async () => {
    await expect(
      t.as(A, save, ["work", "casual", [top], otherUserOccasion]),
    ).rejects.toThrow();
    await expect(
      t.as(
        A,
        `insert into public.outfits (occasion, style) values ('custom','casual')`,
      ),
    ).rejects.toThrow();
    await expect(
      t.asAnon(
        `select public.save_outfit('work','casual',array[gen_random_uuid()])`,
      ),
    ).rejects.toThrow(/permission denied/);
  });
});
