import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { clientsAPI, patientsAPI, usersAPI } from '../api';
import { useAppointments } from '../hooks';
import ClientSearchDropdown from '../components/appointments/ClientSearchDropdown';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const TYPE_META = {
  EXAM: { label: 'Εξέταση', variant: 'primary', color: '#0F766E' },
  VACCINATION: { label: 'Εμβολιασμός', variant: 'sage', color: '#10B981' },
  SURGERY: { label: 'Χειρουργείο', variant: 'coral', color: '#EF4444' },
  GROOMING: { label: 'Καλλωπισμός', variant: 'amber', color: '#F59E0B' },
  CHECKUP: { label: 'Έλεγχος', variant: 'neutral', color: '#64748B' },
  EMERGENCY: { label: 'Επείγον', variant: 'coral', color: '#DC2626' },
};

const STATUS_META = {
  SCHEDULED: { label: 'Προγραμματισμένο', variant: 'primary' },
  CONFIRMED: { label: 'Επιβεβαιωμένο', variant: 'primary' },
  CHECKED_IN: { label: 'Άφιξη', variant: 'amber' },
  IN_PROGRESS: { label: 'Σε εξέλιξη', variant: 'amber' },
  COMPLETED: { label: 'Ολοκληρώθηκε', variant: 'sage' },
  CANCELLED: { label: 'Ακυρώθηκε', variant: 'coral' },
  NO_SHOW: { label: 'Απουσία', variant: 'neutral' },
};

const GREEK_WEEKDAYS_SHORT = ['Κυ', 'Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα'];

const toDateKey = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const toDateTimeLocal = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatTime = (iso) => {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const getWeekDays = (anchorDate) => {
  const d = new Date(anchorDate);
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, i) => {
    const item = new Date(monday);
    item.setDate(monday.getDate() + i);
    return item;
  });
};

const EMPTY_FORM = {
  clientId: '',
  patientId: '',
  vetId: '',
  startTime: '',
  endTime: '',
  type: 'EXAM',
  status: 'SCHEDULED',
  reason: '',
  notes: '',
};

