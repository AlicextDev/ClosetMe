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

/** Tamanho mínimo da senha (também configurado no Supabase Auth). */
export const MIN_PASSWORD_LENGTH = 8;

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
  if (pass.length < MIN_PASSWORD_LENGTH) {
    throw Object.assign(new Error("Senha curta."), { code: "weak_password" });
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

/**
 * Envia por e-mail o código de recuperação de senha. O Supabase responde do
 * mesmo jeito para e-mails com e sem conta, para não revelar quem é cliente.
 */
export async function sendPasswordResetCode(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw error;
}

/**
 * Confere o código recebido por e-mail e troca a senha. O código abre uma
 * sessão de recuperação; com ela, a senha nova é gravada.
 */
export async function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw Object.assign(new Error("Senha curta."), { code: "weak_password" });
  }
  const { error: otpError } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: code.trim(),
    type: "recovery",
  });
  if (otpError) throw otpError;

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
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
      return `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`;
    case "otp_expired":
    case "invalid_otp":
      return "Código inválido ou vencido. Peça um novo código.";
    case "same_password":
      return "A nova senha precisa ser diferente da anterior.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.";
    default:
      return "Ocorreu um erro ao autenticar. Verifique sua conexão e tente novamente.";
  }
}
