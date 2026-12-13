import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { AppView } from '../types/church';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  remindersCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Panel y Dashboard', icon: LayoutDashboard },
  { id: 'visitors', label: 'Visitantes y Seguimiento', icon: Users },
  { id: 'services', label: 'Cultos (Vie / Dom)', icon: BookOpenCheck },
  { id: 'activities', label: 'Agenda Mensual', icon: CalendarDays },
  { id: 'reports', label: 'Reportes Mensuales', icon: BarChart3 },
];

export function Sidebar({
  activeView,
  onSelectView,
  remindersCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user, profile, signOutUser, updateChurchSettings } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [churchInput, setChurchInput] = useState(
    profile?.churchName || 'Concilio Milagro en Mi vida',
  );
  const [currencyInput, setCurrencyInput] = useState(profile?.currencySymbol || '$');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const openSettings = () => {
    setChurchInput(profile?.churchName || 'Concilio Milagro en Mi vida');
    setCurrencyInput(profile?.currencySymbol || '$');
    setSettingsError(null);
    setSettingsOpen(true);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsError(null);
    try {
      await updateChurchSettings(churchInput, currencyInput);
      setSettingsOpen(false);
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : 'No se pudieron guardar los ajustes.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const churchTitle = profile?.churchName || 'Concilio Milagro en Mi vida';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0B1426] text-slate-100 border-r border-slate-800 w-[264px]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800 shrink-0 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/FB_IMG_1796613049600_faf28be1.jpg"
            alt="Logo Concilio Milagro en Mi vida"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-700 shrink-0"
          />
          <span
            className="font-display text-sm font-bold tracking-tight text-white leading-tight truncate"
            title={churchTitle}
          >
            {churchTitle}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-3 border-b border-slate-800/80">
        <p className="text-xs text-slate-400">Administración Pastoral</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-800/40 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'visitors' && remindersCount > 0 && (
                <span className="text-xs font-mono font-semibold text-amber-400 tabular-nums shrink-0">
                  {remindersCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2.5 shrink-0">
        <div className="px-2">
          <p className="text-xs font-semibold text-white truncate">
            {profile?.displayName || user?.displayName || 'Líder'}
          </p>
          <p className="text-xs text-slate-400 truncate">{user?.email}</p>
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={openSettings}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            Ajustes
          </button>
          <button
            type="button"
            onClick={() => {
              signOutUser().catch(() => {});
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-red-300 hover:bg-red-950/50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 no-print">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 text-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Configuración de Iglesia
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Cerrar"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nombre de la iglesia / concilio
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={churchInput}
                  onChange={(e) => setChurchInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="Concilio Milagro en Mi vida"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Símbolo de moneda (Ofrendas y Diezmos)
                </label>
                <input
                  type="text"
                  required
                  maxLength={8}
                  value={currencyInput}
                  onChange={(e) => setCurrencyInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  placeholder="$ / Q / S/ / €"
                />
              </div>
              {settingsError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {settingsError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {savingSettings ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
