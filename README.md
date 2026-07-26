# LabDental — Administración de laboratorio dental

Aplicación web para gestionar un laboratorio dental: órdenes de trabajo, clientes (dentistas/clínicas), inventario, facturación, usuarios y reportes.

**Stack:** React 18 + Vite + TypeScript + Tailwind CSS + Supabase · Hosting recomendado: **Vercel**.

## Módulos

| Módulo | Descripción |
|--------|-------------|
| **Dashboard** | KPIs, entregas próximas, stock bajo, gráficos |
| **Órdenes** | Flujo: recibida → diseño → proceso → QC → lista → entregada |
| **Clientes** | Dentistas y clínicas |
| **Inventario** | Materiales, stock mínimo, proveedores |
| **Facturación** | Facturas, IVA, estados de cobro |
| **Reportes** | Producción, ingresos, top clientes |
| **Usuarios** | Roles: admin, recepción, técnico, facturación |

---

## Publicar en GitHub + Vercel (guía rápida)

### 1. Subir a GitHub

Desde la carpeta `labapp`:

```bash
git init
git add .
git commit -m "Initial commit: LabDental app"
```

Crea un repo vacío en [github.com/new](https://github.com/new) (sin README ni .gitignore) y enlázalo:

```bash
git branch -M main
git remote add origin https://github.com/TU_USUARIO/labdental.git
git push -u origin main
```

> **Importante:** no subas `.env` (ya está en `.gitignore`). Solo se sube `.env.example`.

### 2. Desplegar en Vercel

1. Entra en [vercel.com](https://vercel.com) e inicia sesión con GitHub.
2. **Add New… → Project** e importa el repositorio.
3. Vercel detecta **Vite** automáticamente. Comprueba:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. En **Environment Variables** añade:

| Name | Value |
|------|--------|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | tu anon / publishable key |

5. **Deploy**. La URL será algo como `https://labdental-xxx.vercel.app`.

Sin variables de Supabase la app sigue funcionando en **modo demo**.

### 3. Configurar Supabase para producción

En Supabase → **Authentication** → **URL Configuration**:

- **Site URL:** `https://tu-app.vercel.app`
- **Redirect URLs** (añade todas):

```
http://localhost:5173/auth/callback
http://localhost:5173/auth/reset
https://tu-app.vercel.app/auth/callback
https://tu-app.vercel.app/auth/reset
```

Si usas dominio custom en Vercel, añade también esas URLs.

Guía completa de OAuth (Google, Microsoft, etc.): [`supabase/AUTH_SETUP.md`](supabase/AUTH_SETUP.md).

### 4. Redeploy tras cambiar env vars

En Vercel: **Settings → Environment Variables** → guarda → **Deployments → … → Redeploy**.

---

## Inicio rápido (local)

1. Instala [Node.js 20+](https://nodejs.org/) (recomendado 22).
2. En la carpeta del proyecto:

```bash
npm install
cp .env.example .env
npm run dev
```

3. Abre `http://localhost:5173` y pulsa **Entrar en modo demo** (funciona sin Supabase).

En Windows PowerShell, si no tienes `cp`:

```powershell
Copy-Item .env.example .env
```

## Autenticación

Soporta varios métodos (vía Supabase Auth):

- **Google**, **Microsoft**, **GitHub**, **Apple** (OAuth)
- **Email + contraseña**
- **Enlace mágico** (sin contraseña)
- **Recuperar contraseña**
- **Modo demo** (sin backend)

## Configurar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecuta el contenido de `supabase/schema.sql`.
3. En **Project Settings → API**, copia URL y `anon` / publishable key.
4. Rellena `.env` local y las variables en Vercel:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...
```

5. Configura redirect URLs (local + Vercel) como arriba.
6. Activa proveedores en **Authentication → Providers** — ver `AUTH_SETUP.md`.

El primer usuario OAuth o registro obtiene rol `recepcion`. Para admin:

```sql
update public.profiles set role = 'admin' where email = 'tu@email.com';
```

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (`dist/`) |
| `npm run preview` | Previsualizar el build local |
| `npm run lint` | ESLint |

## Roles (uso interno del lab)

| Rol | Enfoque |
|-----|---------|
| `admin` | Todo + usuarios |
| `recepcion` | Clientes y altas de órdenes |
| `tecnico` | Pipeline de producción e inventario |
| `facturacion` | Facturas y cobros |

Las políticas RLS del esquema permiten acceso a personal autenticado activo. Puedes endurecer por `role` en `schema.sql`.

## Estructura

```
src/
  components/   # UI y layout
  context/      # Auth + datos (demo o Supabase)
  lib/          # supabase, utils, demo-data
  pages/        # pantallas
  types/        # tipos de dominio
supabase/
  schema.sql    # tablas, triggers, RLS
  AUTH_SETUP.md # OAuth y redirect URLs
vercel.json     # SPA rewrites para Vercel
```

## Moneda e idioma

- Interfaz en **español**
- Importes en **EUR** (cambia `formatCurrency` en `src/lib/utils.ts` si necesitas otra moneda)

## Licencia

Uso interno / proyecto propio.
