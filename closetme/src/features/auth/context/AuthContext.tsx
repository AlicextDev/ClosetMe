import React, { createContext, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import type { AuthUser } from "../../../types";
import { invalidateGarmentList } from "../../wardrobe/services/garmentService";
import { clearPhotoUrls } from "../../wardrobe/services/imageService";
import {
  signOut as authSignOut,
  formatAuthUser,
  signInWithEmail,
  signUpWithEmail,
  type SignUpResult,
} from "../services/authService";

interface AuthContextData {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (email: string, pass: string) => Promise<void>;
  signUp: (name: string, email: string, pass: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData,
);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Recupera a sessão salva no aparelho e acompanha login, logout e renovação do token.
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session ? formatAuthUser(data.session.user) : null);
      setIsLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        // Sem sessão (saiu ou excluiu a conta): nada da conta fica em cache.
        if (!session) {
          invalidateGarmentList();
          clearPhotoUrls();
        }
        setUser(session ? formatAuthUser(session.user) : null);
        setIsLoading(false);
      },
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn(email: string, pass: string) {
    const authUser = await signInWithEmail(email, pass);
    setUser(authUser);
  }

  async function signUp(name: string, email: string, pass: string) {
    return signUpWithEmail(name, email, pass);
  }

  async function signOut() {
    await authSignOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
