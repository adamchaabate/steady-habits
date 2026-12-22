// Helpers de formatage en français (aucune dépendance externe superflue)

export function formatDays(count: number): string {
  if (count === 0) return '0 jour';
  if (count === 1) return '1 jour';
  return `${count} jours`;
}

export function formatStreakShort(count: number): string {
  if (count <= 1) return `${count} j`;
  return `${count} j`;
}

export function formatDateFrench(dateStrOrObj: string | Date | undefined | null): string {
  if (!dateStrOrObj) return '';
  const d = typeof dateStrOrObj === 'string'
    ? new Date(`${dateStrOrObj.slice(0, 10)}T12:00:00`)
    : dateStrOrObj;

  return d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(dateStrOrObj: string | Date | undefined | null): string {
  if (!dateStrOrObj) return '';
  const d = typeof dateStrOrObj === 'string'
    ? new Date(`${dateStrOrObj.slice(0, 10)}T12:00:00`)
    : dateStrOrObj;

  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

export const JOURS_SEMAINE_COURTS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const MOIS_FRANCAIS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

// ── Cycle 24h avec coupure à 01h00 du matin ─────────────────────────────────
// Entre 00h00 et 00h59, la journée active reste celle de la veille.
// À 01h00, la journée bascule automatiquement sur le nouveau jour.
export function getEffectiveTodayKey(d = new Date()): string {
  const adjusted = new Date(d.getTime() - 1 * 60 * 60 * 1000);
  return adjusted.toISOString().slice(0, 10);
}

export function addDaysStr(dateStr: string, amount: number): string {
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}

export function getTomorrowKey(d = new Date()): string {
  const eff = getEffectiveTodayKey(d);
  return addDaysStr(eff, 1);
}

export function getTimeUntilCutoff(now = new Date()): { hours: number; minutes: number; formatted: string } {
  // Prochaine coupure à 01h00
  const nextCutoff = new Date(now);
  if (now.getHours() >= 1) {
    // Si on a déjà dépassé 01h00 aujourd'hui, la prochaine coupure est demain à 01h00
    nextCutoff.setDate(nextCutoff.getDate() + 1);
  }
  nextCutoff.setHours(1, 0, 0, 0);

  const diffMs = Math.max(0, nextCutoff.getTime() - now.getTime());
  const hours = Math.floor(diffMs / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  const formatted = `${hours}h ${minutes.toString().padStart(2, '0')}m`;

  return { hours, minutes, formatted };
}
