import type { ReactNode } from "react";
import type { OAuthProvider } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function MicrosoftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 23 23" aria-hidden>
      <path fill="#f35325" d="M1 1h10v10H1z" />
      <path fill="#81bc06" d="M12 1h10v10H12z" />
      <path fill="#05a6f0" d="M1 12h10v10H1z" />
      <path fill="#ffba08" d="M12 12h10v10H12z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.757-1.333-1.757-1.09-.745.084-.729.084-.729 1.205.084 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function AppleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.77 15.52c-.03.07-.527 1.82-1.745 3.61-.98 1.45-2 2.9-3.61 2.93-1.56.04-2.06-.93-3.84-.93-1.78 0-2.34.9-3.81.96-1.53.06-2.7-1.57-3.69-3.01-2.01-2.94-3.55-8.31-1.48-11.94.99-1.77 2.77-2.89 4.7-2.92 1.47-.03 2.85 1 3.84 1 1 0 2.57-1.23 4.33-1.05.74.03 2.81.3 4.14 2.25-.11.07-2.47 1.44-2.45 4.3.03 3.41 2.99 4.54 3.03 4.56z" />
    </svg>
  );
}

const PROVIDERS: {
  id: OAuthProvider;
  label: string;
  Icon: (p: { className?: string }) => ReactNode;
  className?: string;
}[] = [
  {
    id: "google",
    label: "Continuar con Google",
    Icon: GoogleIcon,
    className: "border-slate-200 bg-white hover:bg-slate-50 text-slate-800",
  },
  {
    id: "azure",
    label: "Continuar con Microsoft",
    Icon: MicrosoftIcon,
    className: "border-slate-200 bg-white hover:bg-slate-50 text-slate-800",
  },
  {
    id: "github",
    label: "Continuar con GitHub",
    Icon: GitHubIcon,
    className: "border-slate-800 bg-slate-900 hover:bg-slate-800 text-white",
  },
  {
    id: "apple",
    label: "Continuar con Apple",
    Icon: AppleIcon,
    className: "border-black bg-black hover:bg-neutral-900 text-white",
  },
];

interface OAuthButtonsProps {
  onProvider: (provider: OAuthProvider) => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  /** Si solo quieres mostrar algunos (p.ej. solo Google en móvil) */
  providers?: OAuthProvider[];
}

export function OAuthButtons({
  onProvider,
  loading,
  disabled,
  providers,
}: OAuthButtonsProps) {
  const list = providers
    ? PROVIDERS.filter((p) => providers.includes(p.id))
    : PROVIDERS;

  return (
    <div className="grid gap-2">
      {list.map(({ id, label, Icon, className }) => (
        <Button
          key={id}
          type="button"
          variant="outline"
          className={cn("h-11 w-full justify-center gap-3 font-medium", className)}
          disabled={disabled || loading}
          onClick={() => void onProvider(id)}
        >
          <Icon className="h-5 w-5 shrink-0" />
          {label}
        </Button>
      ))}
    </div>
  );
}
