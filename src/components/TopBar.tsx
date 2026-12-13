import { Menu, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { AppView } from '../types/church';

interface TopBarProps {
  activeView: AppView;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
}

const VIEW_LABELS: Record<AppView, string> = {
  dashboard: 'Panel y Dashboard',
  visitors: 'Visitantes y Seguimiento',
  services: 'Cultos (Viernes y Domingos)',
  activities: 'Agenda Mensual',
  reports: 'Reportes Estadísticos',
};

export function TopBar({
  activeView,
  onOpenMobileMenu,
  onPrimaryAction,
  primaryActionLabel,
}: TopBarProps) {
  const { profile } = useAuth();
  const churchName = profile?.churchName || 'Concilio Milagro en Mi vida';

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 font-medium truncate">
            {churchName}
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
            {VIEW_LABELS[activeView]}
          </h1>
        </div>
      </div>

      <button
        type="button"
        onClick={onPrimaryAction}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{primaryActionLabel}</span>
      </button>
    </header>
  );
}
