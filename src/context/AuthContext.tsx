import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import type { OAuthProvider, Profile, UserRole } from "@/types";
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { DEMO_USER } from "@/lib/demo-data";

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  isDemo: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role?: UserRole
  ) => Promise<{ error?: string }>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<{ error?: string }>;
  signInWithMagicLink: (email: string) => Promise<{ error?: string; message?: string }>;
  resetPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  enterDemo: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function nameFromAuthUser(authUser: User): string {
  const meta = authUser.user_metadata ?? {};
  return (
    (meta.full_name as string | undefined) ||
    (meta.name as string | undefined) ||
    (meta.preferred_username as string | undefined) ||
    authUser.email?.split("@")[0] ||
    "Usuario"
  );
}

function avatarFromAuthUser(authUser: User): string | null {
  const meta = authUser.user_metadata ?? {};
  return (
    (meta.avatar_url as string | undefined) ||
    (meta.picture as string | undefined) ||
    null
  );
}

/** Lee el perfil o lo crea/actualiza (útil con Google y otros OAuth). */
async function ensureProfile(authUser: User): Promise<Profile | null> {
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  const email = authUser.email ?? "";
  const full_name = nameFromAuthUser(authUser);
  const avatar_url = avatarFromAuthUser(authUser);

  if (existing) {
    const needsUpdate =
      (!existing.avatar_url && avatar_url) ||
      (existing.full_name === existing.email?.split("@")[0] && full_name !== existing.full_name);

    if (needsUpdate) {
      const { data: updated } = await supabase
        .from("profiles")
        .update({
          full_name: existing.full_name || full_name,
          avatar_url: existing.avatar_url || avatar_url,
          email: email || existing.email,
        })
        .eq("id", authUser.id)
        .select("*")
        .single();
      return (updated as Profile) ?? (existing as Profile);
    }
    return existing as Profile;
  }

  const { data: created, error } = await supabase
    .from("profiles")
    .insert({
      id: authUser.id,
      email,
      full_name,
      avatar_url,
      role: "recepcion",
      active: true,
    })
    .select("*")
    .single();

  if (error) {
    // Carrera con el trigger handle_new_user: reintentar lectura
    const { data: retry } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();
    return (retry as Profile) ?? null;
  }

  return created as Profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session?.user) {
        const profile = await ensureProfile(data.session.user);
        if (mounted) {
          setUser(profile);
          setIsDemo(false);
        }
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        // Evitar deadlock de Supabase: no await queries pesadas en el callback síncrono
        setTimeout(async () => {
          const profile = await ensureProfile(session.user);
          if (mounted) {
            setUser(profile);
            setIsDemo(false);
            setLoading(false);
          }
        }, 0);
      } else if (event === "SIGNED_OUT") {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: "Supabase no configurado. Usa el modo demo." };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: translateAuthError(error.message) };
    return {};
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, role: UserRole = "recepcion") => {
      if (!supabase) {
        return { error: "Supabase no configurado. Usa el modo demo." };
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, role },
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });
      if (error) return { error: translateAuthError(error.message) };
      return {};
    },
    []
  );

  const signInWithOAuth = useCallback(async (provider: OAuthProvider) => {
    if (!supabase) {
      return { error: "Supabase no configurado. Usa el modo demo." };
    }

    const scopes =
      provider === "azure"
        ? "email profile openid"
        : provider === "google"
          ? "email profile"
          : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: getAuthRedirectUrl(),
        scopes,
        queryParams:
          provider === "google"
            ? { access_type: "online", prompt: "select_account" }
            : undefined,
      },
    });

    if (error) return { error: translateAuthError(error.message) };
    return {};
  }, []);

  const signInWithMagicLink = useCallback(async (email: string) => {
    if (!supabase) {
      return { error: "Supabase no configurado. Usa el modo demo." };
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        shouldCreateUser: true,
      },
    });
    if (error) return { error: translateAuthError(error.message) };
    return {
      message: "Te enviamos un enlace mágico. Revisa tu correo (y spam).",
    };
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) {
      return { error: "Supabase no configurado." };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    });
    if (error) return { error: translateAuthError(error.message) };
    return {
      message: "Si el email existe, recibirás un enlace para restablecer la contraseña.",
    };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase && !isDemo) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsDemo(false);
  }, [isDemo]);

  const enterDemo = useCallback(() => {
    setUser(DEMO_USER);
    setIsDemo(true);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isDemo,
      signIn,
      signUp,
      signInWithOAuth,
      signInWithMagicLink,
      resetPassword,
      signOut,
      enterDemo,
    }),
    [
      user,
      loading,
      isDemo,
      signIn,
      signUp,
      signInWithOAuth,
      signInWithMagicLink,
      resetPassword,
      signOut,
      enterDemo,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}

function translateAuthError(message: string): string {
  const map: Record<string, string> = {
    "Invalid login credentials": "Email o contraseña incorrectos",
    "Email not confirmed": "Debes confirmar tu email antes de entrar",
    "User already registered": "Este email ya está registrado",
    "Signup requires a valid password": "La contraseña no es válida",
    "Password should be at least 6 characters": "La contraseña debe tener al menos 6 caracteres",
    "For security purposes, you can only request this after": "Espera un momento antes de pedir otro enlace",
    "Provider not enabled": "Este proveedor no está activado en Supabase",
    "Unable to exchange external code": "No se pudo completar el login social. Inténtalo de nuevo.",
  };
  for (const [en, es] of Object.entries(map)) {
    if (message.includes(en)) return es;
  }
  return message;
}
