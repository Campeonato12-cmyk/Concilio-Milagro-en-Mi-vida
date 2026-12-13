import { Calendar, DollarSign, FileBarChart2, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AuthGate() {
  const { signInWithGoogle, signingIn, authError } = useAuth();

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col justify-between">
      <header className="w-full bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/FB_IMG_1796613049600_faf28be1.jpg"
              alt="Logo Concilio Milagro en Mi vida"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
              Concilio Milagro en Mi vida
            </span>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0B1426] hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {signingIn ? 'Conectando...' : 'Iniciar sesión'}
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-12 grid lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-semibold text-blue-900 mb-3">
            Panel Pastoral · Secretaría y Tesorería
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight mb-5 leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            Sistema Concilio Milagro en Mi vida
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
            Centraliza el registro de miembros nuevos, automatiza los recordatorios de seguimiento pastoral, controla la asistencia de líderes, ofrendas y diezmos de viernes y domingos, y organiza toda la agenda mensual.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="px-6 py-3 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {signingIn ? 'Abriendo Google...' : 'Entrar al Panel con Google'}
            </button>
            <span className="text-xs text-slate-500">
              Acceso privado y respaldado en tiempo real.
            </span>
          </div>

          {authError && (
            <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {authError}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#0B1426] text-slate-100 rounded-2xl p-7 flex flex-col justify-between gap-6 border border-slate-800">
          <div className="pb-4 border-b border-slate-800">
            <h2 className="font-display text-lg font-semibold text-white">
              Módulos del Dashboard
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Control operativo para pastores, red de líderes y secretaría.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-slate-800/80 text-amber-400 shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Visitantes y Recordatorios Automáticos
                </p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Primeras visitas, visitas posteriores y alertas a las 48h, 7 días y 14 días.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-slate-800/80 text-amber-400 shrink-0">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Cultos de Viernes y Domingos
                </p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Asistencia general, conteo de líderes presentes, ofrendas y diezmos.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-slate-800/80 text-amber-400 shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Agenda Mensual de Ministerios
                </p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Calendario para Jóvenes, Grupos de Amigos, Red de Líderes y eventos especiales.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-slate-800/80 text-amber-400 shrink-0">
                <FileBarChart2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Reportes Estadísticos Mensuales
                </p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Gráficas de cierre de mes, exportación CSV para Excel e impresión PDF.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-slate-200 bg-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-slate-500">
          <span>Concilio Milagro en Mi vida</span>
          <span>Sistema Concilio Milagro en Mi vida · Gestión Pastoral</span>
        </div>
      </footer>
    </div>
  );
}
