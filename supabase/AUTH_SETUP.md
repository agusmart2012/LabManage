# Configurar login con Google y más (Supabase)

LabDental usa **Supabase Auth** con:

| Método | Descripción |
|--------|-------------|
| **Google** | OAuth (recomendado para el equipo) |
| **Microsoft** | OAuth Azure AD / cuentas personales |
| **GitHub** | OAuth |
| **Apple** | Sign in with Apple |
| **Email + contraseña** | Registro e inicio clásico |
| **Enlace mágico** | OTP por email, sin contraseña |
| **Recuperar contraseña** | Email de reset → `/auth/reset` |
| **Modo demo** | Sin backend, solo prototipo |

---

## 1. Redirect URLs (obligatorio)

En Supabase → **Authentication** → **URL Configuration**:

**Site URL** (producción en Vercel):

```
https://tu-app.vercel.app
```

**Redirect URLs** (añade todas las que uses):

```
http://localhost:5173/auth/callback
http://localhost:5173/auth/reset
https://tu-app.vercel.app/auth/callback
https://tu-app.vercel.app/auth/reset
```

Si tienes dominio propio en Vercel (ej. `https://app.tulaboratorio.com`), añádelo también con `/auth/callback` y `/auth/reset`.

La app redirige OAuth y magic link a `/auth/callback`.

---

## 2. Google

1. [Google Cloud Console](https://console.cloud.google.com/) → crear proyecto.
2. **APIs & Services** → **OAuth consent screen** (External o Internal).
3. **Credentials** → **Create credentials** → **OAuth client ID** → tipo **Web application**.
4. **Authorized JavaScript origins**:
   - `https://<project-ref>.supabase.co`
   - `http://localhost:5173`
5. **Authorized redirect URIs** (importante — es la de Supabase, no la de Vercel):

```
https://<project-ref>.supabase.co/auth/v1/callback
```

6. Copia **Client ID** y **Client Secret**.
7. Supabase → **Authentication** → **Providers** → **Google** → Enable → pega ID y secret → Save.

---

## 3. Microsoft (Azure)

1. [Azure Portal](https://portal.azure.com/) → **Microsoft Entra ID** → **App registrations** → New.
2. Redirect URI (Web):

```
https://<project-ref>.supabase.co/auth/v1/callback
```

3. Certificates & secrets → crear client secret.
4. API permissions: `openid`, `email`, `profile`, `User.Read`.
5. Supabase → Providers → **Azure** → Enable → Client ID, Secret y Tenant URL (o `common`).

---

## 4. GitHub

1. GitHub → Settings → Developer settings → **OAuth Apps** → New.
2. Homepage: URL de tu app.
3. **Authorization callback URL**:

```
https://<project-ref>.supabase.co/auth/v1/callback
```

4. Supabase → Providers → **GitHub** → Client ID + Secret.

---

## 5. Apple

1. Apple Developer → Identifiers → Services ID.
2. Configure Sign in with Apple con redirect:

```
https://<project-ref>.supabase.co/auth/v1/callback
```

3. Supabase → Providers → **Apple** (sigue la guía oficial de Supabase; requiere Secret Key JWT).

---

## 6. Email (contraseña, magic link, reset)

En **Authentication** → **Providers** → **Email**:

- Enable Email provider
- (Opcional) Disable “Confirm email” en desarrollo
- Magic Link / OTP suele estar activo por defecto

Plantillas de email: **Authentication** → **Email Templates** (puedes traducirlas al español).

---

## 7. Variables de entorno

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...
```

En **Vercel** → Project → Settings → Environment Variables, las mismas con prefijo `VITE_`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Marca Production (y Preview si quieres auth en previews). Tras guardar, haz **Redeploy**.

---

## 8. Esquema

Ejecuta `schema.sql` (incluye `avatar_url` y trigger compatible con OAuth).

Tras el primer login con Google, el usuario aparece en `profiles` con nombre y foto. El rol por defecto es `recepcion`. Para admin:

```sql
update public.profiles
set role = 'admin'
where email = 'tu@gmail.com';
```

---

## 9. Solo personal del lab (opcional)

Para restringir dominios de Google Workspace, en Google Cloud OAuth consent o en un trigger:

```sql
-- Ejemplo: solo emails del dominio del lab
create or replace function public.enforce_email_domain()
returns trigger as $$
begin
  if new.email is not null
     and new.email not like '%@tulaboratorio.com'
     and new.email not like '%@gmail.com' -- quita o ajusta
  then
    raise exception 'Email no autorizado';
  end if;
  return new;
end;
$$ language plpgsql;

-- Adapta la política a tu caso real antes de activarla.
```

Mejor aún: en Supabase **Auth Hooks** o invitación manual de usuarios.

---

## Flujo en la app

```
Login → Continuar con Google
     → redirect a Google
     → Google → Supabase /auth/v1/callback
     → Supabase → tu-app/auth/callback?code=...
     → exchangeCodeForSession → dashboard
```

Si un botón dice “Provider not enabled”, activa ese proveedor en el panel de Supabase.
