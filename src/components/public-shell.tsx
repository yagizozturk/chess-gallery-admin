import Link from "next/link";

/** Frame of the public pages (/privacy, /contact): no login, no panel chrome. */
export const APP_NAME = "Chess Gallery";
export const DEVELOPER = "Yağız Öztürk";
export const CONTACT_EMAIL = "yagizozturk@gmail.com";

const LINKS = [
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <nav className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <span className="font-semibold tracking-tight">{APP_NAME}</span>
          <div className="flex gap-5 text-sm text-muted-foreground">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:py-16">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-3xl flex-wrap justify-between gap-2 px-5 py-6 text-xs text-muted-foreground">
          <span>
            © {new Date().getFullYear()} {DEVELOPER}
          </span>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground">
            {CONTACT_EMAIL}
          </a>
        </div>
      </footer>
    </div>
  );
}
