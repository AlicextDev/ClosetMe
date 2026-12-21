import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from "@supabase/supabase-js";
import { supabase } from "./supabase";

/**
 * Chama uma Edge Function e, em caso de erro, lança um Error com a mensagem
 * em português que a função devolveu ({ error: "..." }) (RNF05).
 */
export async function invokeFunction<T>(
  name: string,
  body: Record<string, unknown>,
  fallbackMessage: string,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body });

  if (error) {
    let message = fallbackMessage;
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => null);
      if (typeof payload?.error === "string") message = payload.error;
    }
    throw new Error(message);
  }
  return data as T;
}

/** Status de falhas passageiras: erro interno, gateway e função que não subiu a tempo. */
const TRANSIENT_STATUS = [500, 502, 504, 546];

/** Falha de rede ou do servidor que costuma passar numa segunda tentativa. */
export function isTransientFunctionError(error: unknown): boolean {
  if (error instanceof FunctionsFetchError) return true;
  if (error instanceof FunctionsRelayError) return true;
  if (error instanceof FunctionsHttpError) {
    return TRANSIENT_STATUS.includes(error.context.status);
  }
  return false;
}

/**
 * Chama uma Edge Function e, se a primeira chamada falhar por um motivo
 * passageiro (ex.: a função "acordando" depois de um tempo parada), tenta
 * mais uma vez. Erros como limite diário ou login inválido não repetem.
 */
export async function invokeWithRetry<T>(
  name: string,
  body: Record<string, unknown>,
  retryDelayMs = 1500,
) {
  const first = await supabase.functions.invoke<T>(name, { body });
  if (!first.error || !isTransientFunctionError(first.error)) return first;

  console.warn(`[ClosetMe] ${name} falhou; tentando de novo.`, first.error);
  await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  return supabase.functions.invoke<T>(name, { body });
}
