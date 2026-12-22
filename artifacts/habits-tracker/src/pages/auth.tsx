import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Feather, Eye, EyeOff } from 'lucide-react';
import { useLogin, useRegister } from '@workspace/api-client-react';
import { ThemeToggle } from '@/components/theme-toggle';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const [, setLocation] = useLocation();
  const login = useLogin();
  const register = useRegister();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const isRegister = mode === 'register';
  const pending = login.isPending || register.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Utilise au moins 8 caractères pour ton mot de passe.');
      return;
    }
    if (isRegister) {
      if (form.username.trim().length < 2) {
        setError('Donne un prénom ou pseudo d’au moins 2 caractères.');
        return;
      }
      register.mutate(
        { data: { username: form.username.trim(), email: form.email.trim(), password: form.password } },
        {
          onSuccess: () => setLocation('/'),
          onError: () => setError('Impossible de créer ce compte. Vérifie tes informations et réessaie.'),
        }
      );
    } else {
      login.mutate(
        { data: { email: form.email.trim(), password: form.password } },
        {
          onSuccess: () => setLocation('/'),
          onError: () => setError('Identifiants incorrects. Vérifie ton email et mot de passe.'),
        }
      );
    }
  };

  return (
    <div className="min-h-screen paper-texture text-[var(--text)] flex flex-col justify-between p-6 sm:p-10 transition-colors duration-300 relative">
      {/* En-tête avec marque & bascule de thème */}
      <header className="flex items-center justify-between max-w-5xl w-full mx-auto mb-8">
        <Link href="/" className="flex items-center gap-2.5" data-testid="link-auth-brand">
          <span className="grid h-9 w-9 place-items-center rounded-md border-[1.5px] border-[var(--border)] bg-[var(--accent)] text-[var(--on-accent)] shadow-[2px_2px_0px_var(--border)]">
            <Feather size={18} strokeWidth={2.4} />
          </span>
          <span className="font-serif text-2xl font-bold tracking-tight text-[var(--text)]">
            steady<span className="text-[var(--accent)]">.</span>
          </span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Carte d'authentification centrale */}
      <main className="max-w-4xl w-full mx-auto my-auto grid md:grid-cols-[1fr_1.1fr] border-[1.5px] border-[var(--border)] rounded-xl bg-[var(--surface)] shadow-[var(--shadow-hard)] overflow-hidden">
        {/* Volet gauche éditorial */}
        <section className="hidden md:flex flex-col justify-between p-10 bg-[var(--surface-2)] border-r-[1.5px] border-[var(--border)]">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold mb-3">
              Un lieu de constance
            </p>
            <h1 className="font-serif text-4xl font-bold leading-tight text-[var(--text)]">
              La force des <span className="text-[var(--accent)] italic">petits retours.</span>
            </h1>
            <p className="mt-4 text-sm text-[var(--text-muted)] leading-relaxed">
              Un carnet bienveillant pour honorer tes engagements envers toi-même, sans culpabilité ni pression inutile.
            </p>
          </div>

          <div className="pt-8 border-t border-[var(--border-soft)] text-xs text-[var(--text-muted)] italic">
            « Ce que tu as interrompu, tu peux toujours le reprendre aujourd'hui. »
          </div>
        </section>

        {/* Volet droit formulaire */}
        <section className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold">
              {isRegister ? 'Nouvelle inscription' : 'De retour'}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text)] mt-1">
              {isRegister ? 'Ouvrir ton carnet' : 'Reprendre le fil'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {isRegister ? 'Tes habitudes restent strictement personnelles.' : 'Entre tes accès pour accéder à tes rituels.'}
            </p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
                    Ton prénom ou pseudo
                  </label>
                  <input
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="Comment doit-on t'appeler ?"
                    required
                    className="h-11 w-full rounded border-[1.5px] border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                    data-testid="input-username"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
                  Adresse email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="toi@exemple.com"
                  className="h-11 w-full rounded border-[1.5px] border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                  data-testid="input-email"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
                  Mot de passe
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Au moins 8 caractères"
                    className="h-11 w-full rounded border-[1.5px] border-[var(--border)] bg-[var(--bg)] px-3 pr-10 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                    data-testid="input-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
                    aria-label={showPassword ? 'Masquer' : 'Afficher'}
                    data-testid="button-toggle-password"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400" data-testid="status-auth-error">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={pending}
                className="paper-btn-primary h-11 w-full flex items-center justify-center gap-2 text-sm disabled:opacity-50 mt-2"
                data-testid="button-submit-auth"
              >
                {pending ? 'Ouverture…' : isRegister ? 'Créer mon carnet' : 'Accéder au carnet'}
                {!pending && <ArrowRight size={15} />}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
              {isRegister ? 'Tu as déjà un compte ?' : 'Pas encore de carnet ?'}{' '}
              <Link
                href={isRegister ? '/login' : '/register'}
                className="font-bold text-[var(--accent-text)] hover:underline"
                data-testid="link-auth-switch"
              >
                {isRegister ? 'Se connecter' : 'Commencer ici'}
              </Link>
            </p>
          </div>
        </section>
      </main>

      {/* Pied de page discret */}
      <footer className="max-w-5xl w-full mx-auto mt-8 text-center text-xs text-[var(--text-muted)] opacity-75">
        steady. — Carnet d'habitudes minimaliste & serein.
      </footer>
    </div>
  );
}