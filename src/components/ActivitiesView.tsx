import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { ActivityInput } from '../hooks/useChurchData';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_STATUSES,
  type ActivityCategory,
  type ActivityStatus,
  type ChurchActivity,
  type WorshipService,
} from '../types/church';
import {
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayLocalStr,
  shiftMonthKey,
} from '../utils/reminders';

interface ActivitiesViewProps {
  activities: ChurchActivity[];
  services: WorshipService[];
  loading: boolean;
  onAddActivity: (input: ActivityInput) => Promise<void>;
  onUpdateActivity: (id: string, input: ActivityInput) => Promise<void>;
  onCompleteActivity: (
    id: string,
    status: ActivityStatus,
    actualAttendance: number,
    leadersPresent: number,
    specialOffering: number,
    notes: string,
  ) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
  onNavigateToServices: () => void;
  modalOpen: boolean;
  onSetModalOpen: (open: boolean) => void;
  createNonce: number;
}

const WEEKDAYS_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function buildMonthGrid(monthKey: string): { dateStr: string; inMonth: boolean; dow: number }[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: { dateStr: string; inMonth: boolean; dow: number }[] = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    const dt = new Date(y, m - 1, -i);
    cells.push({
      dateStr: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
      inMonth: false,
      dow: dt.getDay(),
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m - 1, d);
    cells.push({
      dateStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      inMonth: true,
      dow: dt.getDay(),
    });
  }
  while (cells.length % 7 !== 0) {
    const extraIdx = cells.length - (startOffset + daysInMonth) + 1;
    const dt = new Date(y, m, extraIdx);
    cells.push({
      dateStr: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
      inMonth: false,
      dow: dt.getDay(),
    });
  }
  return cells;
}

