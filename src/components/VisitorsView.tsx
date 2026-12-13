import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FollowupInput, VisitorInput } from '../hooks/useChurchData';
import {
  AGE_GROUPS,
  FIRST_SERVICE_TYPES,
  FOLLOWUP_TYPES,
  VISITOR_STATUSES,
  type Followup,
  type Visitor,
  type VisitorStatus,
} from '../types/church';
import {
  addDaysToDateStr,
  computeAutoReminders,
  copyTextSafe,
  formatDateShort,
  getTodayLocalStr,
} from '../utils/reminders';

interface VisitorsViewProps {
  visitors: Visitor[];
  followups: Followup[];
  loading: boolean;
  onAddVisitor: (input: VisitorInput) => Promise<void>;
  onUpdateVisitor: (id: string, input: VisitorInput) => Promise<void>;
  onDeleteVisitor: (id: string) => Promise<void>;
  onRecordFollowup: (input: FollowupInput) => Promise<void>;
  onDismissReminder: (visitorId: string, nextReminderDate?: string) => Promise<void>;
  selectedVisitor: Visitor | null;
  onSelectVisitor: (v: Visitor | null) => void;
  modalOpen: boolean;
  onSetModalOpen: (open: boolean) => void;
  createNonce: number;
  filterPreset: { tab: 'all' | 'reminders'; nonce: number };
}

type FilterTab = 'all' | 'reminders' | VisitorStatus;

const EMPTY_VISITOR_FORM: VisitorInput = {
  fullName: '',
  phone: '',
  email: '',
  ageGroup: 'Adulto',
  firstVisitDate: getTodayLocalStr(),
  firstServiceType: 'Culto de Domingo',
  invitedBy: '',
  assignedLeader: '',
  prayerRequest: '',
  status: 'Nuevo',
  nextReminderDate: addDaysToDateStr(getTodayLocalStr(), 2),
};

