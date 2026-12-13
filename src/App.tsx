import { AlertTriangle, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { ActivitiesView } from './components/ActivitiesView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReportsView } from './components/ReportsView';
import { ServicesView } from './components/ServicesView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { VisitorsView } from './components/VisitorsView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useChurchData } from './hooks/useChurchData';
import type { AppView, Visitor } from './types/church';
import { computeAutoReminders } from './utils/reminders';

function AppShell() {
  const { user, authReady } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal & drawer triggers coordinated across views
  const [visitorModalOpen, setVisitorModalOpen] = useState(false);
  const [visitorCreateNonce, setVisitorCreateNonce] = useState(0);
  const [visitorFilterNonce, setVisitorFilterNonce] = useState<{
    tab: 'all' | 'reminders';
    nonce: number;
  }>({ tab: 'all', nonce: 0 });

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceCreateNonce, setServiceCreateNonce] = useState(0);

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityCreateNonce, setActivityCreateNonce] = useState(0);

  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const churchData = useChurchData(authReady, user?.uid);

  const remindersCount = useMemo(
    () => computeAutoReminders(churchData.visitors, churchData.followups).length,
    [churchData.visitors, churchData.followups],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">
          Cargando Concilio Milagro en Mi vida...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const primaryActionLabelMap: Record<AppView, string> = {
    dashboard: 'Nuevo Visitante',
    visitors: 'Registrar Visitante',
    services: 'Registrar Culto',
    activities: 'Planificar Actividad',
    reports: 'Imprimir Reporte',
  };

  const openNewVisitor = () => {
    setActiveView('visitors');
    setVisitorCreateNonce((n) => n + 1);
    setVisitorModalOpen(true);
  };

  const openNewService = () => {
    setActiveView('services');
    setServiceCreateNonce((n) => n + 1);
    setServiceModalOpen(true);
  };

  const openNewActivity = () => {
    setActiveView('activities');
    setActivityCreateNonce((n) => n + 1);
    setActivityModalOpen(true);
  };

  const handlePrimaryAction = () => {
    if (activeView === 'dashboard' || activeView === 'visitors') {
      openNewVisitor();
    } else if (activeView === 'services') {
      openNewService();
    } else if (activeView === 'activities') {
      openNewActivity();
    } else if (activeView === 'reports') {
      try {
        window.print();
      } catch {
        setActionError('El navegador bloqueó la impresión directa; usa Descargar CSV.');
      }
    }
  };

  const runSafe = async (fn: () => Promise<void>) => {
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al procesar la acción.';
      setActionError(msg);
      throw err;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        remindersCount={remindersCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={handlePrimaryAction}
          primaryActionLabel={primaryActionLabelMap[activeView]}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {actionError && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm no-print">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="truncate">{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="p-1 text-red-700 hover:bg-red-100 rounded cursor-pointer"
                aria-label="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              visitors={churchData.visitors}
              followups={churchData.followups}
              services={churchData.services}
              activities={churchData.activities}
              loading={churchData.loading}
              onNavigate={setActiveView}
              onOpenReminders={() => {
                setVisitorFilterNonce((prev) => ({
                  tab: 'reminders',
                  nonce: prev.nonce + 1,
                }));
                setActiveView('visitors');
              }}
              onOpenVisitorDetail={(v) => {
                setSelectedVisitor(v);
                setActiveView('visitors');
              }}
              onDismissReminder={async (id) => {
                await runSafe(() => churchData.dismissVisitorReminder(id));
              }}
              onOpenNewVisitor={openNewVisitor}
              onOpenNewService={openNewService}
              onOpenNewActivity={openNewActivity}
            />
          )}

          {activeView === 'visitors' && (
            <VisitorsView
              visitors={churchData.visitors}
              followups={churchData.followups}
              loading={churchData.loading}
              onAddVisitor={(input) => runSafe(() => churchData.addVisitor(input))}
              onUpdateVisitor={(id, input) =>
                runSafe(() => churchData.updateVisitor(id, input))
              }
              onDeleteVisitor={(id) =>
                runSafe(async () => {
                  await churchData.deleteVisitor(id);
                  if (selectedVisitor?.id === id) setSelectedVisitor(null);
                })
              }
              onRecordFollowup={(input) => runSafe(() => churchData.recordFollowup(input))}
              onDismissReminder={(id, date) =>
                runSafe(() => churchData.dismissVisitorReminder(id, date))
              }
              selectedVisitor={selectedVisitor}
              onSelectVisitor={setSelectedVisitor}
              modalOpen={visitorModalOpen}
              onSetModalOpen={setVisitorModalOpen}
              createNonce={visitorCreateNonce}
              filterPreset={visitorFilterNonce}
            />
          )}

          {activeView === 'services' && (
            <ServicesView
              services={churchData.services}
              loading={churchData.loading}
              onAddService={(input) => runSafe(() => churchData.addService(input))}
              onUpdateService={(id, input) =>
                runSafe(() => churchData.updateService(id, input))
              }
              onDeleteService={(id) => runSafe(() => churchData.deleteService(id))}
              modalOpen={serviceModalOpen}
              onSetModalOpen={setServiceModalOpen}
              createNonce={serviceCreateNonce}
            />
          )}

          {activeView === 'activities' && (
            <ActivitiesView
              activities={churchData.activities}
              services={churchData.services}
              loading={churchData.loading}
              onAddActivity={(input) => runSafe(() => churchData.addActivity(input))}
              onUpdateActivity={(id, input) =>
                runSafe(() => churchData.updateActivity(id, input))
              }
              onCompleteActivity={(id, st, att, lid, off, notes) =>
                runSafe(() =>
                  churchData.completeActivity(id, st, att, lid, off, notes),
                )
              }
              onDeleteActivity={(id) => runSafe(() => churchData.deleteActivity(id))}
              onNavigateToServices={() => setActiveView('services')}
              modalOpen={activityModalOpen}
              onSetModalOpen={setActivityModalOpen}
              createNonce={activityCreateNonce}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView
              visitors={churchData.visitors}
              followups={churchData.followups}
              services={churchData.services}
              activities={churchData.activities}
              loading={churchData.loading}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
