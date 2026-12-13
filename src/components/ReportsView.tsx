import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Printer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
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
  type ChurchActivity,
  type Followup,
  type Visitor,
  type WorshipService,
} from '../types/church';
import {
  computeMonthlyStats,
  copyTextSafe,
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/reminders';

interface ReportsViewProps {
  visitors: Visitor[];
  followups: Followup[];
  services: WorshipService[];
  activities: ChurchActivity[];
  loading: boolean;
}

export function ReportsView({
  visitors,
  followups,
  services,
  activities,
  loading,
}: ReportsViewProps) {
  const { profile } = useAuth();
  const currency = profile?.currencySymbol || '$';
  const [monthKey, setMonthKey] = useState<string>(getCurrentMonthKey());
  const [copiedSummary, setCopiedSummary] = useState(false);

  const stats = useMemo(
    () => computeMonthlyStats(monthKey, visitors, followups, services, activities),
    [monthKey, visitors, followups, services, activities],
  );

  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const prevStats = useMemo(
    () => computeMonthlyStats(prevMonthKey, visitors, followups, services, activities),
    [prevMonthKey, visitors, followups, services, activities],
  );

  const monthServices = useMemo(
    () =>
      services
        .filter((s) => s.monthKey === monthKey || s.date.startsWith(monthKey))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [services, monthKey],
  );

  const serviceChartData = useMemo(
    () =>
      monthServices.map((s) => ({
        label: `${s.date.slice(8, 10)} (${s.dayType.slice(0, 3)})`,
        Asistencia: s.totalAttendance,
        Líderes: s.leadersCount,
        Ofrenda: s.offeringAmount,
        Diezmo: s.titheAmount,
      })),
    [monthServices],
  );

  const activityChartData = useMemo(
    () =>
      ACTIVITY_CATEGORIES.map((cat) => ({
        area: cat === 'Grupos de Amigos' ? 'Grupos' : cat === 'Red de Líderes' ? 'Red Líderes' : cat,
        Planificadas: stats.activitiesByCategory[cat].total,
        Realizadas: stats.activitiesByCategory[cat].completed,
        Asistencia: stats.activitiesByCategory[cat].attendance,
      })),
    [stats],
  );

  const handleDownloadCsv = () => {
    const lines: string[] = [];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

    lines.push(`Reporte Estadístico Mensual - ${formatMonthLabel(monthKey)}`);
    lines.push(`Iglesia,${esc(profile?.churchName || 'Concilio Milagro en Mi vida')}`);
    lines.push('');
    lines.push('RESUMEN EJECUTIVO,Valor');
    lines.push(`Nuevos Visitantes,${stats.newVisitorsCount}`);
    lines.push(`Visitantes que Regresaron,${stats.returningVisitorsCount}`);
    lines.push(`Tasa de Retención (%),${stats.retentionRatePct}%`);
    lines.push(`Contactos y Visitas Posteriores,${stats.followupsCount}`);
    lines.push(`Cultos Realizados (Viernes/Domingo),${stats.servicesCount}`);
    lines.push(`Asistencia Promedio por Culto,${stats.avgAttendance}`);
    lines.push(`Líderes Promedio por Culto,${stats.avgLeadersPerService}`);
    lines.push(`Total Ofrendas en Cultos,${stats.totalOfferings.toFixed(2)}`);
    lines.push(`Total Diezmos en Cultos,${stats.totalTithes.toFixed(2)}`);
    lines.push(`Ofrendas Especiales Actividades,${stats.activitiesSpecialOfferings.toFixed(2)}`);
    lines.push(`Gran Total Financiero,${stats.grandTotalFinances.toFixed(2)}`);
    lines.push(`Actividades Planificadas,${stats.activitiesPlannedCount}`);
    lines.push(`Actividades Realizadas,${stats.activitiesCompletedCount}`);
    lines.push(`Cumplimiento Agenda (%),${stats.activitiesCompliancePct}%`);
    lines.push('');
    lines.push('DETALLE DE CULTOS (VIERNES Y DOMINGOS)');
    lines.push('Fecha,Día,Título,Predicador,Asistencia,Líderes,Nuevos,Ofrenda,Diezmo,Total');
    for (const s of monthServices) {
      lines.push(
        [
          s.date,
          s.dayType,
          esc(s.title),
          esc(s.preacher),
          s.totalAttendance,
          s.leadersCount,
          s.firstTimeVisitorsCount,
          s.offeringAmount.toFixed(2),
          s.titheAmount.toFixed(2),
          (s.offeringAmount + s.titheAmount).toFixed(2),
        ].join(','),
      );
    }
    lines.push('');
    lines.push('ACTIVIDADES POR ÁREA MINISTERIAL');
    lines.push('Área,Total,Realizadas,Asistencia Real,Líderes Presentes,Ofrenda Especial');
    for (const cat of ACTIVITY_CATEGORIES) {
      const c = stats.activitiesByCategory[cat];
      lines.push(
        [esc(cat), c.total, c.completed, c.attendance, c.leaders, c.offering.toFixed(2)].join(','),
      );
    }

    const csvBlob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(csvBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-iglesia-${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deltaLabel = (curr: number, prev: number) => {
    if (prev === 0 && curr === 0) return 'Sin cambios vs mes ant.';
    if (prev === 0) return `+${curr} vs mes anterior`;
    const diff = curr - prev;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff} vs mes anterior`;
  };

  if (loading) {
    return <div className="h-96 bg-white border border-slate-200 rounded-xl p-6 animate-pulse" />;
  }

  return (
    <div className="space-y-6 print-container">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="hidden print-only text-xs font-semibold text-slate-500 mb-1">
            {profile?.churchName || 'Concilio Milagro en Mi vida'} · Reporte Estadístico Mensual
          </p>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Reporte Estadístico de {formatMonthLabel(monthKey)}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Consolidado mensual de visitantes, retención, asistencia de líderes, finanzas y actividades ministeriales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex items-center bg-white border border-slate-300 rounded-lg">
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
              className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-semibold text-slate-900 min-w-[130px] text-center">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
              className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={async () => {
              const summary = [
                `Reporte Mensual — ${profile?.churchName || 'Concilio Milagro en Mi vida'} (${formatMonthLabel(monthKey)})`,
                `Visitantes nuevos: ${stats.newVisitorsCount} (${stats.retentionRatePct}% retorno) · Seguimientos: ${stats.followupsCount}`,
                `Cultos Vie/Dom: ${stats.servicesCount} · Asistencia prom: ${stats.avgAttendance} · Líderes prom: ${stats.avgLeadersPerService}`,
                `Ofrendas: ${formatCurrency(stats.totalOfferings, currency)} · Diezmos: ${formatCurrency(stats.totalTithes, currency)} · Total general: ${formatCurrency(stats.grandTotalFinances, currency)}`,
                `Actividades realizadas: ${stats.activitiesCompletedCount}/${stats.activitiesPlannedCount} (${stats.activitiesCompliancePct}%)`,
              ].join('\n');
              const ok = await copyTextSafe(summary);
              if (ok) {
                setCopiedSummary(true);
                setTimeout(() => setCopiedSummary(false), 2000);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
          >
            {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedSummary ? 'Resumen copiado' : 'Copiar resumen'}
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Descargar CSV
          </button>

          <button
            type="button"
            onClick={() => {
              try {
                window.print();
              } catch {
                // ignored if blocked
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Visitantes 1ra Vez y Retención</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.newVisitorsCount} <span className="text-sm font-normal text-slate-500">({stats.retentionRatePct}% retorno)</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {deltaLabel(stats.newVisitorsCount, prevStats.newVisitorsCount)} · {stats.followupsCount} seguimientos
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Asistencia Prom. y Líderes</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.avgAttendance} <span className="text-sm font-normal text-slate-500">({stats.avgLeadersPerService} líd./culto)</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Vie: {stats.avgFridayLeaders} líd. · Dom: {stats.avgSundayLeaders} líd.
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Finanzas Totales del Mes</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-900 tabular-nums">
            {formatCurrency(stats.grandTotalFinances, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Ofrendas {formatCurrency(stats.totalOfferings, currency)} · Diezmos {formatCurrency(stats.totalTithes, currency)}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Cumplimiento de Agenda</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.activitiesCompletedCount} / {stats.activitiesPlannedCount}{' '}
            <span className="text-sm font-normal text-slate-500">({stats.activitiesCompliancePct}%)</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.activitiesActualAttendance} asistentes en actividades especiales
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Asistencia General y Líderes por Culto (Vie / Dom)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Comparativa de asistencia total y líderes presentes en cada servicio del mes.
          </p>
          {serviceChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Sin cultos registrados en {formatMonthLabel(monthKey)}.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Asistencia" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Líderes" fill="#0F766E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Control Financiero: Ofrendas y Diezmos por Culto
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Desglose financiero por cada culto de viernes y domingo en {formatMonthLabel(monthKey)}.
          </p>
          {serviceChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Sin registros financieros de cultos en {formatMonthLabel(monthKey)}.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Ofrenda" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Diezmo" fill="#0F172A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Detailed Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ministry Activities Breakdown */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Estadísticas por Área Ministerial
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Jóvenes, Grupos de Amigos, Red de Líderes y Eventos Especiales.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Área</th>
                  <th className="py-3 px-4 text-right">Planif.</th>
                  <th className="py-3 px-4 text-right">Realiz.</th>
                  <th className="py-3 px-4 text-right">Asistencia</th>
                  <th className="py-3 px-4 text-right">Líderes</th>
                  <th className="py-3 px-4 text-right">Ofrenda Esp.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {ACTIVITY_CATEGORIES.map((cat) => {
                  const row = stats.activitiesByCategory[cat];
                  return (
                    <tr key={cat}>
                      <td className="py-3 px-4 font-medium text-slate-900">{cat}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.total}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        {row.completed}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.attendance}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.leaders}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatCurrency(row.offering, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {activityChartData.some((d) => d.Planificadas > 0) && (
            <div className="p-5 border-t border-slate-100 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="area" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Planificadas" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Realizadas" fill="#15803D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Consolidation & Friday vs Sunday Summary */}
        <section className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Comparativa: Viernes vs Domingos
            </h3>
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600">Cultos de Viernes</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {stats.fridayServicesCount} cultos · {stats.avgFridayAttendance} asist. · {stats.avgFridayLeaders} líd.
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600">Finanzas Viernes</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(stats.fridayFinances, currency)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600">Cultos de Domingo</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {stats.sundayServicesCount} cultos · {stats.avgSundayAttendance} asist. · {stats.avgSundayLeaders} líd.
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600">Finanzas Domingos</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(stats.sundayFinances, currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Consolidación de Nuevos Visitantes
            </h3>
            <div className="divide-y divide-slate-100 text-sm">
              {Object.entries(stats.visitorsByStatus).map(([status, count]) => (
                <div key={status} className="py-2 flex items-center justify-between">
                  <span className="text-slate-600">{status}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {count}
                  </span>
                </div>
              ))}
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">Visitas posteriores con asistencia</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {stats.subsequentVisitsCount}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Full Service Ledger for the Month */}
      {monthServices.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Detalle de Cultos del Mes ({monthServices.length})
            </h3>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              Total cultos: {formatCurrency(stats.totalOfferings + stats.totalTithes, currency)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Fecha</th>
                  <th className="py-2.5 px-4">Día</th>
                  <th className="py-2.5 px-4">Título</th>
                  <th className="py-2.5 px-4 text-right">Asist.</th>
                  <th className="py-2.5 px-4 text-right">Líderes</th>
                  <th className="py-2.5 px-4 text-right">Ofrenda</th>
                  <th className="py-2.5 px-4 text-right">Diezmo</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthServices.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums">
                      {formatDateShort(s.date)}
                    </td>
                    <td className="py-2.5 px-4">{s.dayType}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{s.title}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{s.totalAttendance}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">{s.leadersCount}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatCurrency(s.offeringAmount, currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatCurrency(s.titheAmount, currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatCurrency(s.offeringAmount + s.titheAmount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
