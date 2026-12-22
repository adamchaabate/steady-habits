import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  Flame,
  TrendingUp,
  Activity,
  Layers,
} from 'lucide-react';
import {
  useGetHabits,
  useGetLogs,
  useToggleLog,
  getGetLogsQueryKey,
  getGetHabitsQueryKey,
  getGetDashboardQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { AppLayout, LoadingScreen } from '@/components/layout';
import { formatDateFrench, formatShortDate, MOIS_FRANCAIS } from '@/lib/format';

const toDateString = (d: Date | string | null | undefined): string => {
  if (!d) return new Date().toISOString().slice(0, 10);
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
};

const addDays = (dateStr: string, amount: number): string => {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
};

interface DayCell {
  dateStr: string;
  dayOfWeek: number; // 0 = Mon, 6 = Sun
  dayOfMonth: number;
  monthIndex: number;
  year: number;
  isToday: boolean;
  isFuture: boolean;
}

interface MonthHeader {
  label: string;
  colIndex: number;
}

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const habitsQuery = useGetHabits();
  const toggle = useToggleLog();

  const [selectedHabitId, setSelectedHabitId] = useState<number | 'all'>('all');
  const [rangeMonths, setRangeMonths] = useState<12 | 6>(12);
  const [selectedDate, setSelectedDate] = useState<string>(() => toDateString(new Date()));
  const [hoveredDay, setHoveredDay] = useState<DayCell | null>(null);

  const todayStr = useMemo(() => toDateString(new Date()), []);

  // Construction de la matrice des semaines (Style GitHub Heatmap)
  const { weeks, monthHeaders, startDateStr, endDateStr } = useMemo(() => {
    const today = new Date();
    const totalWeeks = rangeMonths === 12 ? 52 : 26;

    // Jour de la semaine aujourd'hui (0 = Lundi, 6 = Dimanche)
    const todayDayOfWeek = (today.getDay() + 6) % 7;
    const totalDays = (totalWeeks - 1) * 7 + todayDayOfWeek + 1;

    const start = new Date(today);
    start.setDate(today.getDate() - (totalDays - 1));

    const startStr = toDateString(start);
    const endStr = toDateString(today);

    const generatedWeeks: (DayCell | null)[][] = [];
    const generatedMonthHeaders: MonthHeader[] = [];

    let currentCursor = startStr;
    let lastLabeledMonth = -1;

    for (let w = 0; w < totalWeeks; w++) {
      const week: (DayCell | null)[] = [];
      for (let d = 0; d < 7; d++) {
        const dObj = new Date(`${currentCursor}T12:00:00Z`);
        const cellDateStr = currentCursor;
        const month = dObj.getUTCMonth();
        const dayOfMonth = dObj.getUTCDate();
        const year = dObj.getUTCFullYear();
        const isToday = cellDateStr === todayStr;
        const isFuture = cellDateStr > todayStr;

        if (cellDateStr <= endStr) {
          week.push({
            dateStr: cellDateStr,
            dayOfWeek: d,
            dayOfMonth,
            monthIndex: month,
            year,
            isToday,
            isFuture,
          });

          // Placer le nom du mois au-dessus de la première colonne de chaque mois
          if (dayOfMonth <= 7 && month !== lastLabeledMonth) {
            generatedMonthHeaders.push({
              label: MOIS_FRANCAIS[month].slice(0, 4) + '.',
              colIndex: w,
            });
            lastLabeledMonth = month;
          }
        } else {
          week.push(null);
        }

        currentCursor = addDays(currentCursor, 1);
      }
      generatedWeeks.push(week);
    }

    return {
      weeks: generatedWeeks,
      monthHeaders: generatedMonthHeaders,
      startDateStr: startStr,
      endDateStr: endStr,
    };
  }, [rangeMonths, todayStr]);

  // Récupération de tous les logs de la période
  const logsParams = useMemo(
    () => ({
      startDate: startDateStr,
      endDate: endDateStr,
    }),
    [startDateStr, endDateStr]
  );

  const logsQuery = useGetLogs(logsParams);

  if (habitsQuery.isLoading) return <LoadingScreen />;
  if (habitsQuery.isError) {
    return (
      <AppLayout>
        <div className="paper-card max-w-md mx-auto my-20 p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl font-bold text-[var(--text)]">Impossible de charger le calendrier.</h2>
          <button
            onClick={() => habitsQuery.refetch()}
            className="paper-btn-primary px-4 py-2 text-xs"
            data-testid="button-retry-calendar"
          >
            Réessayer
          </button>
        </div>
      </AppLayout>
    );
  }

  const habits = habitsQuery.data ?? [];
  const logs = logsQuery.data ?? [];

  // Indexation des logs par date et habitude
  const logsByDate = new Map<string, Map<number, boolean>>();
  for (const log of logs) {
    const dKey = toDateString(log.date);
    if (!logsByDate.has(dKey)) {
      logsByDate.set(dKey, new Map());
    }
    logsByDate.get(dKey)!.set(log.habitId, log.completed);
  }

  // Calcul du max de check-ins sur la période pour calibrer le dégradé GitHub
  const maxCompletionsInPeriod = useMemo(() => {
    let max = 0;
    for (const [_, map] of logsByDate.entries()) {
      if (selectedHabitId !== 'all') {
        if (map.get(selectedHabitId)) max = Math.max(max, 1);
      } else {
        let count = 0;
        for (const done of map.values()) {
          if (done) count += 1;
        }
        if (count > max) max = count;
      }
    }
    return max;
  }, [logsByDate, selectedHabitId]);

  // Calcul strict et progressif du niveau (Level 0 à Level 4)
  const getCellStats = (dateStr: string) => {
    const dayLogs = logsByDate.get(dateStr);

    // Filtre pour une seule habitude
    if (selectedHabitId !== 'all') {
      const targetHabit = habits.find((h) => h.id === selectedHabitId);
      const wasCreated = targetHabit ? toDateString(targetHabit.createdAt) <= dateStr : true;
      if (!wasCreated) {
        return { completed: 0, total: 0, level: 0, rate: 0 };
      }
      const isDone = dayLogs?.get(selectedHabitId) ?? false;
      return {
        completed: isDone ? 1 : 0,
        total: 1,
        level: isDone ? 3 : 0,
        rate: isDone ? 100 : 0,
      };
    }

    // Vue globale : toutes les habitudes actives à cette date
    // - épinglées : actives depuis leur création (createdAt <= dateStr)
    // - non-épinglées : actives uniquement leur jour de création (createdAt === dateStr)
    const activeHabits = habits.filter((h) => {
      const created = toDateString(h.createdAt);
      return h.pinned ? created <= dateStr : created === dateStr;
    });
    let completed = 0;

    for (const h of activeHabits) {
      if (dayLogs?.get(h.id)) {
        completed += 1;
      }
    }

    const total = activeHabits.length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Dégradé GitHub précis :
    // 0 -> Niveau 0 (vide)
    // 1 check-in -> Niveau 1 (teinte douce)
    // 2 check-ins -> Niveau 2 (teinte moyenne)
    // 3 check-ins -> Niveau 3 (teinte orange vive)
    // 4+ check-ins -> Niveau 4 (teinte la plus intense)
    let level = 0;
    if (completed === 0) {
      level = 0;
    } else if (maxCompletionsInPeriod <= 4) {
      if (completed === 1) level = 1;
      else if (completed === 2) level = 2;
      else if (completed === 3) level = 3;
      else level = 4;
    } else {
      const ratio = completed / maxCompletionsInPeriod;
      if (ratio <= 0.25) level = 1;
      else if (ratio <= 0.5) level = 2;
      else if (ratio <= 0.75) level = 3;
      else level = 4;
    }

    return { completed, total, level, rate };
  };

  // Statistiques globales de la période
  let totalCompletions = 0;
  let activeDaysCount = 0;
  let currentStreak = 0;
  let maxStreak = 0;
  let runningStreak = 0;

  const allDaysFlat: string[] = [];
  for (const w of weeks) {
    for (const cell of w) {
      if (cell && !cell.isFuture) {
        allDaysFlat.push(cell.dateStr);
        const stats = getCellStats(cell.dateStr);
        if (stats.completed > 0) {
          totalCompletions += stats.completed;
          activeDaysCount += 1;
          runningStreak += 1;
          if (runningStreak > maxStreak) maxStreak = runningStreak;
        } else {
          runningStreak = 0;
        }
      }
    }
  }

  // Série actuelle continue jusqu'à aujourd'hui
  let checkCursor = todayStr;
  while (allDaysFlat.includes(checkCursor)) {
    const stats = getCellStats(checkCursor);
    if (stats.completed > 0) {
      currentStreak += 1;
      checkCursor = addDays(checkCursor, -1);
    } else if (checkCursor === todayStr) {
      checkCursor = addDays(checkCursor, -1);
      const yesterdayStats = getCellStats(checkCursor);
      if (yesterdayStats.completed > 0) {
        currentStreak += 1;
        checkCursor = addDays(checkCursor, -1);
      } else {
        break;
      }
    } else {
      break;
    }
  }

  const handleToggle = (habitId: number, dateStr: string, nextCompleted: boolean) => {
    if (dateStr > todayStr) return;
    toggle.mutate(
      { data: { habitId, date: dateStr, completed: nextCompleted } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getGetLogsQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
        },
      }
    );
  };

  const selectedStats = getCellStats(selectedDate);
  const selectedDayLogs = logsByDate.get(selectedDate);
  const selectedHabit = habits.find((h) => h.id === selectedHabitId);

  const selectedDateHabits = useMemo(() => {
    return habits.filter((h) => toDateString(h.createdAt) <= selectedDate);
  }, [habits, selectedDate]);

  return (
    <AppLayout>
      <div className="space-y-10">
        {/* ── En-tête éditorial ────────────────────────────────────────── */}
        <section className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold">
              Grille de présence & constance
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text)] mt-1">
              La trace de tes <span className="text-[var(--accent)] italic">retours.</span>
            </h1>
            <p className="mt-2 text-sm text-[var(--text-muted)] max-w-xl">
              Chaque carré d'encre est un engagement tenu. Les nuances de couleurs reflètent le volume de tes victoires quotidiennes.
            </p>
          </div>

          {/* Filtres & Période */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Sélecteur de période */}
            <div className="paper-card flex items-center p-1 bg-[var(--surface)] text-xs font-semibold">
              <button
                onClick={() => setRangeMonths(6)}
                className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
                  rangeMonths === 6
                    ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
                data-testid="button-range-6m"
              >
                6 mois
              </button>
              <button
                onClick={() => setRangeMonths(12)}
                className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
                  rangeMonths === 12
                    ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
                data-testid="button-range-12m"
              >
                1 an (52 sem.)
              </button>
            </div>

            {/* Sélecteur d'habitude */}
            <select
              value={selectedHabitId}
              onChange={(e) => setSelectedHabitId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="h-10 px-3 text-xs font-bold rounded border-[1.5px] border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-subtle)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              data-testid="select-habit-filter"
            >
              <option value="all">✦ Toutes les habitudes (Global)</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.icon || '●'} {h.name}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* ── 4 Cartes Métriques Clés ─────────────────────────────────── */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="paper-card p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Activity size={14} className="text-[var(--accent)]" />
              Check-ins totaux
            </span>
            <div className="my-2 flex items-baseline gap-2">
              <span className="stat-number text-4xl text-[var(--accent)]" data-testid="stat-total-checkins">
                {totalCompletions}
              </span>
              <span className="text-xs font-serif text-[var(--text-muted)]">réalisés</span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">Sur la période affichée</p>
          </div>

          <div className="paper-card p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <CalendarIcon size={14} className="text-[var(--accent)]" />
              Jours actifs
            </span>
            <div className="my-2 flex items-baseline gap-2">
              <span className="stat-number text-4xl text-[var(--text)]" data-testid="stat-active-days">
                {activeDaysCount}
              </span>
              <span className="text-xs font-serif text-[var(--text-muted)]">jours</span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">Avec au moins 1 pratique</p>
          </div>

          <div className="paper-card p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Flame size={14} className="text-[var(--accent)]" />
              Série en cours
            </span>
            <div className="my-2 flex items-baseline gap-2">
              <span className="stat-number text-4xl text-[var(--text)]" data-testid="stat-current-streak">
                {currentStreak}
              </span>
              <span className="text-xs font-serif text-[var(--text-muted)]">
                {currentStreak === 1 ? 'jour' : 'jours'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">Rythme actuel ininterrompu</p>
          </div>

          <div className="paper-card p-5 flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <TrendingUp size={14} className="text-[var(--accent)]" />
              Record de série
            </span>
            <div className="my-2 flex items-baseline gap-2">
              <span className="stat-number text-4xl text-[var(--text)]" data-testid="stat-max-streak">
                {maxStreak}
              </span>
              <span className="text-xs font-serif text-[var(--text-muted)]">
                {maxStreak === 1 ? 'jour' : 'jours'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">Plus longue suite consécutive</p>
          </div>
        </section>

        {/* ── La Matrice GitHub Heatmap (Contribution Graph) ──────────── */}
        <section className="paper-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-soft)] pb-4">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]">
                <Layers size={16} />
              </span>
              <div>
                <h2 className="font-serif text-xl font-bold text-[var(--text)]">
                  {selectedHabitId === 'all'
                    ? 'Activité globale de toutes tes pratiques'
                    : `Historique : ${selectedHabit?.name}`}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Clique sur n'importe quel jour pour voir le détail ou pointer tes rituels.
                </p>
              </div>
            </div>

            {/* Légende GitHub avec les 5 niveaux bien distincts */}
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] font-bold">
              <span>Moins</span>
              <span
                className="h-3.5 w-3.5 rounded-[3px] border border-[var(--border-soft)]"
                style={{ backgroundColor: 'var(--heat-0)' }}
                title="0 habitude"
              />
              <span
                className="h-3.5 w-3.5 rounded-[3px] border border-[var(--border-soft)]"
                style={{ backgroundColor: 'var(--heat-1)' }}
                title="1 habitude"
              />
              <span
                className="h-3.5 w-3.5 rounded-[3px] border border-[var(--border-soft)]"
                style={{ backgroundColor: 'var(--heat-2)' }}
                title="2 habitudes"
              />
              <span
                className="h-3.5 w-3.5 rounded-[3px] border border-[var(--border-soft)]"
                style={{ backgroundColor: 'var(--heat-3)' }}
                title="3 habitudes"
              />
              <span
                className="h-3.5 w-3.5 rounded-[3px] border border-[var(--border-soft)]"
                style={{ backgroundColor: 'var(--heat-4)' }}
                title="4+ habitudes"
              />
              <span>Plus</span>
            </div>
          </div>

          {/* Grille défilable horizontalement */}
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[760px] select-none">
              {/* En-tête des mois synchronisé avec les colonnes */}
              <div className="flex gap-[3.5px] pl-[26px] mb-2 text-[10px] font-mono font-bold text-[var(--text-muted)] h-4">
                {weeks.map((week, wIdx) => {
                  const header = monthHeaders.find((m) => m.colIndex === wIdx);
                  return (
                    <div key={wIdx} className="w-3.5 sm:w-[15px] relative shrink-0">
                      {header && (
                        <span className="absolute left-0 top-0 whitespace-nowrap capitalize">
                          {header.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Matrice 7 lignes (Jours de la semaine) x N Colonnes (Semaines) */}
              <div className="flex gap-1.5 items-center">
                {/* Libellés des jours de la semaine à gauche */}
                <div className="flex flex-col justify-between h-[125px] pr-2 text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase shrink-0">
                  <span>Lun</span>
                  <span>Mer</span>
                  <span>Ven</span>
                  <span>Dim</span>
                </div>

                {/* Colonnes de semaines */}
                <div className="flex gap-[3.5px] flex-1">
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-[3.5px] shrink-0">
                      {week.map((day, dIdx) => {
                        if (!day) {
                          return (
                            <div
                              key={`empty-${wIdx}-${dIdx}`}
                              className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] rounded-[3px] opacity-0"
                            />
                          );
                        }

                        const stats = getCellStats(day.dateStr);
                        const isSelected = selectedDate === day.dateStr;
                        const heatVar = `var(--heat-${stats.level})`;

                        return (
                          <button
                            key={day.dateStr}
                            onClick={() => setSelectedDate(day.dateStr)}
                            onMouseEnter={() => setHoveredDay(day)}
                            onMouseLeave={() => setHoveredDay(null)}
                            disabled={day.isFuture}
                            aria-label={`${formatShortDate(day.dateStr)} : ${stats.completed} accomplis`}
                            className={`w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] rounded-[3px] transition-all relative cursor-pointer ${
                              day.isFuture
                                ? 'opacity-20 cursor-not-allowed bg-[var(--surface-2)] border border-transparent'
                                : 'hover:scale-130 hover:z-20 border border-[var(--border-soft)]/60'
                            } ${
                              isSelected
                                ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--surface)] z-10 scale-120'
                                : ''
                            } ${
                              day.isToday && !isSelected
                                ? 'ring-1.5 ring-[var(--accent)]'
                                : ''
                            }`}
                            style={{
                              backgroundColor: day.isFuture ? 'transparent' : heatVar,
                            }}
                            data-testid={`heat-cell-${day.dateStr}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Infobulle de survol ou statut */}
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-soft)]">
            <span>
              {hoveredDay ? (
                <>
                  <strong className="text-[var(--text)]">{formatDateFrench(hoveredDay.dateStr)}</strong> :{' '}
                  <span className="text-[var(--accent-text)] font-bold">
                    {getCellStats(hoveredDay.dateStr).completed} accompli(s)
                  </span>
                </>
              ) : (
                'Survole ou clique sur une case pour inspecter les détails du jour.'
              )}
            </span>
            <span className="hidden sm:inline">
              Sélection : <strong className="text-[var(--text)]">{formatDateFrench(selectedDate)}</strong>
            </span>
          </div>
        </section>

        {/* ── Fiche de Pointage du Jour Sélectionné ─────────────────────── */}
        <section className="paper-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-soft)] pb-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold">
                {selectedDate === todayStr ? "Aujourd'hui" : 'Détail du jour'}
              </span>
              <h2 className="font-serif text-2xl font-bold text-[var(--text)] capitalize mt-0.5">
                {formatDateFrench(selectedDate)}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="paper-tag">
                {selectedStats.completed} sur {selectedStats.total} fait{selectedStats.completed > 1 ? 's' : ''} ({selectedStats.rate}%)
              </span>
            </div>
          </div>

          {selectedDateHabits.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-soft)] rounded italic">
              Aucune habitude active inscrite au carnet pour cette date.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedDateHabits.map((h) => {
                const isDone = selectedDayLogs?.get(h.id) ?? false;
                const isFuture = selectedDate > todayStr;

                return (
                  <div
                    key={h.id}
                    className={`rounded-lg border-[1.5px] p-4 flex items-center justify-between gap-3 transition-all ${
                      isDone
                        ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[var(--shadow-subtle)]'
                        : 'border-[var(--border-soft)] bg-[var(--surface)]'
                    }`}
                    data-testid={`day-habit-row-${h.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded border border-[var(--border)] text-xs font-bold uppercase"
                        style={{
                          backgroundColor: h.color ? `${h.color}22` : 'var(--surface-2)',
                          color: h.color || 'inherit',
                        }}
                      >
                        {h.icon || '●'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-bold truncate ${isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text)]'}`}>
                          {h.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {h.frequency === 'daily' ? 'Chaque jour' : 'Hebdomadaire'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggle(h.id, selectedDate, !isDone)}
                      disabled={isFuture || toggle.isPending}
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded border-[1.5px] transition-all cursor-pointer ${
                        isDone
                          ? 'border-[var(--border)] bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)]'
                          : 'border-[var(--border-soft)] bg-[var(--surface)] hover:border-[var(--border)] hover:bg-[var(--surface-2)] text-transparent'
                      } ${isFuture ? 'opacity-30 cursor-not-allowed' : ''}`}
                      aria-label={`${isDone ? 'Décocher' : 'Cocher'} ${h.name} pour le ${selectedDate}`}
                      data-testid={`button-toggle-${h.id}-${selectedDate}`}
                    >
                      {isDone && <Check size={16} strokeWidth={3} />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}