const AppointmentsPage = () => {
  const calendarRef = useRef(null);
  const {
    appointments,
    loading,
    error,
    createAppointment,
    updateAppointment,
    deleteAppointment,
  } = useAppointments();

  const [clients, setClients] = useState([]);
  const [vets, setVets] = useState([]);
  const [clientPatients, setClientPatients] = useState([]);

  // Mobile/Tablet 7-day strip state
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));

  // Desktop FullCalendar view state
  const [calendarView, setCalendarView] = useState('timeGridWeek');

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Quick status change modal
  const [statusTarget, setStatusTarget] = useState(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([clientsAPI.list(), usersAPI.listVets()])
      .then(([clientsRes, vetsRes]) => {
        if (!mounted) return;
        setClients(Array.isArray(clientsRes.data) ? clientsRes.data : []);
        setVets(Array.isArray(vetsRes.data) ? vetsRes.data : []);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const loadPatientsForClient = useCallback(async (clientId) => {
    if (!clientId) {
      setClientPatients([]);
      return;
    }
    try {
      const res = await patientsAPI.listByOwner(clientId);
      setClientPatients(Array.isArray(res.data) ? res.data : []);
    } catch {
      setClientPatients([]);
    }
  }, []);

  const weekDays = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);

  const appointmentsByDay = useMemo(() => {
    const map = {};
    appointments.forEach((appt) => {
      const key = toDateKey(appt.startTime);
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(appt);
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    );
    return map;
  }, [appointments]);

  const selectedDayAppointments = useMemo(
    () => appointmentsByDay[selectedDateKey] || [],
    [appointmentsByDay, selectedDateKey]
  );

  const calendarEvents = useMemo(
    () =>
      appointments.map((appt) => {
        const meta = TYPE_META[appt.type] || TYPE_META.EXAM;
        return {
          id: String(appt.id),
          title: `${appt.patientName || 'Ασθενής'} · ${appt.clientFirstName || ''} ${appt.clientLastName || ''}`.trim(),
          start: appt.startTime,
          end: appt.endTime,
          backgroundColor: meta.color,
          borderColor: meta.color,
          extendedProps: appt,
        };
      }),
    [appointments]
  );

  const handleViewChange = (view) => {
    setCalendarView(view);
    const api = calendarRef.current?.getApi();
    if (api) {
      api.changeView(view);
    }
  };

  const shiftWeek = (deltaDays) => {
    const next = new Date(weekAnchor);
    next.setDate(next.getDate() + deltaDays);
    setWeekAnchor(next);
    setSelectedDateKey(toDateKey(next));
  };

  const openCreateModal = (initialDate = null) => {
    const start = initialDate ? new Date(initialDate) : new Date();
    if (!initialDate) {
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() + 1);
    }
    const end = new Date(start.getTime() + 30 * 60 * 1000);

    setEditingAppt(null);
    setSelectedClient(null);
    setClientPatients([]);
    setModalError('');
    setFormData({
      ...EMPTY_FORM,
      startTime: toDateTimeLocal(start),
      endTime: toDateTimeLocal(end),
    });
    setIsModalOpen(true);
  };

  const openEditModal = async (appt) => {
    setEditingAppt(appt);
    setModalError('');
    const matchedClient = clients.find((c) => c.id === appt.clientId) || {
      id: appt.clientId,
      firstName: appt.clientFirstName || '',
      lastName: appt.clientLastName || '',
      phone: appt.clientPhone || '',
    };
    setSelectedClient(matchedClient);
    await loadPatientsForClient(appt.clientId);
    setFormData({
      clientId: appt.clientId || '',
      patientId: appt.patientId || '',
      vetId: appt.vetId || '',
      startTime: toDateTimeLocal(appt.startTime),
      endTime: toDateTimeLocal(appt.endTime),
      type: appt.type || 'EXAM',
      status: appt.status || 'SCHEDULED',
      reason: appt.reason || '',
      notes: appt.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleClientSelect = (client) => {
    setSelectedClient(client);
    if (client) {
      setFormData((prev) => ({ ...prev, clientId: client.id, patientId: '' }));
      loadPatientsForClient(client.id);
    } else {
      setFormData((prev) => ({ ...prev, clientId: '', patientId: '' }));
      setClientPatients([]);
    }
  };

  const handleSaveAppointment = async (e) => {
    e.preventDefault();
    if (!formData.clientId || !formData.patientId || !formData.startTime) {
      setModalError('Επιλέξτε πελάτη, ασθενή και ώρα έναρξης.');
      return;
    }

    setSaving(true);
    setModalError('');
    try {
      const payload = {
        clientId: Number(formData.clientId),
        patientId: Number(formData.patientId),
        vetId: formData.vetId ? Number(formData.vetId) : null,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: formData.endTime
          ? new Date(formData.endTime).toISOString()
          : new Date(new Date(formData.startTime).getTime() + 30 * 60 * 1000).toISOString(),
        type: formData.type,
        status: formData.status,
        reason: formData.reason,
        notes: formData.notes,
      };

      if (editingAppt) {
        await updateAppointment(editingAppt.id, payload);
      } else {
        await createAppointment(payload);
      }
      setIsModalOpen(false);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία αποθήκευσης ραντεβού.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (appt, newStatus) => {
    await updateAppointment(appt.id, {
      clientId: appt.clientId,
      patientId: appt.patientId,
      vetId: appt.vetId || null,
      startTime: appt.startTime,
      endTime: appt.endTime,
      type: appt.type,
      status: newStatus,
      reason: appt.reason || '',
      notes: appt.notes || '',
    });
    setStatusTarget(null);
  };

  const handleDelete = async (id) => {
    await deleteAppointment(id);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Ημερολόγιο Ραντεβού
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Προγραμματισμός επισκέψεων και ημερήσια κλινική ατζέντα
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Desktop view switcher */}
          <div className="hidden lg:inline-flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700">
            {[
              { id: 'timeGridDay', label: 'Ημέρα' },
              { id: 'timeGridWeek', label: 'Εβδομάδα' },
              { id: 'dayGridMonth', label: 'Μήνας' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleViewChange(v.id)}
                className={`min-h-[44px] px-4 rounded-full text-sm font-semibold transition-colors ${
                  calendarView === v.id
                    ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <Button pill onClick={() => openCreateModal()} className="w-full sm:w-auto">
            + Νέο Ραντεβού
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Mobile & Tablet (< lg): 7-Day Strip + Agenda Cards */}
      <div className="lg:hidden space-y-4">
        <Card className="p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              size="icon"
              variant="secondary"
              aria-label="Προηγούμενη εβδομάδα"
              onClick={() => shiftWeek(-7)}
            >
              ‹
            </Button>
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              {new Date(selectedDateKey).toLocaleDateString('el-GR', {
                weekday: 'long',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })}
            </span>
            <Button
              size="icon"
              variant="secondary"
              aria-label="Επόμενη εβδομάδα"
              onClick={() => shiftWeek(7)}
            >
              ›
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((day) => {
              const key = toDateKey(day);
              const isSelected = key === selectedDateKey;
              const hasAppts = (appointmentsByDay[key] || []).length > 0;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDateKey(key)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center justify-center min-h-[60px] rounded-xl text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-[11px] opacity-80">
                    {GREEK_WEEKDAYS_SHORT[day.getDay()]}
                  </span>
                  <span className="text-sm font-mono tabular-nums mt-0.5">{day.getDate()}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-1 ${
                      hasAppts
                        ? isSelected
                          ? 'bg-white dark:bg-slate-950'
                          : 'bg-[#0F766E] dark:bg-[#14B8A6]'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </Card>

        {loading ? (
          <Card className="text-center py-10 text-slate-500 dark:text-slate-400">
            Φόρτωση ραντεβού...
          </Card>
        ) : selectedDayAppointments.length === 0 ? (
          <Card className="text-center py-10 text-slate-500 dark:text-slate-400">
            Δεν υπάρχουν ραντεβού για αυτή την ημέρα.
          </Card>
        ) : (
          <div className="space-y-3">
            {selectedDayAppointments.map((appt) => {
              const typeMeta = TYPE_META[appt.type] || TYPE_META.EXAM;
              const statusMeta = STATUS_META[appt.status] || STATUS_META.SCHEDULED;

              return (
                <Card key={appt.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-sm font-mono tabular-nums font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                        {formatTime(appt.startTime)} – {formatTime(appt.endTime)}
                      </div>
                      <Link
                        to={`/patients/${appt.patientId}`}
                        className="block text-base font-bold text-slate-900 dark:text-white hover:underline"
                      >
                        {appt.patientName || `Ασθενής #${appt.patientId}`}
                      </Link>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {appt.clientFirstName} {appt.clientLastName}
                        {appt.reason ? ` · ${appt.reason}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <Badge variant={typeMeta.variant}>{typeMeta.label}</Badge>
                      <button
                        type="button"
                        onClick={() => setStatusTarget(appt)}
                        className="min-h-[32px]"
                      >
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <Button size="sm" variant="secondary" onClick={() => setStatusTarget(appt)}>
                      Κατάσταση
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openEditModal(appt)}>
                      Επεξεργασία
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 dark:text-red-400 ml-auto"
                      onClick={() => handleDelete(appt.id)}
                    >
                      Διαγραφή
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop (>= lg): FullCalendar */}
      <Card className="hidden lg:block p-4">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={calendarView}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: '',
          }}
          locale="el"
          firstDay={1}
          slotMinTime="08:00:00"
          slotMaxTime="21:00:00"
          height="auto"
          events={calendarEvents}
          dateClick={(info) => openCreateModal(info.date)}
          eventClick={(info) => {
            const appt = info.event.extendedProps;
            if (appt) openEditModal(appt);
          }}
        />
      </Card>

      {/* Create / Edit Appointment Modal */}
      <BottomSheetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAppt ? 'Επεξεργασία Ραντεβού' : 'Νέο Ραντεβού'}
        size="lg"
      >
        {modalError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
          >
            {modalError}
          </div>
        )}

        <form onSubmit={handleSaveAppointment} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Πελάτης / Ιδιοκτήτης *
            </label>
            <ClientSearchDropdown
              clients={clients}
              selectedClient={selectedClient}
              onSelect={handleClientSelect}
              disabled={Boolean(editingAppt)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="appt-patient" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Ασθενής *
              </label>
              <select
                id="appt-patient"
                value={formData.patientId}
                onChange={(e) => setFormData((p) => ({ ...p, patientId: e.target.value }))}
                required
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="">Επιλέξτε ζώο</option>
                {clientPatients.map((pet) => (
                  <option key={pet.id} value={pet.id}>
                    {pet.name} ({pet.species})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="appt-vet" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Κτηνίατρος
              </label>
              <select
                id="appt-vet"
                value={formData.vetId}
                onChange={(e) => setFormData((p) => ({ ...p, vetId: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="">Οποιοσδήποτε κτηνίατρος</option>
                {vets.map((vet) => (
                  <option key={vet.id} value={vet.id}>
                    {vet.firstName} {vet.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="appt-type" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Τύπος Επίσκεψης
              </label>
              <select
                id="appt-type"
                value={formData.type}
                onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                {Object.entries(TYPE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="appt-status" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Κατάσταση
              </label>
              <select
                id="appt-status"
                value={formData.status}
                onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                {Object.entries(STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              id="appt-start"
              type="datetime-local"
              label="Έναρξη *"
              value={formData.startTime}
              onChange={(e) => setFormData((p) => ({ ...p, startTime: e.target.value }))}
              required
            />

            <Input
              id="appt-end"
              type="datetime-local"
              label="Λήξη"
              value={formData.endTime}
              onChange={(e) => setFormData((p) => ({ ...p, endTime: e.target.value }))}
            />
          </div>

          <Input
            id="appt-reason"
            label="Αιτία Επίσκεψης"
            value={formData.reason}
            onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
          />

          <Input
            id="appt-notes"
            label="Σημειώσεις"
            value={formData.notes}
            onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={saving}>
              Αποθήκευση Ραντεβού
            </Button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Quick Status Change Modal */}
      <BottomSheetModal
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Αλλαγή Κατάστασης Ραντεβού"
        size="sm"
      >
        <div className="grid grid-cols-1 gap-2">
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <Button
              key={key}
              variant={statusTarget?.status === key ? 'primary' : 'secondary'}
              className="w-full justify-start"
              onClick={() => handleStatusChange(statusTarget, key)}
            >
              {meta.label}
            </Button>
          ))}
        </div>
      </BottomSheetModal>
    </div>
  );
};

export default AppointmentsPage;
