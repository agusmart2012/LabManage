import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FlaskConical } from "lucide-react";
import { supabase } from "@/lib/supabase";

/**
 * Destino tras OAuth (Google, Microsoft…) o magic link.
 * Intercambia el código PKCE y redirige al dashboard.
 */
export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Completando inicio de sesión…");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function finishAuth() {
      if (!supabase) {
        setError("Supabase no está configurado.");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const oauthError =
        params.get("error_description") ||
        params.get("error") ||
        hashParams.get("error_description") ||
        hashParams.get("error");

      if (oauthError) {
        setError(decodeURIComponent(oauthError.replace(/\+/g, " ")));
        return;
      }

      try {
        // Flujo PKCE: ?code=...
        const code = params.get("code");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
            window.location.href
          );
          if (exchangeError) throw exchangeError;
        } else {
          // Fallback: sesión ya detectada en el hash (implicit) o cookie
          const { data, error: sessionError } = await supabase.auth.getSession();
          if (sessionError) throw sessionError;
          if (!data.session) {
            // Esperar un momento al evento de auth
            await new Promise((r) => setTimeout(r, 800));
            const retry = await supabase.auth.getSession();
            if (!retry.data.session) {
              throw new Error("No se recibió la sesión. Intenta iniciar sesión de nuevo.");
            }
          }
        }

        if (!cancelled) {
          setMessage("¡Listo! Entrando al laboratorio…");
          navigate("/", { replace: true });
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Error al completar el login");
        }
      }
    }

    void finishAuth();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gradient-to-br from-sky-50 via-background to-cyan-50 p-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
        <FlaskConical className="h-7 w-7" />
      </div>
      {error ? (
        <div className="max-w-md text-center">
          <p className="font-medium text-destructive">{error}</p>
          <button
            type="button"
            className="mt-4 text-sm text-primary underline"
            onClick={() => navigate("/login", { replace: true })}
          >
            Volver al login
          </button>
        </div>
      ) : (
        <>
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">{message}</p>
        </>
      )}
    </div>
  );
}
