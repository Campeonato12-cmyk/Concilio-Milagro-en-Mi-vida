import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  MessageSquare,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import {
  ACTIVITY_CATEGORIES,
  type AppView,
  type ChurchActivity,
  type Followup,
  type Visitor,
  type WorshipService,
} from '../types/church';
import {
  computeAutoReminders,
  computeMonthlyStats,
  copyTextSafe,
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayLocalStr,
  shiftMonthKey,
} from '../utils/reminders';

interface DashboardViewProps {
  visitors: Visitor[];
  followups: Followup[];
  services: WorshipService[];
  activities: ChurchActivity[];
  loading: boolean;
  onNavigate: (view: AppView) => void;
  onOpenReminders: () => void;
  onOpenVisitorDetail: (visitor: Visitor) => void;
  onDismissReminder: (visitorId: string) => Promise<void>;
  onOpenNewVisitor: () => void;
  onOpenNewService: () => void;
  onOpenNewActivity: () => void;
}

export function DashboardView({
  visitors,
  followups,
  services,
  activities,
  loading,
  onNavigate,
  onOpenReminders,
  onOpenVisitorDetail,
  onDismissReminder,
  onOpenNewVisitor,
  onOpenNewService,
  onOpenNewActivity,
}: DashboardViewProps) {
  const { profile } = useAuth();
  const currency = profile?.currencySymbol || '$';
  const churchName = profile?.churchName || 'Concilio Milagro en Mi vida';
  const todayStr = getTodayLocalStr();

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [chartTab, setChartTab] = useState<'attendance' | 'finances'>('attendance');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stats = useMemo(
    () => computeMonthlyStats(selectedMonth, visitors, followups, services, activities),
    [selectedMonth, visitors, followups, services, activities],
  );

  const prevMonthKey = shiftMonthKey(selectedMonth, -1);
  const prevStats = useMemo(
    () => computeMonthlyStats(prevMonthKey, visitors, followups, services, activities),
    [prevMonthKey, visitors, followups, services, activities],
  );

  const reminders = useMemo(
    () => computeAutoReminders(visitors, followups, todayStr),
    [visitors, followups, todayStr],
  );

  const monthServices = useMemo(
    () =>
      services
        .filter((s) => s.monthKey === selectedMonth || s.date.startsWith(selectedMonth))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [services, selectedMonth],
  );

  const chartData = useMemo(
    () =>
      monthServices.map((s) => ({
        label: `${s.date.slice(8, 10)} ${s.dayType.slice(0, 3)}`,
        Asistencia: s.totalAttendance,
        Líderes: s.leadersCount,
        Ofrenda: s.offeringAmount,
        Diezmo: s.titheAmount,
      })),
    [monthServices],
  );

  const upcomingActivities = useMemo(
    () =>
      activities
        .filter((a) => a.date >= todayStr && a.status !== 'Cancelada')
        .slice(0, 4),
    [activities, todayStr],
  );

  const recentServices = useMemo(() => services.slice(0, 4), [services]);

  const handleCopyMessage = async (visitorId: string, text: string) => {
    const ok = await copyTextSafe(text);
    if (ok) {
      setCopiedId(visitorId);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const totalVisitorsInMonth = Math.max(stats.newVisitorsCount, 1);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-white border border-slate-200 rounded-xl p-5" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white border border-slate-200 rounded-xl p-5" />
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl p-5" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <section className="bg-[#0B1426] text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-700 bg-[#1B5E7A] shrink-0">
            <img
              src="/assets/aistudio/FB_IMG_1796613049600_faf28be1.jpg"
              alt="Logo Concilio Milagro en Mi vida"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium text-amber-400">
              Panel de Dirección Pastoral · {formatMonthLabel(selectedMonth)}
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              {churchName}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Vista consolidada de nuevos visitantes, recordatorios de seguimiento, asistencia de líderes en viernes y domingos, finanzas y actividades ministeriales.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center bg-slate-900 border border-slate-700 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              className="p-2 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-semibold text-white min-w-[120px] text-center">
              {formatMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              className="p-2 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewVisitor}
            className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg whitespace-nowrap cursor-pointer"
          >
            + Visitante
          </button>
          <button
            type="button"
            onClick={onOpenNewService}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
          >
            + Culto Vie/Dom
          </button>
          <button
            type="button"
            onClick={onOpenNewActivity}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
          >
            + Actividad
          </button>
        </div>
      </section>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Nuevos visitantes</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-800">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {stats.newVisitorsCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {stats.retentionRatePct}% retorno · {prevStats.newVisitorsCount} el mes anterior
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Recordatorios activos</span>
            <div
              className={`p-2 rounded-lg ${
                reminders.length > 0
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p
              className={`font-mono text-2xl font-bold tabular-nums ${
                reminders.length > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {reminders.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {reminders.filter((r) => r.priority === 'urgent').length} urgentes · {stats.followupsCount} contactos del mes
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Líderes prom. / culto</span>
            <div className="p-2 rounded-lg bg-slate-100 text-slate-800">
              <BookOpenCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {stats.avgLeadersPerService}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Asist. prom: {stats.avgAttendance} · {stats.fridayServicesCount} Vie / {stats.sundayServicesCount} Dom
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Ofrendas y diezmos</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(stats.grandTotalFinances, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Ofrenda {formatCurrency(stats.totalOfferings, currency)} · Diezmo {formatCurrency(stats.totalTithes, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Analytics Dashboard Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-800" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Evolución de Cultos ({formatMonthLabel(selectedMonth)})
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Comportamiento de asistencia, liderazgo y finanzas en viernes y domingos.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setChartTab('attendance')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartTab === 'attendance'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Asistencia y Líderes
              </button>
              <button
                type="button"
                onClick={() => setChartTab('finances')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartTab === 'finances'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ofrendas y Diezmos
              </button>
            </div>
          </div>

          {chartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-lg p-6">
              <p className="text-sm font-medium text-slate-700">
                Aún no hay cultos registrados en {formatMonthLabel(selectedMonth)}
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-3">
                Registra un culto de viernes o domingo para visualizar las gráficas de tendencia.
              </p>
              <button
                type="button"
                onClick={onOpenNewService}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
              >
                Registrar culto
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartTab === 'attendance' ? (
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="Asistencia"
                      stroke="#1E3A8A"
                      fill="#DBEAFE"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="Líderes"
                      stroke="#D97706"
                      fill="#FEF3C7"
                      strokeWidth={2}
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Ofrenda" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Diezmo" fill="#0F766E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Consolidation & Ministry Progress Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Consolidación y Agenda Ministerial
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-medium text-blue-800 hover:text-blue-900 cursor-pointer"
              >
                Ver reporte completo
              </button>
            </div>

            <div className="space-y-3">
              {(
                [
                  { label: 'Nuevos', key: 'Nuevo', bar: 'bg-slate-800' },
                  { label: 'En Seguimiento', key: 'En Seguimiento', bar: 'bg-blue-700' },
                  { label: 'Consolidados', key: 'Consolidado', bar: 'bg-emerald-700' },
                ] as const
              ).map((item) => {
                const count = stats.visitorsByStatus[item.key] || 0;
                const pct =
                  stats.newVisitorsCount > 0
                    ? Math.round((count / totalVisitorsInMonth) * 100)
                    : 0;
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.label}</span>
                      <span className="font-mono text-slate-900 tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.bar} rounded-full transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-700">
                Actividades del mes por área
              </p>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {stats.activitiesCompletedCount}/{stats.activitiesPlannedCount} realizadas
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {ACTIVITY_CATEGORIES.map((cat) => {
                const c = stats.activitiesByCategory[cat];
                return (
                  <div
                    key={cat}
                    className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg"
                  >
                    <p className="text-xs font-medium text-slate-600 truncate">{cat}</p>
                    <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {c.completed} / {c.total}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {c.attendance} asistentes
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Main Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Automatic Reminders Queue */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-amber-700 shrink-0" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Recordatorios Automáticos de Seguimiento
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenReminders}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap cursor-pointer"
            >
              Ver todos
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {reminders.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2.5" />
              <p className="text-sm font-medium text-slate-900">
                Todos los seguimientos están al día
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Cuando registres visitantes nuevos o pasen 48 horas, 7 días o 14 días sin visita posterior, aparecerán aquí automáticamente.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reminders.slice(0, 6).map((item) => {
                const phoneClean = item.visitor.phone.replace(/[^\d+]/g, '');
                return (
                  <div
                    key={item.visitor.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {item.visitor.fullName}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            item.priority === 'urgent' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {item.priority === 'urgent' ? (
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          {item.reason}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{item.detail}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{item.visitor.phone || 'Sin teléfono'}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Líder: {item.visitor.assignedLeader || 'Sin asignar'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {item.visitor.visitsCount} visita(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {phoneClean && (
                        <a
                          href={`https://wa.me/${phoneClean.replace('+', '')}?text=${encodeURIComponent(
                            item.suggestedMessage,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md whitespace-nowrap"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(item.visitor.id, item.suggestedMessage)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md whitespace-nowrap cursor-pointer"
                      >
                        {copiedId === item.visitor.id ? 'Copiado' : 'Copiar texto'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenVisitorDetail(item.visitor)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-md whitespace-nowrap cursor-pointer"
                      >
                        Registrar contacto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDismissReminder(item.visitor.id).catch(() => {});
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-md whitespace-nowrap cursor-pointer"
                        title="Posponer 48 horas"
                      >
                        Posponer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column: Recent Worship Services & Upcoming Activities */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Últimos Cultos (Vie / Dom)
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap cursor-pointer"
              >
                Ir a cultos
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentServices.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-slate-600 mb-3">
                  Aún no hay cultos de viernes o domingos registrados.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewService}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                >
                  Registrar primer culto
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentServices.map((srv) => (
                  <div key={srv.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {srv.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {srv.dayType} · {formatDateShort(srv.date)} · {srv.leadersCount} líderes · {srv.totalAttendance} asist.
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(srv.offeringAmount + srv.titheAmount, currency)}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Ofrenda + Diezmo
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-blue-800 shrink-0" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Próximas Actividades
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('activities')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap cursor-pointer"
              >
                Agenda mensual
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingActivities.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-slate-600 mb-3">
                  No hay actividades próximas planificadas.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewActivity}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                >
                  Planificar actividad
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingActivities.map((act) => (
                  <div key={act.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{act.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {act.category} · {formatDateShort(act.date)}
                        {act.time ? ` ${act.time}` : ''} · {act.responsibleLeader || 'Sin responsable'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                        act.status === 'Confirmada'
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {act.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
