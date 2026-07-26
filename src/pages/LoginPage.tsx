import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { FlaskConical, Mail, KeyRound, ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isSupabaseConfigured } from "@/lib/supabase";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { OAuthProvider } from "@/types";

type AuthMode = "login" | "register" | "magic" | "forgot";

export function LoginPage() {
  const {
    user,
    signIn,
    signUp,
    signInWithOAuth,
    signInWithMagicLink,
    resetPassword,
    enterDemo,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const clearMessages = () => {
    setError("");
    setInfo("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);

    if (mode === "magic") {
      const result = await signInWithMagicLink(email);
      setLoading(false);
      if (result.error) setError(result.error);
      else if (result.message) setInfo(result.message);
      return;
    }

    if (mode === "forgot") {
      const result = await resetPassword(email);
      setLoading(false);
      if (result.error) setError(result.error);
      else if (result.message) setInfo(result.message);
      return;
    }

    const result =
      mode === "login"
        ? await signIn(email, password)
        : await signUp(email, password, fullName);

    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (mode === "register") {
      setInfo(
        "Cuenta creada. Si tu proyecto exige confirmación por email, revisa tu bandeja."
      );
    }
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    clearMessages();
    setOauthLoading(true);
    const result = await signInWithOAuth(provider);
    if (result.error) {
      setError(result.error);
      setOauthLoading(false);
    }
    // Si va bien, el navegador redirige al proveedor
  };

  const title =
    mode === "register"
      ? "Crear cuenta"
      : mode === "magic"
        ? "Enlace mágico"
        : mode === "forgot"
          ? "Recuperar contraseña"
          : "Iniciar sesión";

  const description =
    mode === "register"
      ? "Regístrate con email o usa un proveedor social"
      : mode === "magic"
        ? "Te enviamos un enlace para entrar sin contraseña"
        : mode === "forgot"
          ? "Te enviaremos un enlace para restablecerla"
          : "Administración de laboratorio dental";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-background to-cyan-50 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <FlaskConical className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">LabDental</CardTitle>
          <CardDescription>
            {title}
            <span className="mt-1 block">{description}</span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {isSupabaseConfigured ? (
            <>
              {/* Proveedores sociales */}
              {(mode === "login" || mode === "register") && (
                <>
                  <OAuthButtons
                    onProvider={handleOAuth}
                    loading={oauthLoading}
                    disabled={loading}
                  />

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">
                        o con email
                      </span>
                    </div>
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "register" && (
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Nombre completo</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      placeholder="Tu nombre"
                      autoComplete="name"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="usuario@laboratorio.es"
                    autoComplete="email"
                  />
                </div>

                {(mode === "login" || mode === "register") && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Contraseña</Label>
                      {mode === "login" && (
                        <button
                          type="button"
                          className="text-xs text-primary hover:underline"
                          onClick={() => {
                            setMode("forgot");
                            clearMessages();
                          }}
                        >
                          ¿Olvidaste la contraseña?
                        </button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                    />
                  </div>
                )}

                {error && (
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </p>
                )}
                {info && (
                  <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    {info}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={loading || oauthLoading}>
                  {loading
                    ? "Espere…"
                    : mode === "login"
                      ? "Iniciar sesión"
                      : mode === "register"
                        ? "Crear cuenta"
                        : mode === "magic"
                          ? "Enviar enlace mágico"
                          : "Enviar enlace de recuperación"}
                </Button>
              </form>

              {/* Accesos alternativos */}
              {(mode === "login" || mode === "register") && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9"
                    onClick={() => {
                      setMode("magic");
                      clearMessages();
                    }}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Enlace mágico
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9"
                    onClick={() => {
                      setMode(mode === "login" ? "register" : "login");
                      clearMessages();
                    }}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {mode === "login" ? "Registrarse" : "Ya tengo cuenta"}
                  </Button>
                </div>
              )}

              {(mode === "magic" || mode === "forgot") && (
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
                  onClick={() => {
                    setMode("login");
                    clearMessages();
                  }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Volver al login
                </button>
              )}
            </>
          ) : (
            <div className="space-y-3 rounded-lg border border-dashed bg-muted/40 p-4 text-center text-sm text-muted-foreground">
              <p>
                Supabase no está configurado. Configura{" "}
                <code className="rounded bg-muted px-1">VITE_SUPABASE_URL</code> y{" "}
                <code className="rounded bg-muted px-1">VITE_SUPABASE_PUBLISHABLE_KEY</code>{" "}
                para Google y el resto de logins, o entra en modo demo.
              </p>
              <p className="text-xs">
                Guía:{" "}
                <code className="rounded bg-muted px-1">supabase/AUTH_SETUP.md</code>
              </p>
            </div>
          )}

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">o</span>
            </div>
          </div>

          <Button variant="secondary" className="w-full" onClick={enterDemo}>
            Entrar en modo demo
          </Button>

          <p className="text-center text-[11px] text-muted-foreground">
            Al continuar aceptas el uso interno de LabDental por el personal del laboratorio.{" "}
            <Link to="/login" className="underline">
              Solo personal autorizado
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
