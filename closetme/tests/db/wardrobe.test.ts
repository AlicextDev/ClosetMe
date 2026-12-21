import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, USER_A as A, USER_B as B } from "./setup";

let t: Awaited<ReturnType<typeof createTestDb>>;
let garmentId: string;
const insert = `insert into public.garments (name, category, colors, styles, seasons, size, photo_path)
  values ($1, 'top', array[$2], array['casual'], array['summer'], $3, $4) returning id, size`;
const insertLists = `insert into public.garments (name, category, colors, styles, seasons)
  values ('X', 'top', $1::text[], array['casual'], $2::text[]) returning colors, seasons`;

beforeAll(async () => {
  t = await createTestDb();
  const r = await t.as(A, insert, ["Camiseta", "beige", "M", `${A}/x.png`]);
  garmentId = r.rows[0].id;
});

describe("peças: regras do banco (RF03–RF10, RNF01, RNF10)", () => {
  it("aceita peça com tamanho e sem tamanho", async () => {
    const r = await t.as(A, insert, ["Saia", "purple", null, null]);
    expect(r.rows).toHaveLength(1);
  });

  it("recusa cor desconhecida e tamanho inválido", async () => {
    await expect(t.as(A, insert, ["X", "gold", null, null])).rejects.toThrow();
    await expect(
      t.as(A, insert, ["X", "red", "12345678901", null]),
    ).rejects.toThrow();
    await expect(t.as(A, insert, ["X", "red", "   ", null])).rejects.toThrow();
  });

  it("aceita até 3 cores e até 3 estações", async () => {
    const r = await t.as(A, insertLists, [
      ["black", "white", "red"],
      ["summer", "winter", "mid_season"],
    ]);
    expect(r.rows[0]).toEqual({
      colors: ["black", "white", "red"],
      seasons: ["summer", "winter", "mid_season"],
    });
  });

  it("recusa listas vazias, longas demais ou Todo ano com outra estação", async () => {
    await expect(t.as(A, insertLists, [[], ["summer"]])).rejects.toThrow();
    await expect(
      t.as(A, insertLists, [["black", "white", "red", "blue"], ["summer"]]),
    ).rejects.toThrow();
    await expect(t.as(A, insertLists, [["black"], []])).rejects.toThrow();
    await expect(
      t.as(A, insertLists, [["black"], ["all_year", "summer"]]),
    ).rejects.toThrow();
  });

  it("a dona edita os atributos", async () => {
    const r = await t.as(
      A,
      `update public.garments set name='Camiseta azul', colors=array['blue','white'], seasons=array['summer','mid_season'], size='G' where id=$1 returning name, size`,
      [garmentId],
    );
    expect(r.rows[0]).toMatchObject({ name: "Camiseta azul", size: "G" });
  });

  it("não deixa trocar dono, id, data ou pôr foto em pasta alheia", async () => {
    await expect(
      t.as(A, `update public.garments set user_id='${B}' where id=$1`, [
        garmentId,
      ]),
    ).rejects.toThrow();
    await expect(
      t.as(A, `update public.garments set id=gen_random_uuid() where id=$1`, [
        garmentId,
      ]),
    ).rejects.toThrow();
    await expect(
      t.as(A, `update public.garments set created_at=now() where id=$1`, [
        garmentId,
      ]),
    ).rejects.toThrow();
    await expect(
      t.as(
        A,
        `update public.garments set photo_path='${B}/y.png' where id=$1`,
        [garmentId],
      ),
    ).rejects.toThrow();
  });

  it("outro usuário não vê nem edita a peça", async () => {
    const upd = await t.as(
      B,
      `update public.garments set name='hack' where id=$1`,
      [garmentId],
    );
    expect(upd.affectedRows).toBe(0);
    const count = await t.as(B, `select count(*)::int c from public.garments`);
    expect(count.rows[0].c).toBe(0);
  });

  it("sem login não lê nada", async () => {
    await expect(t.asAnon("select * from public.garments")).rejects.toThrow(
      /permission denied/,
    );
  });

  it("salvar look, ver impacto e excluir peça funcionam", async () => {
    const o = await t.as(
      A,
      `select public.save_outfit('work','casual',array[$1]::uuid[]) id`,
      [garmentId],
    );
    expect(o.rows[0].id).toBeTruthy();
    const impact = await t.as(
      A,
      `select * from public.garment_deletion_impact($1)`,
      [garmentId],
    );
    expect(impact.rows[0].affected_count).toBe(1);
    const del = await t.as(A, `select public.delete_garment($1) p`, [
      garmentId,
    ]);
    expect(del.rows).toHaveLength(1);
  });
});