export function ActivitiesView({
  activities,
  services,
  loading,
  onAddActivity,
  onUpdateActivity,
  onCompleteActivity,
  onDeleteActivity,
  onNavigateToServices,
  modalOpen,
  onSetModalOpen,
  createNonce,
}: ActivitiesViewProps) {
  const { user, profile } = useAuth();
  const currency = profile?.currencySymbol || '$';
  const isAdminUser = user?.email === 'mrcrackc19@gmail.com';
  const todayStr = getTodayLocalStr();

  const [monthKey, setMonthKey] = useState<string>(getCurrentMonthKey());
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [editingActivity, setEditingActivity] = useState<ChurchActivity | null>(null);
  const [detailActivity, setDetailActivity] = useState<ChurchActivity | null>(null);
  const [closingActivity, setClosingActivity] = useState<ChurchActivity | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [outcomeError, setOutcomeError] = useState<string | null>(null);

  const [form, setForm] = useState<ActivityInput>({
    date: getTodayLocalStr(),
    time: '18:00',
    category: 'Jóvenes',
    title: '',
    responsibleLeader: '',
    location: 'Templo Principal',
    status: 'Planificada',
    expectedAttendance: 30,
    actualAttendance: 0,
    leadersPresent: 0,
    specialOffering: 0,
    notes: '',
  });

  // Closing / execution outcome modal state
  const [outcomeStatus, setOutcomeStatus] = useState<ActivityStatus>('Realizada');
  const [outcomeAttendance, setOutcomeAttendance] = useState(0);
  const [outcomeLeaders, setOutcomeLeaders] = useState(0);
  const [outcomeOffering, setOutcomeOffering] = useState(0);
  const [outcomeNotes, setOutcomeNotes] = useState('');

  const monthActivities = useMemo(() => {
    return activities.filter((a) => {
      if (a.monthKey !== monthKey && !a.date.startsWith(monthKey)) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [activities, monthKey, categoryFilter]);

  const monthServices = useMemo(() => {
    return services.filter((s) => s.monthKey === monthKey || s.date.startsWith(monthKey));
  }, [services, monthKey]);

  const calendarCells = useMemo(() => buildMonthGrid(monthKey), [monthKey]);

  useEffect(() => {
    if (createNonce > 0) {
      setEditingActivity(null);
      setFormError(null);
      setForm({
        date: getTodayLocalStr(),
        time: '18:00',
        category: 'Jóvenes',
        title: '',
        responsibleLeader: '',
        location: 'Templo Principal',
        status: 'Planificada',
        expectedAttendance: 30,
        actualAttendance: 0,
        leadersPresent: 0,
        specialOffering: 0,
        notes: '',
      });
    }
  }, [createNonce]);

  const openCreateModal = (presetDate?: string) => {
    setEditingActivity(null);
    setFormError(null);
    setForm({
      date: presetDate || getTodayLocalStr(),
      time: '18:00',
      category: categoryFilter === 'all' ? 'Jóvenes' : categoryFilter,
      title: '',
      responsibleLeader: '',
      location: 'Templo Principal',
      status: 'Planificada',
      expectedAttendance: 30,
      actualAttendance: 0,
      leadersPresent: 0,
      specialOffering: 0,
      notes: '',
    });
    onSetModalOpen(true);
  };

  const openEditModal = (act: ChurchActivity) => {
    setDetailActivity(null);
    setEditingActivity(act);
    setFormError(null);
    setForm({
      date: act.date,
      time: act.time,
      category: act.category,
      title: act.title,
      responsibleLeader: act.responsibleLeader,
      location: act.location,
      status: act.status,
      expectedAttendance: act.expectedAttendance,
      actualAttendance: act.actualAttendance,
      leadersPresent: act.leadersPresent,
      specialOffering: act.specialOffering,
      notes: act.notes,
    });
    onSetModalOpen(true);
  };

  const closeActivityModal = () => {
    setEditingActivity(null);
    setFormError(null);
    onSetModalOpen(false);
  };

  const openClosingModal = (act: ChurchActivity) => {
    setDetailActivity(null);
    setClosingActivity(act);
    setOutcomeError(null);
    setOutcomeStatus('Realizada');
    setOutcomeAttendance(act.actualAttendance || act.expectedAttendance || 0);
    setOutcomeLeaders(act.leadersPresent || 0);
    setOutcomeOffering(act.specialOffering || 0);
    setOutcomeNotes(act.notes || '');
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingActivity) {
        await onUpdateActivity(editingActivity.id, form);
      } else {
        await onAddActivity(form);
      }
      setEditingActivity(null);
      onSetModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar la actividad.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closingActivity) return;
    setSaving(true);
    setOutcomeError(null);
    try {
      await onCompleteActivity(
        closingActivity.id,
        outcomeStatus,
        outcomeAttendance,
        outcomeLeaders,
        outcomeOffering,
        outcomeNotes,
      );
      setClosingActivity(null);
    } catch (err) {
      setOutcomeError(
        err instanceof Error ? err.message : 'No se pudo cerrar la actividad.',
      );
    } finally {
      setSaving(false);
    }
  };

  const categoryTextColor = (cat: ActivityCategory) => {
    switch (cat) {
      case 'Jóvenes':
        return 'text-blue-800';
      case 'Grupos de Amigos':
        return 'text-emerald-800';
      case 'Red de Líderes':
        return 'text-amber-800';
      default:
        return 'text-slate-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Organización Mensual de Actividades
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Planifica y da seguimiento a Jóvenes, Grupos de Amigos, Red de Líderes y eventos especiales junto con tus cultos de viernes y domingos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Planificar actividad
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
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

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Calendario Mensual
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lista ({monthActivities.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas las áreas
          </button>
          {ACTIVITY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Category summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {ACTIVITY_CATEGORIES.map((cat) => {
          const items = activities.filter(
            (a) =>
              (a.monthKey === monthKey || a.date.startsWith(monthKey)) &&
              a.category === cat,
          );
          const done = items.filter((a) => a.status === 'Realizada').length;
          return (
            <div key={cat} className="p-4">
              <p className={`text-xs font-semibold ${categoryTextColor(cat)}`}>{cat}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {items.length}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {done} realizada(s) este mes
              </p>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="h-96 bg-white border border-slate-200 rounded-xl p-6 animate-pulse" />
      ) : viewMode === 'calendar' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {WEEKDAYS_ES.map((day, idx) => (
              <div
                key={day}
                className={`py-2.5 px-2 text-center text-xs font-semibold ${
                  idx === 4 || idx === 6 ? 'text-blue-800' : 'text-slate-600'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {calendarCells.map((cell) => {
              const dayActivities = monthActivities.filter((a) => a.date === cell.dateStr);
              const dayServices = monthServices.filter((s) => s.date === cell.dateStr);
              const isWorshipDay = cell.dow === 5 || cell.dow === 0;
              const isToday = cell.dateStr === todayStr;

              return (
                <div
                  key={cell.dateStr}
                  className={`min-h-[112px] p-2 flex flex-col justify-between transition-colors ${
                    !cell.inMonth
                      ? 'bg-slate-50/60 text-slate-400'
                      : isWorshipDay
                        ? 'bg-blue-50/25'
                        : 'bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isToday
                            ? 'font-bold text-white bg-blue-800 px-1.5 py-0.5 rounded'
                            : isWorshipDay && cell.inMonth
                              ? 'font-semibold text-blue-900'
                              : 'text-slate-600'
                        }`}
                      >
                        {Number(cell.dateStr.slice(8, 10))}
                      </span>
                      {cell.inMonth && (
                        <button
                          type="button"
                          onClick={() => openCreateModal(cell.dateStr)}
                          title="Agregar actividad este día"
                          className="text-slate-400 hover:text-blue-800 p-0.5 rounded cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      {dayServices.map((srv) => (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={onNavigateToServices}
                          className="w-full text-left text-[11px] leading-tight px-1.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded border border-slate-200 truncate cursor-pointer block"
                          title={`${srv.title} · ${srv.leadersCount} líderes (ir a Cultos)`}
                        >
                          Culto {srv.dayType} ({srv.leadersCount} líd.)
                        </button>
                      ))}

                      {dayServices.length === 0 && isWorshipDay && cell.inMonth && (
                        <div className="text-[10px] text-blue-700/70 px-1">
                          Culto {cell.dow === 5 ? 'Viernes' : 'Domingo'}
                        </div>
                      )}

                      {dayActivities.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => setDetailActivity(act)}
                          className="w-full text-left text-[11px] leading-tight px-1.5 py-1 bg-white border border-slate-200 hover:border-blue-400 rounded truncate cursor-pointer block"
                          title={`${act.category}: ${act.title} (${act.status})`}
                        >
                          <span className={`font-semibold ${categoryTextColor(act.category)}`}>
                            {act.category === 'Grupos de Amigos'
                              ? 'Grupos'
                              : act.category === 'Red de Líderes'
                                ? 'Líderes'
                                : act.category}
                            :
                          </span>{' '}
                          <span className="text-slate-800">{act.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : monthActivities.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <CalendarDays className="w-9 h-9 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-900">
            No hay actividades planificadas para {formatMonthLabel(monthKey)}
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Organiza las reuniones de Jóvenes, Grupos de Amigos, Red de Líderes y eventos especiales del mes.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
          >
            Planificar primera actividad
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {monthActivities.map((act) => {
            const isTerminal = act.status === 'Realizada' || act.status === 'Cancelada';
            const canEdit = !isTerminal || isAdminUser;
            return (
              <div
                key={act.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`font-semibold ${categoryTextColor(act.category)}`}>
                      {act.category}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      {formatDateShort(act.date)} {act.time && `· ${act.time}`}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`font-semibold ${
                        act.status === 'Realizada'
                          ? 'text-emerald-700'
                          : act.status === 'Cancelada'
                            ? 'text-red-700'
                            : act.status === 'Confirmada'
                              ? 'text-blue-800'
                              : 'text-amber-700'
                      }`}
                    >
                      {act.status}
                    </span>
                  </div>

                  <h4 className="font-display text-base font-semibold text-slate-900">
                    {act.title}
                  </h4>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Responsable: {act.responsibleLeader || 'Por definir'}
                    </span>
                    {act.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {act.location}
                      </span>
                    )}
                    <span className="tabular-nums">
                      {act.status === 'Realizada'
                        ? `Asistencia real: ${act.actualAttendance} (${act.leadersPresent} líd.)`
                        : `Meta asistencia: ${act.expectedAttendance}`}
                    </span>
                    {act.specialOffering > 0 && (
                      <span className="font-mono text-slate-800 tabular-nums">
                        Ofrenda especial: {formatCurrency(act.specialOffering, currency)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isTerminal && (
                    <button
                      type="button"
                      onClick={() => openClosingModal(act)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Registrar realización
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditModal(act)}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                      aria-label="Editar actividad"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {confirmDeleteId === act.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteActivity(act.id).catch(() => {});
                        setConfirmDeleteId(null);
                      }}
                      className="px-2 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
                    >
                      Confirmar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(act.id)}
                      className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                      aria-label="Eliminar actividad"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Activity Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {editingActivity ? 'Editar Actividad Mensual' : 'Planificar Actividad de Iglesia'}
              </h3>
              <button
                type="button"
                onClick={closeActivityModal}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Área / Ministerio *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ActivityCategory })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {ACTIVITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Estado de planificación
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as ActivityStatus })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {ACTIVITY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre de la actividad *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Ej. Noche de Jóvenes / Reunión Red de Líderes / Grupo de Amigos Zona Norte"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fecha *
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hora
                </label>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Líder responsable
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.responsibleLeader}
                  onChange={(e) =>
                    setForm({ ...form, responsibleLeader: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Nombre del líder o coordinador"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lugar / Sede
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Templo, Salón Jóvenes, Casa anfitriona..."
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Asistencia esperada
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.expectedAttendance === 0 ? '' : form.expectedAttendance}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      expectedAttendance: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Detalles y recursos necesarios
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Alabanza, refrigerio, materiales de estudio, etc."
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
                  onClick={closeActivityModal}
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
                    : editingActivity
                      ? 'Actualizar actividad'
                      : 'Guardar actividad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete / Record Execution Modal */}
      {closingActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Registrar Resultado de Actividad
              </h3>
              <button
                type="button"
                onClick={() => setClosingActivity(null)}
                aria-label="Cerrar"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitOutcome} className="mt-4 space-y-4">
              <p className="text-xs text-slate-600">
                <strong className="text-slate-900">{closingActivity.title}</strong> ·{' '}
                {formatDateShort(closingActivity.date)}
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resultado final
                </label>
                <select
                  value={outcomeStatus}
                  onChange={(e) => setOutcomeStatus(e.target.value as ActivityStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  <option value="Realizada">Realizada</option>
                  <option value="Cancelada">Cancelada</option>
                </select>
              </div>

              {outcomeStatus === 'Realizada' && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Asistentes
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={outcomeAttendance === 0 ? '' : outcomeAttendance}
                      onChange={(e) =>
                        setOutcomeAttendance(Math.max(0, Number(e.target.value) || 0))
                      }
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Líderes
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={outcomeLeaders === 0 ? '' : outcomeLeaders}
                      onChange={(e) =>
                        setOutcomeLeaders(Math.max(0, Number(e.target.value) || 0))
                      }
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ofrenda ({currency})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={outcomeOffering === 0 ? '' : outcomeOffering}
                      onChange={(e) =>
                        setOutcomeOffering(Math.max(0, Number(e.target.value) || 0))
                      }
                      placeholder="0.00"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resumen / Observaciones finales
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {outcomeError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {outcomeError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClosingActivity(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Cerrar actividad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity Detail Modal (clicked from Calendar) */}
      {detailActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <p className={`text-xs font-semibold ${categoryTextColor(detailActivity.category)}`}>
                  {detailActivity.category} · {detailActivity.status}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                  {detailActivity.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailActivity(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Fecha y hora</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatDateShort(detailActivity.date)} {detailActivity.time}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Responsable</span>
                <span className="font-medium text-slate-900">
                  {detailActivity.responsibleLeader || 'Por definir'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Lugar</span>
                <span className="font-medium text-slate-900">
                  {detailActivity.location || 'Templo Principal'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Asistencia / Líderes</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {detailActivity.status === 'Realizada'
                    ? `${detailActivity.actualAttendance} asist. (${detailActivity.leadersPresent} líd.)`
                    : `${detailActivity.expectedAttendance} esperados`}
                </span>
              </div>
              {detailActivity.specialOffering > 0 && (
                <div className="col-span-2">
                  <span className="text-slate-500 block">Ofrenda especial</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(detailActivity.specialOffering, currency)}
                  </span>
                </div>
              )}
              {detailActivity.notes && (
                <div className="col-span-2">
                  <span className="text-slate-500 block">Notas</span>
                  <p className="text-slate-800 mt-0.5">{detailActivity.notes}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
              {detailActivity.status !== 'Realizada' &&
                detailActivity.status !== 'Cancelada' && (
                  <button
                    type="button"
                    onClick={() => openClosingModal(detailActivity)}
                    className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                  >
                    Registrar realización
                  </button>
                )}
              {(detailActivity.status !== 'Realizada' &&
                detailActivity.status !== 'Cancelada') ||
              isAdminUser ? (
                <button
                  type="button"
                  onClick={() => openEditModal(detailActivity)}
                  className="px-3 py-1.5 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                >
                  Editar
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  const id = detailActivity.id;
                  setDetailActivity(null);
                  onDeleteActivity(id).catch(() => {});
                }}
                className="px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                Eliminar
              </button>
              <button
                type="button"
                onClick={() => setDetailActivity(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
