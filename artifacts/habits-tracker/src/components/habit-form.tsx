import { useEffect, useState, type FormEvent } from 'react';
import { X, Feather } from 'lucide-react';
import type { Habit, HabitInput, HabitUpdate } from '@workspace/api-client-react';

const colorOptions = [
  '#E4572E', // Terracotta / Orange brûlé (Principal)
  '#2C6E49', // Vert forêt
  '#4C5B5C', // Ardoise encre
  '#D68C45', // Ocre chaud
  '#8B5D33', // Terre de Sienne
  '#7C3F58', // Pourpre vintage
  '#2F4858', // Bleu marine profond
];

const iconOptions = ['sun', 'book', 'drop', 'body', 'moon', 'spark'];

import { getTomorrowKey } from '@/lib/format';

type FormValue = {
  name: string;
  description: string;
  frequency: 'daily' | 'weekly';
  color: string;
  icon: string;
  scheduleForTomorrow: boolean;
};

export function HabitForm({
  habit,
  onClose,
  onSubmit,
  pending,
  defaultScheduleForTomorrow = false,
}: {
  habit?: Habit;
  onClose: () => void;
  onSubmit: (data: (HabitInput | HabitUpdate) & { startDate?: string; scheduleForTomorrow?: boolean }) => void;
  pending?: boolean;
  defaultScheduleForTomorrow?: boolean;
}) {
  const [form, setForm] = useState<FormValue>({
    name: '',
    description: '',
    frequency: 'daily',
    color: colorOptions[0],
    icon: iconOptions[0],
    scheduleForTomorrow: defaultScheduleForTomorrow,
  });

  useEffect(() => {
    if (habit) {
      setForm({
        name: habit.name,
        description: habit.description ?? '',
        frequency: habit.frequency as 'daily' | 'weekly',
        color: habit.color || colorOptions[0],
        icon: habit.icon || iconOptions[0],
      });
    }
  }, [habit]);

  const update = (key: keyof FormValue, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    const tomorrowStr = getTomorrowKey();
    onSubmit({
      ...form,
      name: form.name.trim(),
      ...(form.scheduleForTomorrow && !habit ? { startDate: tomorrowStr, scheduleForTomorrow: true } : {}),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      data-testid="dialog-habit-form"
    >
      <div className="paper-card w-full max-w-lg p-6 sm:p-8 relative bg-[var(--surface)] text-[var(--text)]">
        {/* En-tête */}
        <div className="flex items-start justify-between mb-6 pb-4 border-b border-[var(--border-soft)]">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--accent-text)] font-bold">
              {habit ? 'Édition du carnet' : 'Nouvelle page'}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text)] mt-1">
              {habit ? 'Affiner ton rituel' : 'Inscrire une habitude'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 italic">
              Choisis une pratique que tu auras plaisir à retrouver chaque jour.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            aria-label="Fermer"
            data-testid="button-close-habit-form"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-5">
          {/* Nom */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
              Nom de l'habitude
            </label>
            <input
              autoFocus
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="ex. Lire dix pages, Marcher le matin, Écrire..."
              className="w-full h-11 px-3 text-sm rounded border-[1.5px] border-[var(--border)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--accent)] focus:outline-none"
              data-testid="input-habit-name"
            />
          </div>

          {/* Intention / Rappel */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
              Intention ou rappel <span className="font-normal opacity-70 italic">(facultatif)</span>
            </label>
            <textarea
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Qu'est-ce qui rend ce rituel précieux à tes yeux ?"
              rows={2}
              className="w-full p-3 text-sm rounded border-[1.5px] border-[var(--border)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--accent)] focus:outline-none resize-none"
              data-testid="input-habit-description"
            />
          </div>

          {/* Cadence */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
              Cadence
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['daily', 'weekly'] as const).map((freq) => {
                const active = form.frequency === freq;
                return (
                  <button
                    type="button"
                    key={freq}
                    onClick={() => update('frequency', freq)}
                    className={`p-3 text-left rounded border-[1.5px] transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[var(--shadow-subtle)] font-bold text-[var(--text)]'
                        : 'border-[var(--border-soft)] hover:border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                    data-testid={`button-frequency-${freq}`}
                  >
                    <div className="text-xs font-bold uppercase font-serif">
                      {freq === 'daily' ? 'Chaque jour' : 'Hebdomadaire'}
                    </div>
                    <div className="text-[11px] opacity-75 mt-0.5">
                      {freq === 'daily' ? 'Un point régulier chaque jour' : 'Un objectif plus souple'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nuance d'encre & Marque */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Couleur */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
                Teinte d'encre
              </label>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => update('color', c)}
                    className={`h-7 w-7 rounded border-[1.5px] transition-transform cursor-pointer ${
                      form.color === c
                        ? 'border-[var(--border)] scale-110 shadow-[2px_2px_0px_var(--border)]'
                        : 'border-[var(--border-soft)] hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Choisir la couleur ${c}`}
                    data-testid={`button-color-${c.slice(1)}`}
                  />
                ))}
              </div>
            </div>

            {/* Icône */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
                Symbole du carnet
              </label>
              <div className="flex flex-wrap gap-1.5">
                {iconOptions.map((ic) => (
                  <button
                    type="button"
                    key={ic}
                    onClick={() => update('icon', ic)}
                    className={`h-7 px-2 text-[10px] uppercase font-bold rounded border-[1.5px] transition-all cursor-pointer ${
                      form.icon === ic
                        ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[1.5px_1.5px_0px_var(--border)] text-[var(--text)]'
                        : 'border-[var(--border-soft)] hover:border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
                    }`}
                    data-testid={`button-icon-${ic}`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Moment d'activation (pour nouvelle habitude uniquement) */}
          {!habit && (
            <div className="pt-2">
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-[var(--text)]">
                Moment d'activation
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm((c) => ({ ...c, scheduleForTomorrow: false }))}
                  className={`p-2.5 text-left rounded border-[1.5px] transition-all cursor-pointer ${
                    !form.scheduleForTomorrow
                      ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[var(--shadow-subtle)] font-bold text-[var(--text)]'
                      : 'border-[var(--border-soft)] hover:border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}
                  data-testid="button-schedule-today"
                >
                  <div className="text-xs font-bold font-serif flex items-center gap-1.5">
                    ☀️ Aujourd'hui
                  </div>
                  <div className="text-[10px] opacity-75 mt-0.5">
                    Actif tout de suite
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setForm((c) => ({ ...c, scheduleForTomorrow: true }))}
                  className={`p-2.5 text-left rounded border-[1.5px] transition-all cursor-pointer ${
                    form.scheduleForTomorrow
                      ? 'border-[var(--border)] bg-[var(--surface-2)] shadow-[var(--shadow-subtle)] font-bold text-[var(--text)]'
                      : 'border-[var(--border-soft)] hover:border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}
                  data-testid="button-schedule-tomorrow"
                >
                  <div className="text-xs font-bold font-serif flex items-center gap-1.5 text-[var(--accent)]">
                    🌙 Pour demain
                  </div>
                  <div className="text-[10px] opacity-75 mt-0.5">
                    Active dès demain
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Boutons d'action */}
          <div className="pt-4 border-t border-[var(--border-soft)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="paper-btn-secondary px-4 py-2 text-xs"
              data-testid="button-cancel-habit"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={pending || !form.name.trim()}
              className="paper-btn-primary px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
              data-testid="button-save-habit"
            >
              <Feather size={14} />
              {pending ? 'Écriture…' : habit ? 'Enregistrer' : 'Inscrire au carnet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}