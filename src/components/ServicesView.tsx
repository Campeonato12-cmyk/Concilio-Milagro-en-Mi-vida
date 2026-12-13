import {
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { ServiceInput } from '../hooks/useChurchData';
import {
  WORSHIP_DAY_TYPES,
  type WorshipDayType,
  type WorshipService,
} from '../types/church';
import {
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  getCurrentMonthKey,
  getDayOfWeekFromStr,
  getMostRecentWorshipDate,
  inferWorshipDayType,
  shiftMonthKey,
} from '../utils/reminders';

interface ServicesViewProps {
  services: WorshipService[];
  loading: boolean;
  onAddService: (input: ServiceInput) => Promise<void>;
  onUpdateService: (id: string, input: ServiceInput) => Promise<void>;
  onDeleteService: (id: string) => Promise<void>;
  modalOpen: boolean;
  onSetModalOpen: (open: boolean) => void;
  createNonce: number;
}

export function ServicesView({
  services,
  loading,
  onAddService,
  onUpdateService,
  onDeleteService,
  modalOpen,
  onSetModalOpen,
  createNonce,
}: ServicesViewProps) {
  const { profile } = useAuth();
  const currency = profile?.currencySymbol || '$';

  const [monthFilter, setMonthFilter] = useState<string>(getCurrentMonthKey());
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [dayFilter, setDayFilter] = useState<'all' | WorshipDayType>('all');
  const [editingService, setEditingService] = useState<WorshipService | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const initialWorship = getMostRecentWorshipDate();
  const [form, setForm] = useState<ServiceInput>({
    date: initialWorship.date,
    dayType: initialWorship.dayType,
    title: `Culto de ${initialWorship.dayType}`,
    preacher: '',
    totalAttendance: 0,
    leadersCount: 0,
    firstTimeVisitorsCount: 0,
    offeringAmount: 0,
    titheAmount: 0,
    notes: '',
  });

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (!showAllMonths && s.monthKey !== monthFilter) return false;
      if (dayFilter !== 'all' && s.dayType !== dayFilter) return false;
      return true;
    });
  }, [services, monthFilter, showAllMonths, dayFilter]);

  const summary = useMemo(() => {
    const fridays = filtered.filter((s) => s.dayType === 'Viernes');
    const sundays = filtered.filter((s) => s.dayType === 'Domingo');
    const totalOffering = filtered.reduce((acc, s) => acc + s.offeringAmount, 0);
    const totalTithe = filtered.reduce((acc, s) => acc + s.titheAmount, 0);
    const totalLeaders = filtered.reduce((acc, s) => acc + s.leadersCount, 0);
    const avgLeaders =
      filtered.length > 0 ? Math.round((totalLeaders / filtered.length) * 10) / 10 : 0;
    const avgAttendance =
      filtered.length > 0
        ? Math.round(
            (filtered.reduce((acc, s) => acc + s.totalAttendance, 0) / filtered.length) * 10,
          ) / 10
        : 0;
    return {
      count: filtered.length,
      fridaysCount: fridays.length,
      sundaysCount: sundays.length,
      totalOffering,
      totalTithe,
      grandTotal: totalOffering + totalTithe,
      avgLeaders,
      avgAttendance,
    };
  }, [filtered]);

  useEffect(() => {
    if (createNonce > 0) {
      const recent = getMostRecentWorshipDate();
      setEditingService(null);
      setFormError(null);
      setForm({
        date: recent.date,
        dayType: recent.dayType,
        title: `Culto de ${recent.dayType}`,
        preacher: '',
        totalAttendance: 0,
        leadersCount: 0,
        firstTimeVisitorsCount: 0,
        offeringAmount: 0,
        titheAmount: 0,
        notes: '',
      });
    }
  }, [createNonce]);

  const openCreateModal = () => {
    const recent = getMostRecentWorshipDate();
    setEditingService(null);
    setFormError(null);
    setForm({
      date: recent.date,
      dayType: recent.dayType,
      title: `Culto de ${recent.dayType}`,
      preacher: '',
      totalAttendance: 0,
      leadersCount: 0,
      firstTimeVisitorsCount: 0,
      offeringAmount: 0,
      titheAmount: 0,
      notes: '',
    });
    onSetModalOpen(true);
  };

  const openEditModal = (srv: WorshipService) => {
    setEditingService(srv);
    setFormError(null);
    setForm({
      date: srv.date,
      dayType: srv.dayType,
      title: srv.title,
      preacher: srv.preacher,
      totalAttendance: srv.totalAttendance,
      leadersCount: srv.leadersCount,
      firstTimeVisitorsCount: srv.firstTimeVisitorsCount,
      offeringAmount: srv.offeringAmount,
      titheAmount: srv.titheAmount,
      notes: srv.notes,
    });
    onSetModalOpen(true);
  };

  const closeServiceModal = () => {
    setEditingService(null);
    setFormError(null);
    onSetModalOpen(false);
  };

  const handleDateChange = (newDate: string) => {
    const inferred = inferWorshipDayType(newDate);
    setForm((prev) => ({
      ...prev,
      date: newDate,
      dayType: inferred,
      title:
        prev.title === `Culto de ${prev.dayType}` ? `Culto de ${inferred}` : prev.title,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingService) {
        await onUpdateService(editingService.id, form);
      } else {
        await onAddService(form);
      }
      setEditingService(null);
      onSetModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el culto.');
    } finally {
      setSaving(false);
    }
  };

  const selectedDow = form.date ? getDayOfWeekFromStr(form.date) : -1;
  const isRegularDay = selectedDow === 5 || selectedDow === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Cultos de Viernes y Domingos
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Registro de asistencia general, líderes que llegan a cada culto, ofrendas y diezmos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Registrar culto
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-300 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setShowAllMonths(false);
                setMonthFilter((m) => shiftMonthKey(m, -1));
              }}
              className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-semibold text-slate-900 min-w-[130px] text-center">
              {showAllMonths ? 'Todos los meses' : formatMonthLabel(monthFilter)}
            </span>
            <button
              type="button"
              onClick={() => {
                setShowAllMonths(false);
                setMonthFilter((m) => shiftMonthKey(m, 1));
              }}
              className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAllMonths((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              showAllMonths
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Ver histórico completo
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Viernes y Domingos' },
              { id: 'Viernes', label: 'Solo Viernes' },
              { id: 'Domingo', label: 'Solo Domingos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDayFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                dayFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Cultos registrados</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {summary.count}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {summary.fridaysCount} Viernes · {summary.sundaysCount} Domingos
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Líderes prom. por culto</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {summary.avgLeaders}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Asistencia prom.: {summary.avgAttendance} personas
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Total Ofrendas</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalOffering, currency)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Total Diezmos y Gran Total</p>
          <p className="mt-1 font-mono text-xl font-semibold text-blue-900 tabular-nums">
            {formatCurrency(summary.grandTotal, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Diezmos: {formatCurrency(summary.totalTithe, currency)}
          </p>
        </div>
      </div>

      {/* Services Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpenCheck className="w-9 h-9 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900">
              No hay cultos registrados en este período
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Registra tus cultos de viernes y domingos para llevar el control de líderes, ofrendas y diezmos.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
            >
              Registrar primer culto
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Fecha y Día</th>
                  <th className="py-3 px-4">Culto / Predicador</th>
                  <th className="py-3 px-4 text-right">Asistencia</th>
                  <th className="py-3 px-4 text-right">Líderes</th>
                  <th className="py-3 px-4 text-right">Nuevos</th>
                  <th className="py-3 px-4 text-right">Ofrenda</th>
                  <th className="py-3 px-4 text-right">Diezmo</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((srv) => (
                  <tr key={srv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900 tabular-nums">
                        {formatDateShort(srv.date)}
                      </p>
                      <p
                        className={`text-xs font-medium mt-0.5 ${
                          srv.dayType === 'Domingo' ? 'text-blue-800' : 'text-slate-600'
                        }`}
                      >
                        {srv.dayType}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{srv.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {srv.preacher || 'Predicador no especificado'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums">
                      {srv.totalAttendance}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-blue-900 tabular-nums">
                      {srv.leadersCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {srv.firstTimeVisitorsCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatCurrency(srv.offeringAmount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatCurrency(srv.titheAmount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(srv.offeringAmount + srv.titheAmount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(srv)}
                          aria-label="Editar culto"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === srv.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteService(srv.id).catch(() => {});
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(srv.id)}
                            aria-label="Eliminar culto"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {editingService ? 'Editar Registro de Culto' : 'Registrar Culto (Viernes o Domingo)'}
              </h3>
              <button
                type="button"
                onClick={closeServiceModal}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fecha del culto *
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                {!isRegularDay && (
                  <p className="text-xs text-amber-700 mt-1">
                    Nota: esta fecha no cae en viernes ni domingo; clasifícala en el tipo de culto correspondiente.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Día de culto regular
                </label>
                <select
                  value={form.dayType}
                  onChange={(e) =>
                    setForm({ ...form, dayType: e.target.value as WorshipDayType })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {WORSHIP_DAY_TYPES.map((d) => (
                    <option key={d} value={d}>
                      Culto de {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Título / Tema del culto *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Ej. Culto de Domingo — Fe y Familia"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Predicador
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.preacher}
                  onChange={(e) => setForm({ ...form, preacher: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Nombre del pastor o predicador"
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Asistencia total *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="0"
                    value={form.totalAttendance === 0 ? '' : form.totalAttendance}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        totalAttendance: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Líderes que llegaron *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="0"
                    value={form.leadersCount === 0 ? '' : form.leadersCount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        leadersCount: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visitantes nuevos
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={form.firstTimeVisitorsCount === 0 ? '' : form.firstTimeVisitorsCount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        firstTimeVisitorsCount:
                          e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ofrenda ({currency}) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={form.offeringAmount === 0 ? '' : form.offeringAmount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        offeringAmount: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Diezmo ({currency}) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={form.titheAmount === 0 ? '' : form.titheAmount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        titheAmount: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Total recaudado en este culto (Ofrenda + Diezmo)
                </span>
                <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(
                    (Number(form.offeringAmount) || 0) + (Number(form.titheAmount) || 0),
                    currency,
                  )}
                </span>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observaciones / notas del culto
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Decisiones de fe, novedades del equipo de líderes, etc."
                />
              </div>

              {formError && (
                <div className="sm:col-span-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </div>
              )}

              <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeServiceModal}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving
                    ? 'Guardando...'
                    : editingService
                      ? 'Actualizar culto'
                      : 'Guardar culto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
