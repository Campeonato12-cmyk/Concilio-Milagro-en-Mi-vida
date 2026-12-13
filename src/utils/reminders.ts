import type {
  ActivityCategory,
  ChurchActivity,
  Followup,
  Visitor,
  WorshipDayType,
  WorshipService,
} from '../types/church';
import { ACTIVITY_CATEGORIES } from '../types/church';

export function getTodayLocalStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayLocalStr().slice(0, 7);
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function daysBetween(fromDateStr: string, toDateStr: string): number {
  const [y1, m1, d1] = fromDateStr.split('-').map(Number);
  const [y2, m2, d2] = toDateStr.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function getDayOfWeekFromStr(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getDay(); // 0=Dom, 5=Vie
}

export function inferWorshipDayType(dateStr: string): WorshipDayType {
  const dow = getDayOfWeekFromStr(dateStr);
  return dow === 5 ? 'Viernes' : 'Domingo';
}

export function getMostRecentWorshipDate(): { date: string; dayType: WorshipDayType } {
  const today = new Date();
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const dow = candidate.getDay();
    if (dow === 0 || dow === 5) {
      const dateStr = `${candidate.getFullYear()}-${String(candidate.getMonth() + 1).padStart(2, '0')}-${String(candidate.getDate()).padStart(2, '0')}`;
      return { date: dateStr, dayType: dow === 5 ? 'Viernes' : 'Domingo' };
    }
  }
  return { date: getTodayLocalStr(), dayType: 'Domingo' };
}

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const idx = Number(monthStr) - 1;
  const name = MONTH_NAMES_ES[idx] || monthStr;
  return `${name} ${yearStr}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr || dateStr.length !== 10) return dateStr;
  const [y, m, d] = dateStr.split('-');
  const monthAbbr = (MONTH_NAMES_ES[Number(m) - 1] || m).slice(0, 3);
  return `${d} ${monthAbbr} ${y}`;
}

export function formatCurrency(amount: number, symbol = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export type ReminderPriority = 'urgent' | 'due' | 'upcoming';

export interface AutoReminder {
  visitor: Visitor;
  reason: string;
  detail: string;
  priority: ReminderPriority;
  daysSinceLastVisit: number;
  suggestedMessage: string;
}

export function computeAutoReminders(
  visitors: Visitor[],
  followups: Followup[],
  todayStr: string = getTodayLocalStr(),
): AutoReminder[] {
  const followupsByVisitor = new Map<string, Followup[]>();
  for (const f of followups) {
    const arr = followupsByVisitor.get(f.visitorId) || [];
    arr.push(f);
    followupsByVisitor.set(f.visitorId, arr);
  }

  const reminders: AutoReminder[] = [];

  for (const v of visitors) {
    if (v.status === 'Consolidado' || v.status === 'Inactivo') continue;

    // If dismissed today or within last 2 days, skip auto-trigger unless a custom reminder date is due today
    const recentlyDismissed =
      v.reminderDismissedAt && daysBetween(v.reminderDismissedAt, todayStr) < 2;

    const vFollowups = (followupsByVisitor.get(v.id) || []).sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    const lastContactDate = vFollowups[0]?.date || v.firstVisitDate;
    const daysSinceFirst = daysBetween(v.firstVisitDate, todayStr);
    const daysSinceLastVisit = daysBetween(v.lastVisitDate, todayStr);
    const daysSinceContact = daysBetween(lastContactDate, todayStr);

    const firstName = v.fullName.split(' ')[0];
    const nextServiceHint =
      getDayOfWeekFromStr(todayStr) >= 1 && getDayOfWeekFromStr(todayStr) <= 5
        ? 'este viernes'
        : 'este domingo';

    const suggestedMessage = `¡Hola ${firstName}! Qué alegría haberte tenido con nosotros en Concilio Milagro en Mi vida. Queríamos saludarte, orar por ti e invitarte de nuevo a nuestro culto ${nextServiceHint}. ¡Dios te bendiga!`;

    // 1. Scheduled manual reminder date reached
    if (v.nextReminderDate && v.nextReminderDate <= todayStr) {
      const overdueDays = daysBetween(v.nextReminderDate, todayStr);
      reminders.push({
        visitor: v,
        reason: overdueDays > 0 ? `Recordatorio vencido (${overdueDays}d)` : 'Recordatorio programado hoy',
        detail: `Fecha programada: ${formatDateShort(v.nextReminderDate)}`,
        priority: overdueDays > 1 ? 'urgent' : 'due',
        daysSinceLastVisit,
        suggestedMessage,
      });
      continue;
    }

    if (recentlyDismissed) continue;

    // 2. First-contact 48h rule for brand-new visitors with 0 followups
    if (vFollowups.length === 0 && daysSinceFirst >= 1 && daysSinceFirst <= 6) {
      reminders.push({
        visitor: v,
        reason: 'Primer contacto (48h)',
        detail: `Llegó el ${formatDateShort(v.firstVisitDate)} (${v.firstServiceType}) y aún no tiene contacto registrado.`,
        priority: daysSinceFirst >= 2 ? 'urgent' : 'due',
        daysSinceLastVisit,
        suggestedMessage,
      });
      continue;
    }

    // 3. Prolonged absence alert (14+ days without visit or contact)
    if (daysSinceLastVisit >= 14 && daysSinceContact >= 7) {
      reminders.push({
        visitor: v,
        reason: `Ausencia de ${daysSinceLastVisit} días`,
        detail: `Última visita: ${formatDateShort(v.lastVisitDate)}. Requiere contacto pastoral.`,
        priority: 'urgent',
        daysSinceLastVisit,
        suggestedMessage,
      });
      continue;
    }

    // 4. Weekly follow-up invitation (6-13 days since last visit and no contact in last 5 days)
    if (daysSinceLastVisit >= 6 && daysSinceContact >= 5) {
      reminders.push({
        visitor: v,
        reason: 'Invitación a segunda/próxima visita',
        detail: `${daysSinceLastVisit} días desde su última visita (${formatDateShort(v.lastVisitDate)}).`,
        priority: 'due',
        daysSinceLastVisit,
        suggestedMessage,
      });
    }
  }

  const priorityRank: Record<ReminderPriority, number> = {
    urgent: 0,
    due: 1,
    upcoming: 2,
  };

  return reminders.sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.daysSinceLastVisit - a.daysSinceLastVisit;
  });
}

export interface MonthlyStats {
  monthKey: string;
  // Visitors & followups
  newVisitorsCount: number;
  returningVisitorsCount: number;
  retentionRatePct: number;
  followupsCount: number;
  subsequentVisitsCount: number;
  visitorsByStatus: Record<string, number>;
  visitorsByAgeGroup: Record<string, number>;
  // Worship services
  servicesCount: number;
  fridayServicesCount: number;
  sundayServicesCount: number;
  totalAttendance: number;
  avgAttendance: number;
  avgFridayAttendance: number;
  avgSundayAttendance: number;
  totalLeadersSum: number;
  avgLeadersPerService: number;
  avgFridayLeaders: number;
  avgSundayLeaders: number;
  // Finances
  totalOfferings: number;
  totalTithes: number;
  fridayFinances: number;
  sundayFinances: number;
  activitiesSpecialOfferings: number;
  grandTotalFinances: number;
  // Activities
  activitiesPlannedCount: number;
  activitiesCompletedCount: number;
  activitiesCompliancePct: number;
  activitiesActualAttendance: number;
  activitiesByCategory: Record<
    ActivityCategory,
    { total: number; completed: number; attendance: number; leaders: number; offering: number }
  >;
}

export function computeMonthlyStats(
  monthKey: string,
  visitors: Visitor[],
  followups: Followup[],
  services: WorshipService[],
  activities: ChurchActivity[],
): MonthlyStats {
  const monthVisitors = visitors.filter((v) => v.firstVisitDate.startsWith(monthKey));
  const returningVisitorsCount = monthVisitors.filter((v) => v.visitsCount > 1).length;
  const retentionRatePct =
    monthVisitors.length > 0 ? Math.round((returningVisitorsCount / monthVisitors.length) * 100) : 0;

  const monthFollowups = followups.filter((f) => f.date.startsWith(monthKey));
  const subsequentVisitsCount = monthFollowups.filter((f) => f.attendedService).length;

  const visitorsByStatus: Record<string, number> = {
    Nuevo: 0,
    'En Seguimiento': 0,
    Consolidado: 0,
    Inactivo: 0,
  };
  const visitorsByAgeGroup: Record<string, number> = {};
  for (const v of monthVisitors) {
    visitorsByStatus[v.status] = (visitorsByStatus[v.status] || 0) + 1;
    visitorsByAgeGroup[v.ageGroup] = (visitorsByAgeGroup[v.ageGroup] || 0) + 1;
  }

  const monthServices = services
    .filter((s) => s.monthKey === monthKey || s.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const fridays = monthServices.filter((s) => s.dayType === 'Viernes');
  const sundays = monthServices.filter((s) => s.dayType === 'Domingo');

  const totalAttendance = monthServices.reduce((acc, s) => acc + s.totalAttendance, 0);
  const totalLeadersSum = monthServices.reduce((acc, s) => acc + s.leadersCount, 0);
  const totalOfferings = monthServices.reduce((acc, s) => acc + s.offeringAmount, 0);
  const totalTithes = monthServices.reduce((acc, s) => acc + s.titheAmount, 0);

  const fridayFinances = fridays.reduce((acc, s) => acc + s.offeringAmount + s.titheAmount, 0);
  const sundayFinances = sundays.reduce((acc, s) => acc + s.offeringAmount + s.titheAmount, 0);

  const avg = (arr: WorshipService[], fn: (s: WorshipService) => number) =>
    arr.length > 0 ? Math.round((arr.reduce((sum, s) => sum + fn(s), 0) / arr.length) * 10) / 10 : 0;

  const monthActivities = activities.filter(
    (a) => a.monthKey === monthKey || a.date.startsWith(monthKey),
  );
  const nonCancelled = monthActivities.filter((a) => a.status !== 'Cancelada');
  const completedActivities = monthActivities.filter((a) => a.status === 'Realizada');
  const activitiesCompliancePct =
    nonCancelled.length > 0
      ? Math.round((completedActivities.length / nonCancelled.length) * 100)
      : 0;
  const activitiesActualAttendance = completedActivities.reduce(
    (acc, a) => acc + a.actualAttendance,
    0,
  );
  const activitiesSpecialOfferings = monthActivities.reduce(
    (acc, a) => acc + a.specialOffering,
    0,
  );

  const activitiesByCategory = {} as MonthlyStats['activitiesByCategory'];
  for (const cat of ACTIVITY_CATEGORIES) {
    const items = monthActivities.filter((a) => a.category === cat);
    const done = items.filter((a) => a.status === 'Realizada');
    activitiesByCategory[cat] = {
      total: items.length,
      completed: done.length,
      attendance: done.reduce((acc, a) => acc + a.actualAttendance, 0),
      leaders: done.reduce((acc, a) => acc + a.leadersPresent, 0),
      offering: items.reduce((acc, a) => acc + a.specialOffering, 0),
    };
  }

  return {
    monthKey,
    newVisitorsCount: monthVisitors.length,
    returningVisitorsCount,
    retentionRatePct,
    followupsCount: monthFollowups.length,
    subsequentVisitsCount,
    visitorsByStatus,
    visitorsByAgeGroup,
    servicesCount: monthServices.length,
    fridayServicesCount: fridays.length,
    sundayServicesCount: sundays.length,
    totalAttendance,
    avgAttendance: avg(monthServices, (s) => s.totalAttendance),
    avgFridayAttendance: avg(fridays, (s) => s.totalAttendance),
    avgSundayAttendance: avg(sundays, (s) => s.totalAttendance),
    totalLeadersSum,
    avgLeadersPerService: avg(monthServices, (s) => s.leadersCount),
    avgFridayLeaders: avg(fridays, (s) => s.leadersCount),
    avgSundayLeaders: avg(sundays, (s) => s.leadersCount),
    totalOfferings,
    totalTithes,
    fridayFinances,
    sundayFinances,
    activitiesSpecialOfferings,
    grandTotalFinances: totalOfferings + totalTithes + activitiesSpecialOfferings,
    activitiesPlannedCount: nonCancelled.length,
    activitiesCompletedCount: completedActivities.length,
    activitiesCompliancePct,
    activitiesActualAttendance,
    activitiesByCategory,
  };
}
