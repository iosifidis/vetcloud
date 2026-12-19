import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { patientsAPI, vaccinationsAPI } from '../api';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const STATUS_META = {
  OVERDUE: { label: 'Εκπρόθεσμο', variant: 'danger' },
  DUE_SOON: { label: 'Λήγει Σύντομα', variant: 'warning' },
  ACTIVE: { label: 'Ενεργό', variant: 'success' },
};

const CATEGORY_LABELS = {
  VACCINE: 'Εμβολιασμός',
  DEWORMING: 'Αποπαρασίτωση',
  ECTOPARASITE: 'Εξωπαρασιτοκτόνο',
};

const formatDateGR = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('el-GR');
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM = {
  patientId: '',
  productName: '',
  category: 'VACCINE',
  lotNumber: '',
  doseRoute: '',
  administeredAt: todayISO(),
  nextDueAt: '',
  notes: '',
};

const VaccinationsPage = () => {
  const [vaccinations, setVaccinations] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [reminderBanner, setReminderBanner] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [vacRes, patRes] = await Promise.all([
        vaccinationsAPI.list(),
        patientsAPI.listAll(),
      ]);
      setVaccinations(Array.isArray(vacRes.data) ? vacRes.data : []);
      setPatients(Array.isArray(patRes.data) ? patRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Αποτυχία φόρτωσης εμβολιασμών.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    let overdue = 0;
    let dueSoon = 0;
    let active = 0;
    vaccinations.forEach((v) => {
      if (v.status === 'OVERDUE') overdue += 1;
      else if (v.status === 'DUE_SOON') dueSoon += 1;
      else active += 1;
    });
    return {
      all: vaccinations.length,
      overdue,
      dueSoon,
      active,
    };
  }, [vaccinations]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return vaccinations.filter((v) => {
      if (statusFilter !== 'ALL' && v.status !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return (
        (v.patientName || '').toLowerCase().includes(term) ||
        (v.ownerName || '').toLowerCase().includes(term) ||
        (v.productName || '').toLowerCase().includes(term) ||
        (v.lotNumber || '').toLowerCase().includes(term)
      );
    });
  }, [vaccinations, statusFilter, searchTerm]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({ ...EMPTY_FORM, administeredAt: todayISO() });
    setModalError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      patientId: String(item.patientId || ''),
      productName: item.productName || '',
      category: item.category || 'VACCINE',
      lotNumber: item.lotNumber || '',
      doseRoute: item.doseRoute || '',
      administeredAt: item.administeredAt ? String(item.administeredAt).slice(0, 10) : todayISO(),
      nextDueAt: item.nextDueAt ? String(item.nextDueAt).slice(0, 10) : '',
      notes: item.notes || '',
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.patientId || !formData.productName.trim() || !formData.administeredAt) {
      setModalError('Συμπληρώστε ασθενή, σκεύασμα και ημερομηνία χορήγησης.');
      return;
    }

    setSaving(true);
    setModalError('');
    try {
      const payload = {
        patientId: Number(formData.patientId),
        productName: formData.productName.trim(),
        category: formData.category,
        lotNumber: formData.lotNumber.trim(),
        doseRoute: formData.doseRoute.trim(),
        administeredAt: formData.administeredAt,
        nextDueAt: formData.nextDueAt || '',
        notes: formData.notes.trim(),
      };

      if (editingItem) {
        await vaccinationsAPI.update(editingItem.id, payload);
      } else {
        await vaccinationsAPI.create(payload);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία αποθήκευσης.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await vaccinationsAPI.delete(id);
    setVaccinations((prev) => prev.filter((v) => v.id !== id));
  };

  const handleSendReminder = async (id) => {
    setReminderBanner({ type: '', text: '' });
    try {
      const res = await vaccinationsAPI.sendReminder(id);
      setReminderBanner({
        type: 'success',
        text: res.data?.message || 'Η υπενθύμιση email στάλθηκε επιτυχώς.',
      });
    } catch (err) {
      setReminderBanner({
        type: 'error',
        text: err.response?.data?.message || 'Αποτυχία αποστολής υπενθύμισης.',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Εμβολιασμοί & Αποπαρασιτώσεις
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Παρακολούθηση δόσεων, παρτίδων (Lot) και επερχόμενων λήξεων
          </p>
        </div>
        <Button pill onClick={openCreateModal} className="w-full sm:w-auto shrink-0">
          + Νέος Εμβολιασμός
        </Button>
      </div>

      {/* Search & Status Filter Pills */}
      <div className="space-y-3">
        <Input
          aria-label="Αναζήτηση εμβολιασμών"
          placeholder="Αναζήτηση με ασθενή, ιδιοκτήτη, σκεύασμα ή Lot..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'ALL', label: `Όλα (${counts.all})` },
            { id: 'OVERDUE', label: `Εκπρόθεσμο (${counts.overdue})` },
            { id: 'DUE_SOON', label: `Λήγει Σύντομα (${counts.dueSoon})` },
            { id: 'ACTIVE', label: `Ενεργό (${counts.active})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                statusFilter === pill.id
                  ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {pill.label}
            </button>
          ))}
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

      {reminderBanner.text && (
        <div
          role={reminderBanner.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl border text-sm font-medium ${
            reminderBanner.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {reminderBanner.text}
        </div>
      )}

      {loading ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Φόρτωση εμβολιασμών...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Δεν βρέθηκαν καταχωρημένοι εμβολιασμοί.
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {filtered.map((item) => {
              const statusMeta = STATUS_META[item.status] || STATUS_META.ACTIVE;
              return (
                <Card key={item.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/patients/${item.patientId}`}
                          className="text-base font-bold text-slate-900 dark:text-white hover:underline"
                        >
                          {item.patientName || `Ασθενής #${item.patientId}`}
                        </Link>
                        <p className="text-sm font-medium text-[#0F766E] dark:text-[#14B8A6]">
                          {item.productName}
                        </p>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.ownerName}
                      {item.ownerPhone ? ` · ${item.ownerPhone}` : ''}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                      <div>
                        <span className="text-slate-400 block">Lot</span>
                        <span className="font-mono tabular-nums">{item.lotNumber || '—'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Επόμενη Δόση</span>
                        <span className="font-mono tabular-nums">{formatDateGR(item.nextDueAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    {item.ownerEmail && (
                      <Button size="sm" variant="primary" onClick={() => handleSendReminder(item.id)}>
                        Υπενθύμιση Email
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => openEditModal(item)}>
                      Επεξεργασία
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 dark:text-red-400 ml-auto"
                      onClick={() => handleDelete(item.id)}
                    >
                      Διαγραφή
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table (>= lg) */}
          <Card className="hidden lg:block p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ασθενής & Ιδιοκτήτης
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Σκεύασμα / Αγωγή
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Αρ. Παρτίδας
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ημ. Χορήγησης
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Επόμενη Δόση
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Κατάσταση
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ενέργειες
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-[#111827]">
                  {filtered.map((item) => {
                    const statusMeta = STATUS_META[item.status] || STATUS_META.ACTIVE;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Link
                            to={`/patients/${item.patientId}`}
                            className="font-semibold text-sm text-slate-900 dark:text-white hover:underline block"
                          >
                            {item.patientName || `Ασθενής #${item.patientId}`}
                          </Link>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {item.ownerName}
                            {item.ownerPhone ? ` · ${item.ownerPhone}` : ''}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.productName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {CATEGORY_LABELS[item.category] || item.category}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {item.lotNumber || '—'}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatDateGR(item.administeredAt)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatDateGR(item.nextDueAt)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-right">
                          <div className="inline-flex gap-2">
                            {item.ownerEmail && (
                              <Button size="sm" variant="primary" onClick={() => handleSendReminder(item.id)}>
                                Υπενθύμιση Email
                              </Button>
                            )}
                            <Button size="sm" variant="secondary" onClick={() => openEditModal(item)}>
                              Επεξεργασία
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 dark:text-red-400"
                              onClick={() => handleDelete(item.id)}
                            >
                              Διαγραφή
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Create / Edit Modal */}
      <BottomSheetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Επεξεργασία Εμβολιασμού' : 'Νέος Εμβολιασμός / Αγωγή'}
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

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="vac-patient" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Ασθενής *
              </label>
              <select
                id="vac-patient"
                value={formData.patientId}
                onChange={(e) => setFormData((p) => ({ ...p, patientId: e.target.value }))}
                required
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="">Επιλέξτε ασθενή</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.ownerFirstName} {p.ownerLastName})
                  </option>
                ))}
              </select>
            </div>

            <Input
              id="vac-product"
              label="Σκεύασμα / Εμβόλιο *"
              placeholder="π.χ. Nobivac Rabies"
              value={formData.productName}
              onChange={(e) => setFormData((p) => ({ ...p, productName: e.target.value }))}
              required
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-category" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Κατηγορία
              </label>
              <select
                id="vac-category"
                value={formData.category}
                onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="VACCINE">Εμβολιασμός</option>
                <option value="DEWORMING">Αποπαρασίτωση</option>
                <option value="ECTOPARASITE">Εξωπαρασιτοκτόνο</option>
              </select>
            </div>

            <Input
              id="vac-lot"
              label="Αρ. Παρτίδας (Lot)"
              value={formData.lotNumber}
              onChange={(e) => setFormData((p) => ({ ...p, lotNumber: e.target.value }))}
              className="font-mono tabular-nums"
            />

            <Input
              id="vac-dose"
              label="Δοσολογία & Οδός"
              placeholder="π.χ. 1 ml Υποδόρια"
              value={formData.doseRoute}
              onChange={(e) => setFormData((p) => ({ ...p, doseRoute: e.target.value }))}
            />

            <Input
              id="vac-admin"
              type="date"
              label="Ημ. Χορήγησης *"
              value={formData.administeredAt}
              onChange={(e) => setFormData((p) => ({ ...p, administeredAt: e.target.value }))}
              required
            />

            <Input
              id="vac-next"
              type="date"
              label="Επόμενη Δόση"
              value={formData.nextDueAt}
              onChange={(e) => setFormData((p) => ({ ...p, nextDueAt: e.target.value }))}
            />
          </div>

          <Input
            id="vac-notes"
            label="Κλινικές Σημειώσεις"
            value={formData.notes}
            onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={saving}>
              Αποθήκευση
            </Button>
          </div>
        </form>
      </BottomSheetModal>
    </div>
  );
};

export default VaccinationsPage;
