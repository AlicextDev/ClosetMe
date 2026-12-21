import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("../../src/lib/supabase", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

const { invokeWithRetry, isTransientFunctionError } =
  await import("../../src/lib/functions");

const httpError = (status: number) =>
  new FunctionsHttpError(new Response("{}", { status }));

describe("isTransientFunctionError", () => {
  it("considera passageiras as falhas de rede e de servidor", () => {
    expect(isTransientFunctionError(new FunctionsFetchError("rede"))).toBe(
      true,
    );
    expect(isTransientFunctionError(httpError(500))).toBe(true);
    expect(isTransientFunctionError(httpError(546))).toBe(true);
  });

  it("não repete limite diário, login inválido ou pedido inválido", () => {
    expect(isTransientFunctionError(httpError(429))).toBe(false);
    expect(isTransientFunctionError(httpError(401))).toBe(false);
    expect(isTransientFunctionError(httpError(400))).toBe(false);
  });
});

describe("invokeWithRetry", () => {
  beforeEach(() => invoke.mockReset());

  it("tenta de novo uma vez quando a primeira chamada falha por pouco", async () => {
    invoke
      .mockResolvedValueOnce({ data: null, error: httpError(502) })
      .mockResolvedValueOnce({ data: { result: 1 }, error: null });

    const res = await invokeWithRetry("f", { a: 1 }, 0);

    expect(res.data).toEqual({ result: 1 });
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("não repete quando o erro não é passageiro", async () => {
    invoke.mockResolvedValueOnce({ data: null, error: httpError(429) });

    const res = await invokeWithRetry("f", {}, 0);

    expect(res.error).toBeTruthy();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("não repete quando deu certo de primeira", async () => {
    invoke.mockResolvedValueOnce({ data: { ok: true }, error: null });

    await invokeWithRetry("f", {}, 0);

    expect(invoke).toHaveBeenCalledTimes(1);
  });
});
