import { useMemo, useState } from 'react';
import { Edit3, Flame, Pin, PinOff, Plus, Trash2, TrendingUp, BookOpen, Sun, Moon, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useCreateHabit,
  useDeleteHabit,
  useGetHabits,
  useUpdateHabit,
  getGetHabitsQueryKey,
  getGetDashboardQueryKey,
  getGetLogsQueryKey,
} from '@workspace/api-client-react';
import type { Habit, HabitInput, HabitUpdate } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { AppLayout, LoadingScreen } from '@/components/layout';
import { HabitForm } from '@/components/habit-form';
import { addDaysStr, getEffectiveTodayKey } from '@/lib/format';

const normalizeDateKey = (value: string | Date | undefined | null): string => {
  if (!value) return new Date().toISOString().slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
};

export default function HabitsPage() {
  const queryClient = useQueryClient();
  const habits = useGetHabits();
  const [activeTab, setActiveTab] = useState<'active' | 'tomorrow'>('active');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | undefined>();

  const create = useCreateHabit();
  const update = useUpdateHabit();
  const remove = useDeleteHabit();

  // Recalcule à chaque fois que les données serveur arrivent (refetch au focus).
  // Évite que la valeur reste "bloquée" si la page est ouverte toute la nuit.
  const todayKey = useMemo(() => getEffectiveTodayKey(), [habits.data]);

  const { activeHabits, tomorrowHabits } = useMemo(() => {
    const list = habits.data ?? [];
    const active: Habit[] = [];
    const tomorrow: Habit[] = [];
    for (const h of list) {
      const createdKey = normalizeDateKey(h.createdAt);
      if (h.pinned) {
        // Épinglée : permanente depuis sa création
        if (createdKey <= todayKey) active.push(h);
        else if (createdKey === addDaysStr(todayKey, 1)) tomorrow.push(h);
      } else {
        // Non-épinglée : éphémère, uniquement son jour de création
        if (createdKey === todayKey) active.push(h);
        else if (createdKey === addDaysStr(todayKey, 1)) tomorrow.push(h);
      }
    }
    return { activeHabits: active, tomorrowHabits: tomorrow };
  }, [habits.data, todayKey]);

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const openEdit = (habit: Habit) => {
    setEditing(habit);
    setFormOpen(true);
  };

  const save = (data: HabitInput | HabitUpdate) => {
    if (editing) {
      update.mutate(
        { id: editing.id, data: data as HabitUpdate },
        {
          onSuccess: () => {
            setFormOpen(false);
            void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
            void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
            void queryClient.invalidateQueries({ queryKey: getGetLogsQueryKey() });
          },
        }
      );
    } else {
      create.mutate(
        { data: data as HabitInput },
        {
          onSuccess: () => {
            setFormOpen(false);
            void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
            void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
            void queryClient.invalidateQueries({ queryKey: getGetLogsQueryKey() });
          },
        }
      );
    }
  };

  const deleteHabit = (habit: Habit) => {
    if (!window.confirm(`Retirer l'habitude « ${habit.name} » de tes rituels actifs ? Son historique passé restera préservé.`)) return;
    remove.mutate(
      { id: habit.id },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetLogsQueryKey() });
        },
      }
    );
  };

  const togglePin = (habit: Habit) => {
    update.mutate(
      { id: habit.id, data: { pinned: !habit.pinned } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        },
      }
    );
  };

  if (habits.isLoading) return <LoadingScreen />;
  if (habits.isError) {
    return (
      <AppLayout>
        <div className="paper-card max-w-md mx-auto my-20 p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl font-bold text-[var(--text)]">Impossible de charger le carnet.</h2>
          <button
            onClick={() => habits.refetch()}
            className="paper-btn-primary px-4 py-2 text-xs"
            data-testid="button-retry-habits"
          >
            Réessayer
          </button>
        </div>
      </AppLayout>
    );
  }

  const currentList = activeTab === 'active' ? activeHabits : tomorrowHabits;

  return (
    <AppLayout>
      <div className="space-y-10">
        {/* En-tête */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold">
              Répertoire personnel
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text)] mt-1">
              Toutes tes <span className="text-[var(--accent)] italic">pratiques.</span>
            </h1>
            <p className="mt-2 text-sm text-[var(--text-muted)] max-w-lg">
              Garde une liste honnête. La meilleure habitude est celle qui s'accorde naturellement avec ta vraie vie.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-lg border-[1.5px] border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-subtle)]">
              <button
                onClick={() => setActiveTab('active')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'active'
                    ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
                data-testid="tab-habits-active"
              >
                <Sun size={13} /> Actives ({activeHabits.length})
              </button>
              <button
                onClick={() => setActiveTab('tomorrow')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'tomorrow'
                    ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[1px_1px_0px_var(--border)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
                data-testid="tab-habits-tomorrow"
              >
                <Moon size={13} /> Pour demain
                {tomorrowHabits.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-mono font-bold">
                    {tomorrowHabits.length}
                  </span>
                )}
              </button>
            </div>

            <button
              onClick={openCreate}
              className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              data-testid="button-add-habit"
            >
              <Plus size={16} strokeWidth={2.5} />
              {activeTab === 'active' ? 'Ajouter une habitude' : 'Ajouter pour demain'}
            </button>
          </div>
        </section>

        {/* Liste sous forme de fiches de carnet */}
        {currentList.length === 0 ? (
          <div className="paper-card p-12 text-center space-y-4 border-dashed">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]">
              {activeTab === 'active' ? <BookOpen size={24} /> : <Sparkles size={24} />}
            </div>
            <h3 className="font-serif text-xl font-bold text-[var(--text)]">
              {activeTab === 'active' ? 'Aucune habitude active' : 'Aucune habitude en attente pour demain'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              {activeTab === 'active'
                ? "Chaque grand parcours commence par une seule ligne écrite dans ton carnet."
                : "Les habitudes créées pour demain apparaîtront ici jusqu'à la bascule à 01h00."}
            </p>
            <button
              onClick={openCreate}
              className="paper-btn-primary px-5 py-2.5 text-xs font-bold"
              data-testid="button-add-first-habit"
            >
              {activeTab === 'active' ? 'Inscrire ma première habitude' : 'Ajouter une habitude pour demain'}
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {currentList.map((habit, index) => (
                <motion.div
                  key={habit.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.04, duration: 0.25 }}
                >
                  <HabitSheet
                    habit={habit}
                    isTomorrow={activeTab === 'tomorrow'}
                    onEdit={() => openEdit(habit)}
                    onDelete={() => deleteHabit(habit)}
                    onTogglePin={() => togglePin(habit)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {formOpen && (
        <HabitForm
          habit={editing}
          defaultScheduleForTomorrow={!editing && activeTab === 'tomorrow'}
          onClose={() => setFormOpen(false)}
          onSubmit={save}
          pending={create.isPending || update.isPending}
        />
      )}
    </AppLayout>
  );
}

// ── Fiche d'habitude carnet ──────────────────────────────────────────────────
function HabitSheet({
  habit,
  isTomorrow = false,
  onEdit,
  onDelete,
  onTogglePin,
}: {
  habit: Habit;
  isTomorrow?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}) {
  const streakCount = habit.currentStreak ?? 0;
  const reliability = habit.completionRate ?? 0;

  return (
    <article
      className="paper-card-interactive p-6 flex flex-col justify-between h-full relative"
      data-testid={`card-habit-${habit.id}`}
    >
      <div>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {isTomorrow && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[var(--accent-text)] px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-2)]">
              <Moon size={10} /> Active à 01h
            </span>
          )}
          {habit.pinned && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[var(--accent)] px-2 py-0.5 rounded border border-[var(--accent)] bg-[var(--surface-2)]">
              <Pin size={9} /> Permanente
            </span>
          )}
        </div>
        {/* En-tête fiche */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-9 w-9 place-items-center rounded border-[1.5px] border-[var(--border)] text-xs font-bold uppercase shadow-[1.5px_1.5px_0px_var(--border)]"
              style={{
                backgroundColor: habit.color ? `${habit.color}22` : 'var(--surface-2)',
                color: habit.color || 'inherit',
              }}
            >
              {habit.icon || '★'}
            </span>
            <div>
              <h2 className="font-serif text-lg font-bold leading-tight text-[var(--text)]">
                {habit.name}
              </h2>
              <span className="text-[11px] text-[var(--text-muted)] uppercase font-mono font-semibold">
                {habit.frequency === 'daily' ? 'Chaque jour' : 'Hebdomadaire'}
              </span>
            </div>
          </div>

          {/* Actions : épingler / modifier / supprimer */}
          <div className="flex items-center gap-1">
            <button
              onClick={onTogglePin}
              className={`p-1.5 rounded border transition-colors cursor-pointer ${
                habit.pinned
                  ? 'border-[var(--accent)] bg-[var(--surface-2)] text-[var(--accent)]'
                  : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
              aria-label={habit.pinned ? `Désépingler ${habit.name}` : `Épingler ${habit.name}`}
              data-testid={`button-pin-habit-${habit.id}`}
              title={habit.pinned ? 'Retirer l\'épingle (éphémère dès demain)' : 'Épingler (rester en permanence)'}
            >
              {habit.pinned ? <Pin size={14} /> : <PinOff size={14} />}
            </button>
            <button
              onClick={onEdit}
              className="p-1.5 rounded border border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text)] transition-colors cursor-pointer"
              aria-label={`Modifier ${habit.name}`}
              data-testid={`button-edit-habit-${habit.id}`}
            >
              <Edit3 size={14} />
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 rounded border border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-red-500 transition-colors cursor-pointer"
              aria-label={`Supprimer ${habit.name}`}
              data-testid={`button-delete-habit-${habit.id}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Note / Description */}
        <p className="text-xs text-[var(--text-muted)] italic min-h-[32px] line-clamp-2 my-3">
          {habit.description || '« Un espace doux pour se présenter à soi-même. »'}
        </p>
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--border-soft)] space-y-3">
        {/* Ligne des deux grands chiffres */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="stat-number text-2xl text-[var(--text)]">
                {streakCount}
              </span>
              <span className="text-xs font-serif text-[var(--text-muted)]">
                {streakCount === 1 ? 'jour' : 'jours'}
              </span>
            </div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
              <Flame size={10} className="text-[var(--accent)]" />
              Série
            </p>
          </div>

          <div>
            <div className="flex items-baseline gap-1">
              <span className="stat-number text-2xl text-[var(--text)]">
                {reliability}
              </span>
              <span className="text-xs font-serif text-[var(--text-muted)]">
                %
              </span>
            </div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
              <TrendingUp size={10} className="text-[var(--accent)]" />
              Constance
            </p>
          </div>
        </div>

        {/* Jauge tactile fine */}
        <div className="h-1.5 w-full rounded border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)]"
            style={{ width: `${Math.min(reliability, 100)}%` }}
          />
        </div>
      </div>
    </article>
  );
}