export function VisitorsView({
  visitors,
  followups,
  loading,
  onAddVisitor,
  onUpdateVisitor,
  onDeleteVisitor,
  onRecordFollowup,
  onDismissReminder,
  selectedVisitor,
  onSelectVisitor,
  modalOpen,
  onSetModalOpen,
  createNonce,
  filterPreset,
}: VisitorsViewProps) {
  const todayStr = getTodayLocalStr();
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [editingVisitor, setEditingVisitor] = useState<Visitor | null>(null);
  const [form, setForm] = useState<VisitorInput>(EMPTY_VISITOR_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Followup form state inside detail drawer
  const [followupDate, setFollowupDate] = useState(todayStr);
  const [followupType, setFollowupType] = useState<(typeof FOLLOWUP_TYPES)[number]>('Llamada');
  const [attendedService, setAttendedService] = useState(false);
  const [followupLeader, setFollowupLeader] = useState('');
  const [followupNotes, setFollowupNotes] = useState('');
  const [followupNextStatus, setFollowupNextStatus] = useState<VisitorStatus>('En Seguimiento');
  const [followupNextReminder, setFollowupNextReminder] = useState(
    addDaysToDateStr(todayStr, 5),
  );
  const [savingFollowup, setSavingFollowup] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);
  const [copiedDrawerMsg, setCopiedDrawerMsg] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (createNonce > 0) {
      setEditingVisitor(null);
      setFormError(null);
      setForm({
        ...EMPTY_VISITOR_FORM,
        firstVisitDate: getTodayLocalStr(),
        nextReminderDate: addDaysToDateStr(getTodayLocalStr(), 2),
      });
    }
  }, [createNonce]);

  useEffect(() => {
    if (filterPreset.nonce > 0) {
      setFilterTab(filterPreset.tab);
    }
  }, [filterPreset]);

  const reminders = useMemo(
    () => computeAutoReminders(visitors, followups, todayStr),
    [visitors, followups, todayStr],
  );
  const reminderMap = useMemo(
    () => new Map(reminders.map((r) => [r.visitor.id, r])),
    [reminders],
  );

  const filteredVisitors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visitors.filter((v) => {
      if (filterTab === 'reminders' && !reminderMap.has(v.id)) return false;
      if (
        filterTab !== 'all' &&
        filterTab !== 'reminders' &&
        v.status !== filterTab
      ) {
        return false;
      }
      if (!q) return true;
      return (
        v.fullName.toLowerCase().includes(q) ||
        v.phone.toLowerCase().includes(q) ||
        v.assignedLeader.toLowerCase().includes(q) ||
        v.invitedBy.toLowerCase().includes(q)
      );
    });
  }, [visitors, filterTab, search, reminderMap]);

  const openCreateModal = () => {
    setEditingVisitor(null);
    setFormError(null);
    setForm({
      ...EMPTY_VISITOR_FORM,
      firstVisitDate: getTodayLocalStr(),
      nextReminderDate: addDaysToDateStr(getTodayLocalStr(), 2),
    });
    onSetModalOpen(true);
  };

  const openEditModal = (v: Visitor) => {
    setEditingVisitor(v);
    setFormError(null);
    setForm({
      fullName: v.fullName,
      phone: v.phone,
      email: v.email,
      ageGroup: v.ageGroup,
      firstVisitDate: v.firstVisitDate,
      firstServiceType: v.firstServiceType,
      invitedBy: v.invitedBy,
      assignedLeader: v.assignedLeader,
      prayerRequest: v.prayerRequest,
      status: v.status,
      nextReminderDate: v.nextReminderDate,
    });
    onSetModalOpen(true);
  };

  const closeVisitorModal = () => {
    setEditingVisitor(null);
    setFormError(null);
    onSetModalOpen(false);
  };

  const handleSubmitVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingVisitor) {
        await onUpdateVisitor(editingVisitor.id, form);
      } else {
        await onAddVisitor(form);
      }
      setEditingVisitor(null);
      onSetModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el visitante.');
    } finally {
      setSaving(false);
    }
  };

  const openDrawer = (v: Visitor) => {
    onSelectVisitor(v);
    setFollowupError(null);
    setFollowupDate(getTodayLocalStr());
    setFollowupType('Llamada');
    setAttendedService(false);
    setFollowupLeader(v.assignedLeader || '');
    setFollowupNotes('');
    setFollowupNextStatus(v.status === 'Nuevo' ? 'En Seguimiento' : v.status);
    setFollowupNextReminder(addDaysToDateStr(getTodayLocalStr(), 5));
  };

  const activeVisitor = selectedVisitor
    ? visitors.find((v) => v.id === selectedVisitor.id) || selectedVisitor
    : null;
  const activeVisitorFollowups = activeVisitor
    ? followups
        .filter((f) => f.visitorId === activeVisitor.id)
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const handleSubmitFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVisitor) return;
    setSavingFollowup(true);
    setFollowupError(null);
    try {
      await onRecordFollowup({
        visitor: activeVisitor,
        date: followupDate,
        type: followupType,
        attendedService,
        leaderName: followupLeader,
        notes: followupNotes,
        newStatus: followupNextStatus,
        nextReminderDate: followupNextStatus === 'Consolidado' ? '' : followupNextReminder,
      });
      setFollowupNotes('');
    } catch (err) {
      setFollowupError(
        err instanceof Error ? err.message : 'No se pudo registrar el seguimiento.',
      );
    } finally {
      setSavingFollowup(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Visitantes por Primera Vez y Seguimiento
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Control de consolidación, visitas posteriores y recordatorios automáticos de contacto.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Registrar visitante
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: `Todos (${visitors.length})` },
              { id: 'reminders', label: `Recordatorios (${reminders.length})` },
              { id: 'Nuevo', label: 'Nuevos' },
              { id: 'En Seguimiento', label: 'En Seguimiento' },
              { id: 'Consolidado', label: 'Consolidados' },
            ] as { id: FilterTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nombre, teléfono o líder..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>
      </div>

      {/* Visitors Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredVisitors.length === 0 ? (
          <div className="p-10 text-center">
            <UserCheck className="w-9 h-9 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900">
              {visitors.length === 0
                ? 'Aún no hay visitantes registrados'
                : 'No hay resultados para este filtro'}
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              {visitors.length === 0
                ? 'Registra a las personas que llegan por primera vez para activar el seguimiento automático.'
                : 'Prueba cambiando la búsqueda o la pestaña seleccionada.'}
            </p>
            {visitors.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
              >
                Registrar primer visitante
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Visitante</th>
                  <th className="py-3 px-4">Primera Visita</th>
                  <th className="py-3 px-4">Líder Asignado</th>
                  <th className="py-3 px-4">Estado y Alerta</th>
                  <th className="py-3 px-4 text-right">Visitas</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredVisitors.map((v) => {
                  const reminder = reminderMap.get(v.id);
                  return (
                    <tr
                      key={v.id}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      onClick={() => openDrawer(v)}
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{v.fullName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {v.phone || 'Sin teléfono'} · {v.ageGroup}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-900 tabular-nums">
                          {formatDateShort(v.firstVisitDate)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{v.firstServiceType}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {v.assignedLeader || <span className="text-slate-400">Sin asignar</span>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span
                            className={`text-xs font-semibold ${
                              v.status === 'Consolidado'
                                ? 'text-emerald-700'
                                : v.status === 'En Seguimiento'
                                  ? 'text-blue-800'
                                  : v.status === 'Inactivo'
                                    ? 'text-slate-500'
                                    : 'text-slate-900'
                            }`}
                          >
                            {v.status}
                          </span>
                          {reminder && (
                            <span
                              className={`inline-flex items-center gap-1 text-xs ${
                                reminder.priority === 'urgent'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {reminder.priority === 'urgent' ? (
                                <AlertCircle className="w-3 h-3 shrink-0" />
                              ) : (
                                <Clock className="w-3 h-3 shrink-0" />
                              )}
                              {reminder.reason}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {v.visitsCount}
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDrawer(v)}
                            className="px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50 rounded-md cursor-pointer"
                          >
                            Seguimiento
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            aria-label="Editar visitante"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === v.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteVisitor(v.id).catch(() => {});
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(v.id)}
                              aria-label="Eliminar visitante"
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Visitor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {editingVisitor ? 'Editar Visitante' : 'Registrar Visitante por Primera Vez'}
              </h3>
              <button
                type="button"
                onClick={closeVisitorModal}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitVisitor} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Ej. María Fernanda López"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="tel"
                  maxLength={40}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="+52 55 1234 5678"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Correo electrónico (opcional)
                </label>
                <input
                  type="email"
                  maxLength={120}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="correo@ejemplo.com"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fecha de primera visita *
                </label>
                <input
                  type="date"
                  required
                  value={form.firstVisitDate}
                  onChange={(e) => setForm({ ...form, firstVisitDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reunión en que llegó
                </label>
                <select
                  value={form.firstServiceType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      firstServiceType: e.target.value as VisitorInput['firstServiceType'],
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {FIRST_SERVICE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Grupo de edad
                </label>
                <select
                  value={form.ageGroup}
                  onChange={(e) =>
                    setForm({ ...form, ageGroup: e.target.value as VisitorInput['ageGroup'] })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {AGE_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Estado actual
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as VisitorStatus })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {VISITOR_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Invitado por
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.invitedBy}
                  onChange={(e) => setForm({ ...form, invitedBy: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Nombre del miembro o redes"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Líder asignado para seguimiento
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.assignedLeader}
                  onChange={(e) => setForm({ ...form, assignedLeader: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Nombre del líder"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Próximo recordatorio automático
                </label>
                <input
                  type="date"
                  value={form.nextReminderDate}
                  onChange={(e) => setForm({ ...form, nextReminderDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Motivo de oración / notas pastorales
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.prayerRequest}
                  onChange={(e) => setForm({ ...form, prayerRequest: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Peticiones de oración, familia, intereses de grupo de amigos o jóvenes..."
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
                  onClick={closeVisitorModal}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {saving
                    ? 'Guardando...'
                    : editingVisitor
                      ? 'Actualizar visitante'
                      : 'Guardar visitante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Visitor Detail & Follow-up Drawer */}
      {activeVisitor && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="bg-white border-l border-slate-200 w-full max-w-xl h-full overflow-y-auto flex flex-col">
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {activeVisitor.fullName}
                </h3>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {activeVisitor.status} · {activeVisitor.visitsCount} visita(s) · Primera visita:{' '}
                  {formatDateShort(activeVisitor.firstVisitDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectVisitor(null)}
                aria-label="Cerrar"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Contact & Pastoral Info */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-4 text-sm text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {activeVisitor.phone || 'Sin teléfono'}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>{activeVisitor.ageGroup}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const msg = `¡Hola ${activeVisitor.fullName.split(' ')[0]}! Te saludamos de Concilio Milagro en Mi vida. Queremos saber cómo estás e invitarte a nuestra próxima reunión.`;
                        const ok = await copyTextSafe(msg);
                        if (ok) {
                          setCopiedDrawerMsg(true);
                          setTimeout(() => setCopiedDrawerMsg(false), 2000);
                        }
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      {copiedDrawerMsg ? 'Copiado' : 'Copiar invitación'}
                    </button>
                    {activeVisitor.phone && (
                      <a
                        href={`https://wa.me/${activeVisitor.phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                          `¡Hola ${activeVisitor.fullName.split(' ')[0]}! Te saludamos de Concilio Milagro en Mi vida. Queremos saber cómo estás e invitarte a nuestra próxima reunión.`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">Líder asignado</span>
                    <span className="font-medium text-slate-900">
                      {activeVisitor.assignedLeader || 'Sin asignar'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Invitado por</span>
                    <span className="font-medium text-slate-900">
                      {activeVisitor.invitedBy || 'Llegó por cuenta propia'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Última visita</span>
                    <span className="font-medium text-slate-900 tabular-nums">
                      {formatDateShort(activeVisitor.lastVisitDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Próximo recordatorio</span>
                    <span className="font-medium text-slate-900 tabular-nums">
                      {activeVisitor.nextReminderDate
                        ? formatDateShort(activeVisitor.nextReminderDate)
                        : 'Automático según asistencia'}
                    </span>
                  </div>
                </div>

                {activeVisitor.prayerRequest && (
                  <div className="pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-500 block mb-0.5">
                      Petición de oración / Notas
                    </span>
                    <p className="text-slate-800 leading-relaxed">
                      {activeVisitor.prayerRequest}
                    </p>
                  </div>
                )}

                {reminderMap.has(activeVisitor.id) && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-amber-800">
                      Alerta activa: {reminderMap.get(activeVisitor.id)?.reason}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onDismissReminder(
                          activeVisitor.id,
                          addDaysToDateStr(todayStr, 3),
                        ).catch(() => {});
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Posponer 3 días
                    </button>
                  </div>
                )}
              </div>

              {/* Register New Follow-up / Subsequent Visit */}
              <form
                onSubmit={handleSubmitFollowup}
                className="border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Registrar Visita Posterior o Contacto
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      required
                      value={followupDate}
                      onChange={(e) => setFollowupDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tipo de seguimiento
                    </label>
                    <select
                      value={followupType}
                      onChange={(e) => {
                        const val = e.target.value as (typeof FOLLOWUP_TYPES)[number];
                        setFollowupType(val);
                        if (
                          val.startsWith('Visita Posterior') ||
                          val === 'Grupo de Amigos' ||
                          val === 'Jóvenes'
                        ) {
                          setAttendedService(true);
                        }
                      }}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {FOLLOWUP_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer select-none py-1">
                  <input
                    type="checkbox"
                    checked={attendedService}
                    onChange={(e) => setAttendedService(e.target.checked)}
                    className="rounded border-slate-300 text-blue-800 focus:ring-blue-700"
                  />
                  Asistió presencialmente a la iglesia / reunión (suma +1 al contador de visitas)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Líder que contactó
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={followupLeader}
                      onChange={(e) => setFollowupLeader(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                      placeholder="Nombre"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Actualizar estado
                    </label>
                    <select
                      value={followupNextStatus}
                      onChange={(e) =>
                        setFollowupNextStatus(e.target.value as VisitorStatus)
                      }
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {VISITOR_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Próximo recordatorio
                    </label>
                    <input
                      type="date"
                      value={followupNextReminder}
                      onChange={(e) => setFollowupNextReminder(e.target.value)}
                      disabled={followupNextStatus === 'Consolidado'}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Notas del seguimiento
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={followupNotes}
                    onChange={(e) => setFollowupNotes(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    placeholder="¿Cómo le fue? ¿Confirmó asistencia para el viernes o domingo?"
                  />
                </div>

                {followupError && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {followupError}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingFollowup}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {savingFollowup ? 'Registrando...' : 'Guardar seguimiento'}
                  </button>
                </div>
              </form>

              {/* History */}
              <div>
                <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
                  Historial de Visitas Posteriores y Contactos ({activeVisitorFollowups.length})
                </h4>
                {activeVisitorFollowups.length === 0 ? (
                  <p className="text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg p-4 text-center">
                    Todavía no hay contactos posteriores registrados para este visitante.
                  </p>
                ) : (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {activeVisitorFollowups.map((f) => (
                      <div key={f.id} className="p-3.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{f.type}</span>
                          <span className="text-slate-500 tabular-nums">
                            {formatDateShort(f.date)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600">
                          {f.attendedService && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              Asistió
                            </span>
                          )}
                          {f.leaderName && <span>Líder: {f.leaderName}</span>}
                        </div>
                        {f.notes && <p className="text-slate-700 pt-0.5">{f.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
