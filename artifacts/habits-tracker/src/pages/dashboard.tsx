import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import {
  ArrowRight,
  Check,
  Flame,
  Pin,
  Plus,
  TrendingUp,
  Calendar as CalendarIcon,
  Sparkles,
  Moon,
  Sun,
  Clock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useGetDashboard,
  useGetHabits,
  useGetLogs,
  useToggleLog,
  useCreateHabit,
  getGetDashboardQueryKey,
  getGetHabitsQueryKey,
  getGetLogsQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { AppLayout, LoadingScreen } from '@/components/layout';
import { HabitForm } from '@/components/habit-form';
import {
  formatDays,
  formatDateFrench,
  formatShortDate,
  getTomorrowKey,
  getTimeUntilCutoff,
} from '@/lib/format';

const dayKey = (date: Date) => date.toISOString().slice(0, 10);
const normalizeDateKey = (value: string | Date | undefined | null): string => {
  if (!value) return new Date().toISOString().slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
};

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const dashboard = useGetDashboard();
  const habits = useGetHabits();
  const createHabit = useCreateHabit();

  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow'>('today');
  const [isTomorrowFormOpen, setIsTomorrowFormOpen] = useState(false);

  const logsParams = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    return { startDate: dayKey(start), endDate: dayKey(end) };
  }, []);

  const logs = useGetLogs(logsParams);
  const toggle = useToggleLog();
  const [toggledId, setToggledId] = useState<number | null>(null);

  const today = useMemo(() => normalizeDateKey(dashboard.data?.today), [dashboard.data?.today]);
  // Recalcule à chaque refetch serveur (au focus, etc.) — jamais bloqué à la valeur du montage.
  const tomorrowKey = useMemo(() => getTomorrowKey(), [dashboard.data]);
  const cutoffInfo = useMemo(() => getTimeUntilCutoff(), [dashboard.data]);

  const completed = useMemo(() => {
    const set = new Set<number>();
    for (const log of logs.data ?? []) {
      if (normalizeDateKey(log.date) === today && log.completed) {
        set.add(log.habitId);
      }
    }
    return set;
  }, [logs.data, today]);

  if (dashboard.isLoading || habits.isLoading) return <LoadingScreen />;
  if (dashboard.isError || habits.isError) {
    return (
      <AppLayout>
        <ErrorState onRetry={() => { void dashboard.refetch(); void habits.refetch(); }} />
      </AppLayout>
    );
  }

  const habitList = habits.data ?? [];
  const data = dashboard.data;

  // Habitudes actives aujourd'hui :
  // - épinglées : permanentes (depuis leur création)
  // - non-épinglées : éphémères (uniquement le jour de leur création)
  const todayHabits = habitList.filter((h) => {
    const createdStr = normalizeDateKey(h.createdAt);
    if (h.pinned) {
      return createdStr <= today;
    } else {
      return createdStr === today;
    }
  });

  // Habitudes prévues pour demain :
  // - épinglées : permanentes (actives demain aussi)
  // - non-épinglées : uniquement celles créées POUR demain
  const tomorrowHabits = habitList.filter((h) => {
    const createdStr = normalizeDateKey(h.createdAt);
    if (h.pinned) {
      return createdStr <= tomorrowKey;
    } else {
      return createdStr === tomorrowKey;
    }
  });

  // Habitudes fraîchement créées pour demain (badge +N)
  const newTomorrowHabits = habitList.filter((h) => {
    const createdStr = normalizeDateKey(h.createdAt);
    return createdStr === tomorrowKey;
  });

  const total = todayHabits.length;
  const completedCount = completed.size;
  const completionRate = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const toggleHabit = (habitId: number, next: boolean) => {
    setToggledId(habitId);
    toggle.mutate(
      { data: { habitId, date: today, completed: next } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetLogsQueryKey() });
          setTimeout(() => setToggledId(null), 400);
        },
      }
    );
  };

  const handleSaveTomorrowHabit = (formData: any) => {
    createHabit.mutate(
      { data: { ...formData, startDate: tomorrowKey } },
      {
        onSuccess: () => {
          setIsTomorrowFormOpen(false);
          void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        },
      }
    );
  };

  return (
    <AppLayout>
      <div className="space-y-10">
        {/* ── En-tête éditorial ────────────────────────────────────────── */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold">
                {activeTab === 'today' ? formatDateFrench(today) : `Veille de demain • ${formatDateFrench(tomorrowKey)}`}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text)] mt-1">
                {activeTab === 'today' ? (
                  <>Le fil de tes <span className="text-[var(--accent)] italic">journées.</span></>
                ) : (
                  <>Préparation de <span className="text-[var(--accent)] italic">demain.</span></>
                )}
              </h1>
              <p className="mt-2 text-sm text-[var(--text-muted)] max-w-xl">
                {activeTab === 'today'
                  ? 'Une petite victoire reste une victoire. Pas de performance à battre, juste la constance douce de revenir.'
                  : 'Prépare tes pratiques du lendemain en toute tranquillité.'}
              </p>
            </div>

            {/* Commutateur Aujourd'hui / Demain */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 p-1 rounded-lg border-[1.5px] border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-subtle)]">
                <button
                  onClick={() => setActiveTab('today')}
                  className={`px-3 py-1.5 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'today'
                      ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)] font-bold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                  data-testid="tab-today"
                >
                  <Sun size={13} /> Aujourd'hui
                </button>
                <button
                  onClick={() => setActiveTab('tomorrow')}
                  className={`px-3 py-1.5 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'tomorrow'
                      ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)] font-bold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                  data-testid="tab-tomorrow"
                >
                  <Moon size={13} /> Préparer demain
                  {newTomorrowHabits.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-mono font-bold">
                      +{newTomorrowHabits.length}
                    </span>
                  )}
                </button>
              </div>

              {activeTab === 'today' ? (
                <Link
                  href="/habits"
                  className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs"
                  data-testid="link-manage-habits"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  Nouvelle habitude
                </Link>
              ) : (
                <button
                  onClick={() => setIsTomorrowFormOpen(true)}
                  className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs"
                  data-testid="button-open-tomorrow-modal"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  Ajouter pour demain
                </button>
              )}
            </div>
          </div>
        </section>

        {activeTab === 'today' ? (
          <>
            {/* ── Les Grands Chiffres (Stars de l'interface) ─────────────── */}
            <section className="grid gap-5 sm:grid-cols-3">
              {/* Bloc 1 : Réalisations du jour */}
              <div className="paper-card p-6 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Aujourd'hui
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]">
                    {completionRate}%
                  </span>
                </div>
                <div className="my-4 flex items-baseline gap-2">
                  <span className="stat-number text-5xl sm:text-6xl text-[var(--accent)]" data-testid="text-completed-today">
                    {completedCount}
                  </span>
                  <span className="font-serif text-2xl font-bold text-[var(--text-muted)]">
                    / {total}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] ml-1">habitudes</span>
                </div>
                {/* Jauge carnet tactile */}
                <div className="h-2 w-full rounded border border-[var(--border)] bg-[var(--surface-2)] p-[1px]">
                  <motion.div
                    className="h-full rounded bg-[var(--accent)]"
                    initial={{ width: 0 }}
                    animate={{ width: `${completionRate}%` }}
                    transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
                  />
                </div>
              </div>

              {/* Bloc 2 : Plus longue série */}
              <div className="paper-card p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Plus longue série
                  </span>
                  <Flame size={16} className="text-[var(--accent)]" />
                </div>
                <div className="my-4 flex items-baseline gap-2">
                  <span className="stat-number text-5xl sm:text-6xl text-[var(--text)]" data-testid="text-best-streak">
                    {data?.bestStreak ?? 0}
                  </span>
                  <span className="font-serif text-2xl font-bold text-[var(--text-muted)]">
                    {data?.bestStreak === 1 ? 'jour' : 'jours'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Ton point d'ancrage le plus régulier.
                </p>
              </div>

              {/* Bloc 3 : Régularité de la semaine */}
              <div className="paper-card p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Régularité 7j
                  </span>
                  <TrendingUp size={16} className="text-[var(--accent)]" />
                </div>
                <div className="my-4 flex items-baseline gap-1">
                  <span className="stat-number text-5xl sm:text-6xl text-[var(--text)]" data-testid="text-weekly-average">
                    {data?.completionRate ?? 0}
                  </span>
                  <span className="font-serif text-3xl font-bold text-[var(--text-muted)]">
                    %
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Régularité globale sur 7 jours.
                </p>
              </div>
            </section>

            {/* ── Deux colonnes asymétriques : Habitudes & Semaine ───────── */}
            <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] items-start">
              {/* Colonne gauche : Habitudes du jour */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b-[1.5px] border-[var(--border)] pb-3">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[var(--text)]">Rituels du jour</h2>
                    <p className="text-xs text-[var(--text-muted)]">Coche au fur et à mesure de ta journée.</p>
                  </div>
                  <span className="paper-tag">
                    {completedCount} sur {todayHabits.length} fait{completedCount > 1 ? 's' : ''}
                  </span>
                </div>

                {todayHabits.length === 0 ? (
                  <EmptyHabits />
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence mode="popLayout">
                      {todayHabits.map((habit, index) => {
                        const isDone = completed.has(habit.id);
                        const isAnimating = toggledId === habit.id;
                        const streakCount = habit.currentStreak ?? 0;

                        return (
                          <motion.div
                            key={habit.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05, duration: 0.3 }}
                            className={`paper-card-interactive p-4 flex items-center gap-4 ${
                              isDone ? 'bg-[var(--surface-2)]/60' : 'bg-[var(--surface)]'
                            }`}
                            data-testid={`row-today-habit-${habit.id}`}
                          >
                            {/* Bouton Case à cocher tactile */}
                            <button
                              onClick={() => toggleHabit(habit.id, !isDone)}
                              disabled={toggle.isPending}
                              className={`grid h-8 w-8 shrink-0 place-items-center rounded border-[1.5px] transition-all cursor-pointer ${
                                isDone
                                  ? 'border-[var(--border)] bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)]'
                                  : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] hover:border-[var(--accent)]'
                              } ${isAnimating ? 'scale-90' : 'scale-100'}`}
                              aria-label={isDone ? `Décocher ${habit.name}` : `Cocher ${habit.name}`}
                              data-testid={`button-toggle-habit-${habit.id}`}
                            >
                              {isDone && <Check size={16} strokeWidth={3} />}
                            </button>

                            {/* Détails de l'habitude */}
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm font-semibold transition-all ${
                                  isDone
                                    ? 'text-[var(--text-muted)] line-through opacity-80'
                                    : 'text-[var(--text)]'
                                }`}
                              >
                                {habit.name}
                              </p>
                              <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                                {habit.description || (habit.frequency === 'daily' ? 'Chaque jour' : 'Hebdomadaire')}
                              </p>
                            </div>

                            {/* Badges : épingle + série */}
                            <div className="text-right shrink-0 flex flex-col items-end gap-1">
                              {habit.pinned && (
                                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[var(--accent)] px-1.5 py-0.5 rounded border border-[var(--accent)] bg-[var(--surface-2)]">
                                  <Pin size={9} />
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[var(--text)] px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                <Flame size={12} className="text-[var(--accent)]" />
                                {formatDays(streakCount)}
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </section>

              {/* Colonne droite : Cette semaine (histogramme papier) */}
              <section className="paper-card p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[var(--text)]">Cette semaine</h2>
                    <p className="text-xs text-[var(--text-muted)]">Vue d'ensemble des 7 jours</p>
                  </div>
                  <Link
                    href="/calendar"
                    className="text-xs font-bold text-[var(--accent-text)] hover:underline flex items-center gap-1"
                    data-testid="link-view-calendar"
                  >
                    Calendrier <ArrowRight size={12} />
                  </Link>
                </div>

                <WeeklyBars days={data?.weekly ?? []} />
              </section>
            </div>

            {/* ── Derniers mouvements (tampon encreur) ───────────────────── */}
            <section className="paper-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[var(--text)]">Derniers passages</h2>
                  <p className="text-xs text-[var(--text-muted)]">Les traces concrètes de tes retours.</p>
                </div>
                <span className="font-mono text-xs text-[var(--text-muted)] uppercase font-semibold">
                  7 derniers jours
                </span>
              </div>

              {logs.isLoading ? (
                <div className="h-12 animate-pulse rounded border border-[var(--border)] bg-[var(--surface-2)]" />
              ) : logs.data?.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {logs.data
                    .filter((log) => log.completed)
                    .slice(-4)
                    .reverse()
                    .map((log) => {
                      const habit = habitList.find((item) => item.id === log.habitId);
                      return (
                        <div
                          key={log.id}
                          className="rounded border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] p-3 flex items-center gap-3 shadow-[var(--shadow-subtle)]"
                          data-testid={`activity-log-${log.id}`}
                        >
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded border border-[var(--border)] bg-[var(--accent)] text-[var(--on-accent)]">
                            <Check size={14} strokeWidth={2.5} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold truncate text-[var(--text)]">
                              {habit?.name ?? 'Habitude'}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] font-mono font-medium">
                              {formatShortDate(log.date)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[var(--text-muted)] italic border border-dashed border-[var(--border-soft)] rounded">
                  Le premier check-in de la semaine apparaîtra ici.
                </div>
              )}
            </section>
          </>
        ) : (
          /* ── Vue "Préparer Demain" ────────────────────────────────────── */
          <div className="space-y-8">
            {/* Banner compte à rebours jusqu'à 01h00 */}
            {cutoffInfo && (
              <div className="flex items-center gap-3 px-5 py-3 rounded-lg border-[1.5px] border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-subtle)]">
                <Clock size={15} className="shrink-0 text-[var(--accent-text)]" />
                <p className="text-xs text-[var(--text-muted)]">
                  La journée bascule dans{' '}
                  <span className="font-mono font-bold text-[var(--text)]">{cutoffInfo.formatted}</span>
                  {' '}— planifie sereinement tes rituels de demain.
                </p>
              </div>
            )}

            {/* Liste des habitudes prévues pour demain */}
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b-[1.5px] border-[var(--border)] pb-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[var(--text)]">Rituels de demain</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {tomorrowHabits.length === 0
                      ? 'Aucune habitude encore planifiée pour demain.'
                      : `${tomorrowHabits.length} habitude${tomorrowHabits.length > 1 ? 's' : ''} planifiée${tomorrowHabits.length > 1 ? 's' : ''} pour le ${formatDateFrench(tomorrowKey)}.`}
                  </p>
                </div>
                {newTomorrowHabits.length > 0 && (
                  <span className="paper-tag">
                    +{newTomorrowHabits.length} nouvelle{newTomorrowHabits.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {tomorrowHabits.length === 0 ? (
                <div className="py-14 text-center space-y-3">
                  <Sparkles size={32} className="mx-auto text-[var(--accent)] opacity-40" />
                  <p className="text-sm font-serif font-bold text-[var(--text-muted)]">Page vierge pour demain.</p>
                  <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                    Prépare tes intentions pour demain.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tomorrowHabits.map((habit, index) => {
                    const isNew = normalizeDateKey(habit.createdAt) > today;
                    return (
                      <motion.div
                        key={habit.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05, duration: 0.3 }}
                        className="paper-card p-4 flex items-center gap-4"
                        data-testid={`row-tomorrow-habit-${habit.id}`}
                      >
                        {/* Icône lune (non cochable) */}
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]">
                          <Moon size={14} />
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[var(--text)]">{habit.name}</p>
                          <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                            {habit.description || (habit.frequency === 'daily' ? 'Chaque jour' : 'Hebdomadaire')}
                          </p>
                        </div>

                        {isNew && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[var(--accent-text)] px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-2)] shrink-0">
                            NEW
                          </span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ── Modal HabitForm pour demain ───────────────────────────────── */}
        {isTomorrowFormOpen && (
          <HabitForm
            defaultScheduleForTomorrow={true}
            onClose={() => setIsTomorrowFormOpen(false)}
            onSubmit={handleSaveTomorrowHabit}
            pending={createHabit.isPending}
          />
        )}
      </div>
    </AppLayout>
  );
}

// ── Histogramme de la semaine ────────────────────────────────────────────────
function WeeklyBars({
  days,
}: {
  days: { date: string | Date; label: string; completed: number; total: number }[];
}) {
  const hasAnyHabits = days.some((day) => day.total > 0);
  const todayKey = dayKey(new Date());

  if (!hasAnyHabits) {
    return (
      <div className="py-10 text-center space-y-2 border border-dashed border-[var(--border-soft)] rounded p-4">
        <CalendarIcon size={20} className="mx-auto text-[var(--text-muted)]" />
        <p className="font-serif text-sm font-bold text-[var(--text)]">Aucune habitude active cette semaine</p>
        <p className="text-xs text-[var(--text-muted)]">
          Dès que tu ajoutes et coches une habitude, ton histogramme prendra forme ici.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-[200px] items-end justify-between gap-2 pt-6">
      {days.map((day) => {
        const ratio = day.total > 0 ? day.completed / day.total : 0;
        const dateStr = normalizeDateKey(day.date);
        const isToday = dateStr === todayKey;

        return (
          <div
            key={dateStr}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
            data-testid={`bar-day-${dateStr}`}
          >
            {/* Ratio au-dessus */}
            <span className="font-mono text-[10px] font-bold text-[var(--text-muted)]">
              {day.completed > 0 ? `${day.completed}/${day.total}` : '—'}
            </span>

            {/* Colonne de barre */}
            <div
              className={`w-full max-w-8 flex h-[120px] items-end rounded border-[1.5px] p-[1px] transition-all ${
                isToday
                  ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[2px_2px_0px_var(--border)]'
                  : 'border-[var(--border-soft)] bg-[var(--surface-2)]'
              }`}
            >
              <motion.div
                className="w-full rounded-xs bg-[var(--accent)]"
                initial={{ height: 0 }}
                animate={{ height: `${day.completed > 0 && day.total > 0 ? (day.completed / day.total) * 100 : 0}%` }}
                transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </div>

            {/* Libellé jour */}
            <span
              className={`font-mono text-[10px] font-bold uppercase ${
                isToday ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {day.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function EmptyHabits() {
  return (
    <div className="paper-card p-10 text-center space-y-4 border-dashed">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]">
        <Sparkles size={22} />
      </div>
      <div>
        <h3 className="font-serif text-lg font-bold text-[var(--text)]">Le carnet est encore vierge</h3>
        <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs mx-auto">
          Inscris une première habitude simple que tu souhaites honorer aujourd'hui.
        </p>
      </div>
      <Link
        href="/habits"
        className="paper-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
        data-testid="link-create-first-habit"
      >
        <Plus size={14} /> Créer ma première habitude
      </Link>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="paper-card max-w-md mx-auto my-20 p-8 text-center space-y-4">
      <h2 className="font-serif text-2xl font-bold text-[var(--text)]">Un moment de répit.</h2>
      <p className="text-xs text-[var(--text-muted)]">
        Impossible de charger tes habitudes pour le moment. Ton carnet est en sécurité.
      </p>
      <button
        onClick={onRetry}
        className="paper-btn-primary px-4 py-2 text-xs"
        data-testid="button-retry-dashboard"
      >
        Réessayer
      </button>
    </div>
  );
}