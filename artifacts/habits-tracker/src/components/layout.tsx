import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  CalendarDays,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  X,
  BookOpen,
  Feather,
} from 'lucide-react';
import { useGetCurrentUser, useLogout } from '@workspace/api-client-react';
import { ThemeToggle } from './theme-toggle';

const navItems = [
  { href: '/', label: 'Aperçu', icon: LayoutDashboard, note: 'Aujourd’hui & semaine' },
  { href: '/habits', label: 'Mes habitudes', icon: ListChecks, note: 'Toutes tes pratiques' },
  { href: '/calendar', label: 'Calendrier', icon: CalendarDays, note: 'Le fil des mois' },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const userQuery = useGetCurrentUser();
  const logout = useLogout();
  const username = userQuery.data?.username ?? 'toi';

  const signOut = () => {
    logout.mutate(undefined, { onSuccess: () => setLocation('/login') });
  };

  const todayFormatted = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="min-h-screen paper-texture text-[var(--text)] antialiased flex flex-col md:flex-row transition-colors duration-300">
      {/* ── Barre latérale Carnet (Desktop & Mobile Drawer) ─────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r-[1.5px] border-[var(--border)] bg-[var(--surface)] p-6 transition-all duration-300 md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* En-tête de marque */}
        <div className="mb-8 flex items-start justify-between">
          <Link href="/" className="group inline-block" data-testid="link-brand">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-md border-[1.5px] border-[var(--border)] bg-[var(--accent)] text-[var(--on-accent)] shadow-[2px_2px_0px_var(--border)] transition-transform group-hover:-translate-y-0.5">
                <Feather size={18} strokeWidth={2.4} />
              </span>
              <span className="font-serif text-2xl font-bold tracking-tight text-[var(--text)]">
                steady<span className="text-[var(--accent)]">.</span>
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-muted)] italic leading-tight">
              Carnet de rituels & petites victoires.
            </p>
          </Link>
          <button
            className="p-1 rounded border border-[var(--border)] md:hidden text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
            data-testid="button-close-navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Séparateur éditorial */}
        <div className="mb-4 h-[1px] bg-[var(--border-soft)]" />

        {/* Navigation principale */}
        <nav className="space-y-2">
          {navItems.map(({ href, label, icon: Icon, note }) => {
            const active = location === href;
            return (
              <Link
                href={href}
                key={href}
                onClick={() => setMenuOpen(false)}
                data-testid={`link-nav-${label.toLowerCase().replace(' ', '-')}`}
                className={`group flex items-center justify-between rounded-lg border-[1.5px] p-3 transition-all ${
                  active
                    ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[var(--shadow-subtle)] text-[var(--text)] font-bold'
                    : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] hover:shadow-[var(--shadow-subtle)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-7 w-7 place-items-center rounded ${
                      active ? 'bg-[var(--accent)] text-[var(--on-accent)]' : 'text-inherit'
                    }`}
                  >
                    <Icon size={17} strokeWidth={active ? 2.5 : 2} />
                  </span>
                  <div>
                    <div className="text-sm font-semibold">{label}</div>
                    <div className="text-[11px] text-[var(--text-muted)] font-normal opacity-90">{note}</div>
                  </div>
                </div>
                {active && (
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bloc utilisateur en bas */}
        <div className="mt-auto pt-6 space-y-3">
          <div className="rounded-lg border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] p-3.5 shadow-[var(--shadow-subtle)]">
            <div className="flex items-center gap-3 mb-3">
              <span className="grid h-8 w-8 place-items-center rounded border border-[var(--border)] bg-[var(--surface)] text-xs font-bold uppercase font-serif text-[var(--text)]">
                {username.slice(0, 2)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[var(--text)]" data-testid="text-sidebar-username">
                  {username}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Régularité sereine
                </p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="flex w-full items-center justify-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] py-1.5 text-xs font-semibold text-[var(--text-muted)] transition-all hover:bg-[var(--accent)] hover:text-[var(--on-accent)] hover:border-[var(--border)] cursor-pointer"
              data-testid="button-logout"
            >
              <LogOut size={13} /> Se déconnecter
            </button>
          </div>
        </div>
      </aside>

      {/* Fond sombre pour mobile */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* ── Contenu Principal ────────────────────────────────────────── */}
      <div className="flex-1 md:pl-[280px] flex flex-col min-h-screen">
        {/* Bandeau supérieur éditorial */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b-[1.5px] border-[var(--border)] bg-[var(--bg)]/95 px-6 backdrop-blur-md transition-colors duration-300">
          <div className="flex items-center gap-3">
            <button
              className="p-2 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] md:hidden cursor-pointer"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
              data-testid="button-open-navigation"
            >
              <Menu size={18} />
            </button>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[var(--accent-text)]">
              {todayFormatted}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-xs italic text-[var(--text-muted)] hidden lg:block">
              « Pas de jugement, juste le fil des retours. »
            </div>
            {/* Bouton de bascule Clair / Sombre */}
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-6 md:p-10 max-w-[1240px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export function LoadingScreen() {
  return (
    <div className="min-h-screen paper-texture p-8 md:p-14 flex items-center justify-center">
      <div className="paper-card p-8 max-w-sm w-full text-center space-y-4">
        <div className="mx-auto grid h-10 w-10 place-items-center rounded border-[1.5px] border-[var(--border)] bg-[var(--accent)] text-[var(--on-accent)] animate-spin">
          <BookOpen size={20} />
        </div>
        <h2 className="font-serif text-lg font-bold text-[var(--text)]">Ouverture du carnet…</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Préparation de tes habitudes et de tes repères.
        </p>
      </div>
    </div>
  );
}