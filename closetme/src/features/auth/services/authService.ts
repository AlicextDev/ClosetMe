import type { User } from "@supabase/supabase-js";
import { supabase } from "../../../lib/supabase";
import type { AuthUser } from "../../../types";

export function formatAuthUser(user: User): AuthUser {
  const name = user.user_metadata?.name;
  return {
    uid: user.id,
    email: user.email ?? null,
    displayName: typeof name === "string" ? name : null,
  };
}

export interface SignUpResult {
  user: AuthUser;
  /** true quando o projeto exige confirmar o e-mail antes do primeiro login. */
  needsEmailConfirmation: boolean;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  pass: string,
): Promise<SignUpResult> {
  if (pass.length < 6) {
    throw new Error("A senha deve ter no mínimo 6 caracteres.");
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: pass,
    options: { data: { name: name.trim() } },
  });
  if (error) throw error;
  if (!data.user) throw new Error("Não foi possível criar a conta.");

  // Com "confirmar e-mail" ativo, um e-mail já cadastrado volta sem identidades.
  if (data.user.identities && data.user.identities.length === 0) {
    throw Object.assign(new Error("E-mail já cadastrado."), {
      code: "user_already_exists",
    });
  }

  return {
    user: formatAuthUser(data.user),
    needsEmailConfirmation: !data.session,
  };
}

export async function signInWithEmail(
  email: string,
  pass: string,
): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: pass,
  });
  if (error) throw error;
  return formatAuthUser(data.user);
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Traduz o código de erro do Supabase Auth para uma mensagem em português. */
export function translateAuthError(code: string): string {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return "Este e-mail já está em uso.";
    case "email_address_invalid":
    case "validation_failed":
      return "E-mail inválido.";
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "email_not_confirmed":
      return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
    case "weak_password":
      return "A senha deve ter no mínimo 6 caracteres.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.";
    default:
      return "Ocorreu um erro ao autenticar. Verifique sua conexão e tente novamente.";
  }
}
