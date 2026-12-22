import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const stored = localStorage.getItem('theme');
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      const meta = document.getElementById('theme-color-meta');
      if (meta) meta.setAttribute('content', '#171411');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      const meta = document.getElementById('theme-color-meta');
      if (meta) meta.setAttribute('content', '#F6F1E7');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';

    // Utilisation de l'API View Transitions si disponible et si l'utilisateur n'a pas activé prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('startViewTransition' in document && !prefersReducedMotion) {
      (document as any).startViewTransition(() => {
        setThemeState(nextTheme);
      });
    } else {
      setThemeState(nextTheme);
    }
  };

  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-subtle)] hover:shadow-[var(--shadow-hard)] hover:bg-[var(--surface-2)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${className}`}
      aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={isDark ? 'Mode clair (Carnet papier)' : 'Mode sombre (Chocolat chaud)'}
      data-testid="button-theme-toggle"
    >
      <div className="relative h-5 w-5 flex items-center justify-center">
        {/* Rayons du soleil (rétractables en mode sombre) */}
        <motion.g
          initial={false}
          animate={{
            scale: isDark ? 0 : 1,
            opacity: isDark ? 0 : 1,
            rotate: isDark ? -45 : 0,
          }}
          transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[var(--accent)]"
          >
            {/* Rayons radiaux */}
            <line x1="12" y1="1" x2="12" y2="3" />
            <line x1="12" y1="21" x2="12" y2="23" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="1" y1="12" x2="3" y2="12" />
            <line x1="21" y1="12" x2="23" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
          </svg>
        </motion.g>

        {/* Corps central (Soleil rond -> Croissant de lune morphing) */}
        <motion.svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            rotate: isDark ? 0 : 90,
            scale: isDark ? 1 : 0.85,
          }}
          transition={{
            type: 'spring',
            stiffness: 280,
            damping: 22,
          }}
          className="text-[var(--text)]"
        >
          {isDark ? (
            /* Croissant de lune en mode sombre */
            <motion.path
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"
              fill="currentColor"
              className="text-[var(--accent)]"
            />
          ) : (
            /* Cercle central du soleil en mode clair */
            <motion.circle
              cx="12"
              cy="12"
              r="5"
              fill="currentColor"
              className="text-[var(--accent)]"
            />
          )}
        </motion.svg>
      </div>
    </button>
  );
}
