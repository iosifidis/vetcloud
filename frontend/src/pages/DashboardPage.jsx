import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppointments, useDashboard } from '../hooks';
import { alertsAPI } from '../api';
import { Badge, Button, Card } from '../components/ui';

const formatTime = (iso) => {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const isToday = (iso) => {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { stats, nextAppointment, loading, error } = useDashboard();
  const { appointments } = useAppointments();
  const [activeAlerts, setActiveAlerts] = useState([]);

  useEffect(() => {
    let mounted = true;
    alertsAPI
      .listActive()
      .then((res) => {
        if (mounted && Array.isArray(res.data)) {
          setActiveAlerts(res.data);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const todayAppointments = useMemo(
    () =>
      appointments
        .filter((a) => isToday(a.startTime))
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
        .slice(0, 5),
    [appointments]
  );

  const todayLabel = new Date().toLocaleDateString('el-GR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const statTiles = [
    {
      label: 'Σημερινά Ραντεβού',
      value: stats?.todayAppointments ?? 0,
      sub: stats ? `${stats.todayCompleted ?? 0} ολοκλ. · ${stats.todayScheduled ?? 0} εκκρεμή` : null,
      accent: 'text-[#0F766E] dark:text-[#14B8A6]',
    },
    {
      label: 'Ραντεβού Εβδομάδας',
      value: stats?.weekAppointments ?? 0,
      sub: null,
      accent: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Ενεργοί Ασθενείς',
      value: stats?.totalPatients ?? 0,
      sub: stats ? `${stats.dogsCount ?? 0} σκύλοι · ${stats.catsCount ?? 0} γάτες` : null,
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Συνολικοί Πελάτες',
      value: stats?.totalClients ?? 0,
      sub: stats ? `${stats.strayCaretakersCount ?? 0} φροντιστές αδέσποτων` : null,
      accent: 'text-slate-900 dark:text-white',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Πίνακας Ελέγχου{user?.firstName ? ` · ${user.firstName}` : ''}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
            {todayLabel}
          </p>
        </div>

        <Button pill onClick={() => navigate('/appointments')} className="w-full sm:w-auto">
          + Νέο Ραντεβού
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {statTiles.map((tile) => (
          <Card key={tile.label} className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              {tile.label}
            </span>
            <span className={`text-2xl md:text-3xl font-bold font-mono tabular-nums block ${tile.accent}`}>
              {loading ? '—' : tile.value}
            </span>
            {tile.sub && (
              <span className="text-xs text-slate-500 dark:text-slate-400 block tabular-nums">
                {tile.sub}
              </span>
            )}
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Next Appointment & Today's Upcoming */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Επόμενο Ραντεβού
              </h2>
              <Link
                to="/appointments"
                className="text-sm font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline"
              >
                Προβολή Ημερολογίου →
              </Link>
            </div>

            {nextAppointment ? (
              <div className="p-4 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono tabular-nums font-bold text-[#0F766E] dark:text-[#14B8A6]">
                      {formatTime(nextAppointment.startTime)}
                    </span>
                    <Badge variant="primary">{nextAppointment.type || 'EXAM'}</Badge>
                  </div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    {nextAppointment.patientName}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {nextAppointment.clientFirstName} {nextAppointment.clientLastName}
                    {nextAppointment.reason ? ` · ${nextAppointment.reason}` : ''}
                  </div>
                </div>

                <Link
                  to={`/patients/${nextAppointment.patientId}`}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white dark:bg-[#14B8A6] dark:text-slate-950 text-sm font-semibold transition-colors"
                >
                  Καρτέλα
                </Link>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Δεν υπάρχει προγραμματισμένο επόμενο ραντεβού.
              </p>
            )}

            {todayAppointments.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Σημερινή Ατζέντα
                </h3>
                {todayAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-mono tabular-nums font-semibold text-[#0F766E] dark:text-[#14B8A6] mr-2">
                        {formatTime(appt.startTime)}
                      </span>
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {appt.patientName}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                        {appt.clientFirstName} {appt.clientLastName}
                      </span>
                    </div>
                    <Link
                      to={`/patients/${appt.patientId}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      Καρτέλα
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Critical Alerts & Quick Actions */}
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Κρίσιμες Ειδοποιήσεις
            </h2>
            {activeAlerts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Δεν υπάρχουν ενεργές ειδοποιήσεις.
              </p>
            ) : (
              <div className="space-y-2">
                {activeAlerts.slice(0, 5).map((alert) => (
                  <Link
                    key={alert.id}
                    to={`/patients/${alert.patientId}`}
                    className="block p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/80 dark:bg-[#450A0A]/60 hover:bg-red-100/80 dark:hover:bg-[#450A0A] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-red-800 dark:text-red-200">
                        {alert.patientName}
                      </span>
                      <Badge variant="coral">{alert.severity}</Badge>
                    </div>
                    <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                      {alert.alertType}: {alert.description}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3 h-fit">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Γρήγορες Ενέργειες
            </h2>
            <div className="space-y-2.5">
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => navigate('/appointments')}
              >
                Ημερολόγιο Ραντεβού
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => navigate('/clients')}
              >
                Πελάτες & Ιδιοκτήτες
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => navigate('/patients')}
              >
                Αναζήτηση Ασθενών
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
