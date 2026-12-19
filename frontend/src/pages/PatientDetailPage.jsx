import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { alertsAPI, clientsAPI, medicalRecordsAPI, patientsAPI, vaccinationsAPI } from '../api';
import { PatientForm } from '../components/patients';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const SPECIES_LABELS = {
  DOG: 'Σκύλος',
  CAT: 'Γάτα',
  RABBIT: 'Κουνέλι',
  BIRD: 'Πτηνό',
  OTHER: 'Άλλο',
};

const SEX_LABELS = {
  MALE: 'Αρσενικό',
  FEMALE: 'Θηλυκό',
};

const ALERT_TYPES = [
  { value: 'ALLERGY', label: 'Αλλεργία' },
  { value: 'BEHAVIORAL', label: 'Συμπεριφορά / Επιθετικό' },
  { value: 'MEDICAL', label: 'Ιατρική Ειδοποίηση' },
  { value: 'OTHER', label: 'Άλλο' },
];

const SEVERITIES = [
  { value: 'LOW', label: 'Χαμηλή' },
  { value: 'MEDIUM', label: 'Μεσαία' },
  { value: 'HIGH', label: 'Υψηλή' },
  { value: 'CRITICAL', label: 'Κρίσιμη' },
];

const formatDateGR = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('el-GR');
};

const calculateAgeLabel = (birthDate) => {
  if (!birthDate) return null;
  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    years -= 1;
  }
  if (years <= 0) {
    const months = Math.max(1, (now.getFullYear() - dob.getFullYear()) * 12 + monthDiff);
    return `${months} μηνών`;
  }
  return `${years} ετών`;
};

const EMPTY_SOAP = {
  symptoms: '',
  weight: '',
  temperature: '',
  notes: '',
  diagnosis: '',
  treatment: '',
};

const EMPTY_ALERT = {
  alertType: 'ALLERGY',
  severity: 'HIGH',
  description: '',
};

const PatientDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [owner, setOwner] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [records, setRecords] = useState([]);
  const [vaccinations, setVaccinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('soap'); // 'soap' | 'vaccinations' | 'identification'
  const [copiedChip, setCopiedChip] = useState(false);

  // SOAP form state
  const [soapForm, setSoapForm] = useState(EMPTY_SOAP);
  const [savingSoap, setSavingSoap] = useState(false);
  const [soapSuccess, setSoapSuccess] = useState('');
  const [expandedRecordId, setExpandedRecordId] = useState(null);

  // Alert modal state
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertForm, setAlertForm] = useState(EMPTY_ALERT);
  const [savingAlert, setSavingAlert] = useState(false);

  // Edit Patient modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [savingPatient, setSavingPatient] = useState(false);

  // Add Vaccination modal state
  const [isVacModalOpen, setIsVacModalOpen] = useState(false);
  const [vacForm, setVacForm] = useState({
    productName: '',
    category: 'VACCINE',
    lotNumber: '',
    doseRoute: '',
    administeredAt: new Date().toISOString().slice(0, 10),
    nextDueAt: '',
    notes: '',
  });
  const [savingVac, setSavingVac] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [patientRes, alertsRes, recordsRes, vacRes] = await Promise.all([
        patientsAPI.getById(id),
        alertsAPI.listByPatient(id),
        medicalRecordsAPI.listByPatient(id),
        vaccinationsAPI.listByPatient(id),
      ]);

      const p = patientRes.data;
      setPatient(p);
      setAlerts(Array.isArray(alertsRes.data) ? alertsRes.data : []);
      setRecords(Array.isArray(recordsRes.data) ? recordsRes.data : []);
      setVaccinations(Array.isArray(vacRes.data) ? vacRes.data : []);

      if (p?.clientId) {
        try {
          const ownerRes = await clientsAPI.getById(p.clientId);
          setOwner(ownerRes.data);
        } catch {
          setOwner(null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Αποτυχία φόρτωσης καρτέλας ασθενούς.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopyMicrochip = async () => {
    if (!patient?.microchipNumber) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(patient.microchipNumber);
      }
      setCopiedChip(true);
      setTimeout(() => setCopiedChip(false), 2000);
    } catch {
      setCopiedChip(true);
      setTimeout(() => setCopiedChip(false), 2000);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!alertForm.description.trim()) return;
    setSavingAlert(true);
    try {
      await alertsAPI.create(id, {
        alertType: alertForm.alertType,
        severity: alertForm.severity,
        description: alertForm.description.trim(),
        isActive: true,
      });
      const res = await alertsAPI.listByPatient(id);
      setAlerts(Array.isArray(res.data) ? res.data : []);
      setAlertForm(EMPTY_ALERT);
      setIsAlertModalOpen(false);
    } finally {
      setSavingAlert(false);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    await alertsAPI.delete(alertId);
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  const handleSaveSoap = async (e) => {
    e.preventDefault();
    if (!patient?.id) return;
    setSavingSoap(true);
    setSoapSuccess('');
    try {
      await medicalRecordsAPI.create({
        patientId: patient.id,
        symptoms: soapForm.symptoms,
        notes: soapForm.notes,
        diagnosis: soapForm.diagnosis,
        treatment: soapForm.treatment,
        weight: soapForm.weight !== '' ? Number(soapForm.weight) : null,
        temperature: soapForm.temperature !== '' ? Number(soapForm.temperature) : null,
      });
      const res = await medicalRecordsAPI.listByPatient(id);
      setRecords(Array.isArray(res.data) ? res.data : []);
      setSoapForm(EMPTY_SOAP);
      setSoapSuccess('Η εγγραφή SOAP αποθηκεύτηκε.');
    } finally {
      setSavingSoap(false);
    }
  };

  const openEditPatient = () => {
    if (!patient) return;
    setEditForm({
      name: patient.name || '',
      species: patient.species || 'DOG',
      breed: patient.breed || '',
      sex: patient.sex || '',
      birthDate: patient.birthDate ? String(patient.birthDate).slice(0, 10) : '',
      weight: patient.weight ?? '',
      microchipNumber: patient.microchipNumber || '',
      passportNumber: patient.passportNumber || '',
      isSterilized: Boolean(patient.isSterilized),
    });
    setIsEditModalOpen(true);
  };

  const handleUpdatePatient = async (data) => {
    setSavingPatient(true);
    try {
      const payload = {
        ...data,
        weight: data.weight !== '' && data.weight !== null ? Number(data.weight) : null,
      };
      const res = await patientsAPI.update(id, payload);
      setPatient(res.data);
      setIsEditModalOpen(false);
    } finally {
      setSavingPatient(false);
    }
  };

  const handleCreateVaccination = async (e) => {
    e.preventDefault();
    if (!vacForm.productName.trim() || !vacForm.administeredAt) return;
    setSavingVac(true);
    try {
      await vaccinationsAPI.create({
        patientId: Number(id),
        productName: vacForm.productName.trim(),
        category: vacForm.category,
        lotNumber: vacForm.lotNumber.trim(),
        doseRoute: vacForm.doseRoute.trim(),
        administeredAt: vacForm.administeredAt,
        nextDueAt: vacForm.nextDueAt || '',
        notes: vacForm.notes.trim(),
      });
      const res = await vaccinationsAPI.listByPatient(id);
      setVaccinations(Array.isArray(res.data) ? res.data : []);
      setIsVacModalOpen(false);
      setVacForm({
        productName: '',
        category: 'VACCINE',
        lotNumber: '',
        doseRoute: '',
        administeredAt: new Date().toISOString().slice(0, 10),
        nextDueAt: '',
        notes: '',
      });
    } finally {
      setSavingVac(false);
    }
  };

  if (loading) {
    return (
      <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
        Φόρτωση καρτέλας ασθενούς...
      </Card>
    );
  }

  if (error || !patient) {
    return (
      <Card className="text-center py-12 space-y-4">
        <p className="text-red-600 dark:text-red-400 font-medium">
          {error || 'Ο ασθενής δεν βρέθηκε.'}
        </p>
        <Button variant="secondary" onClick={() => navigate('/patients')}>
          Επιστροφή στους Ασθενείς
        </Button>
      </Card>
    );
  }

  const ageLabel = calculateAgeLabel(patient.birthDate);
  const activeAlerts = alerts.filter((a) => a.isActive !== false);

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Sticky Patient Header */}
      <Card className="sticky top-16 z-10 p-4 md:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => navigate('/patients')}
              aria-label="Επιστροφή στους ασθενείς"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">
                  {patient.name}
                </h1>
                {patient.isSterilized && (
                  <Badge variant="sage">
                    Στειρωμένο
                    {patient.sterilizationDate ? ` (${formatDateGR(patient.sterilizationDate)})` : ''}
                  </Badge>
                )}
                {patient.isDeceased && <Badge variant="neutral">Απεβίωσε</Badge>}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                <span>
                  {SPECIES_LABELS[patient.species] || patient.species}
                  {patient.breed ? ` · ${patient.breed}` : ''}
                </span>
                {patient.sex && <span>· {SEX_LABELS[patient.sex] || patient.sex}</span>}
                {ageLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    · {ageLabel}
                    {patient.isDobApproximate && (
                      <Badge variant="neutral">Κατά προσέγγιση</Badge>
                    )}
                  </span>
                )}
                {patient.weight > 0 && (
                  <span className="font-mono tabular-nums font-semibold">
                    · {patient.weight} kg
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Microchip & Owner */}
          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-2.5">
            {patient.microchipNumber && (
              <button
                type="button"
                onClick={handleCopyMicrochip}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-mono tabular-nums font-semibold transition-colors"
              >
                <span>Microchip: {patient.microchipNumber}</span>
                <span className="text-[#0F766E] dark:text-[#14B8A6]">
                  {copiedChip ? 'Αντιγράφηκε!' : 'Αντιγραφή'}
                </span>
              </button>
            )}

            {owner && (
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400 dark:text-slate-500">Ιδιοκτήτης</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {owner.firstName} {owner.lastName}
                  </div>
                  {owner.phone && (
                    <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {owner.phone}
                    </div>
                  )}
                </div>
                {owner.isStrayCaretaker && (
                  <Badge variant="amber">Φροντιστής Αδέσποτων</Badge>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Critical Medical Alerts Bar */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className="inline-flex items-center gap-2 min-h-[36px] pl-3 pr-1.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 dark:bg-[#450A0A] dark:border-red-900 dark:text-[#FCA5A5] text-xs font-semibold"
            >
              <span>
                {alert.alertType}: {alert.description}
              </span>
              <button
                type="button"
                onClick={() => handleDeleteAlert(alert.id)}
                aria-label={`Διαγραφή ειδοποίησης ${alert.description}`}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-red-200/60 dark:hover:bg-red-900/60"
              >
                ×
              </button>
            </div>
          ))}

          <Button size="sm" pill variant="secondary" onClick={() => setIsAlertModalOpen(true)}>
            + Προσθήκη Ειδοποίησης
          </Button>
        </div>
      </Card>

      {/* Touch-Scrollable Pill Tabs */}
      <div role="tablist" aria-label="Ενότητες καρτέλας" className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'soap'}
          onClick={() => setActiveTab('soap')}
          className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'soap'
              ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
              : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          Ιατρικό Ιστορικό (SOAP)
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vaccinations'}
          onClick={() => setActiveTab('vaccinations')}
          className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'vaccinations'
              ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
              : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          Εμβολιασμοί & Θεραπείες
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'identification'}
          onClick={() => setActiveTab('identification')}
          className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'identification'
              ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
              : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          Στοιχεία Ταυτοποίησης
        </button>
      </div>

      {/* Tab 1: SOAP & Medical Timeline */}
      {activeTab === 'soap' && (
        <div className="space-y-5">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Νέα Εγγραφή SOAP
            </h2>

            {soapSuccess && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-300 font-medium"
              >
                {soapSuccess}
              </div>
            )}

            <form onSubmit={handleSaveSoap} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="soap-symptoms" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    S — Συμπτώματα / Ιστορικό
                  </label>
                  <textarea
                    id="soap-symptoms"
                    rows={3}
                    value={soapForm.symptoms}
                    onChange={(e) => setSoapForm((p) => ({ ...p, symptoms: e.target.value }))}
                    placeholder="Περιγραφή συμπτωμάτων από τον ιδιοκτήτη..."
                    className="w-full p-3.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 dark:focus:ring-[#14B8A6]/25"
                  />
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      id="soap-weight"
                      type="number"
                      step="0.1"
                      label="Βάρος (kg)"
                      value={soapForm.weight}
                      onChange={(e) => setSoapForm((p) => ({ ...p, weight: e.target.value }))}
                      className="font-mono tabular-nums"
                    />
                    <Input
                      id="soap-temp"
                      type="number"
                      step="0.1"
                      label="Θερμοκρασία (°C)"
                      value={soapForm.temperature}
                      onChange={(e) => setSoapForm((p) => ({ ...p, temperature: e.target.value }))}
                      className="font-mono tabular-nums"
                    />
                  </div>
                  <Input
                    id="soap-notes"
                    label="O — Κλινικά Ευρήματα / Σημειώσεις"
                    value={soapForm.notes}
                    onChange={(e) => setSoapForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </div>

                <Input
                  id="soap-diagnosis"
                  label="A — Διάγνωση"
                  value={soapForm.diagnosis}
                  onChange={(e) => setSoapForm((p) => ({ ...p, diagnosis: e.target.value }))}
                />

                <Input
                  id="soap-treatment"
                  label="P — Θεραπεία / Οδηγίες"
                  value={soapForm.treatment}
                  onChange={(e) => setSoapForm((p) => ({ ...p, treatment: e.target.value }))}
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={savingSoap}>
                  Αποθήκευση Εγγραφής
                </Button>
              </div>
            </form>
          </Card>

          {/* Timeline */}
          <Card>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Ιστορικό Επισκέψεων
            </h2>

            {records.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                Δεν υπάρχουν καταχωρημένες ιατρικές εγγραφές.
              </p>
            ) : (
              <div className="space-y-3">
                {records.map((rec) => {
                  const isExpanded = expandedRecordId === rec.id;
                  return (
                    <div
                      key={rec.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatDateGR(rec.visitDate || rec.createdAt)}
                          </span>
                          {rec.appointmentType && (
                            <Badge variant="primary">{rec.appointmentType}</Badge>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setExpandedRecordId(isExpanded ? null : rec.id)}
                        >
                          {isExpanded ? 'Σύμπτυξη' : 'Λεπτομέρειες'}
                        </Button>
                      </div>

                      {rec.diagnosis && (
                        <p className="text-sm text-slate-800 dark:text-slate-200">
                          <strong>Διάγνωση:</strong> {rec.diagnosis}
                        </p>
                      )}

                      {isExpanded && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                          {rec.symptoms && (
                            <p>
                              <strong>Συμπτώματα:</strong> {rec.symptoms}
                            </p>
                          )}
                          {rec.treatment && (
                            <p>
                              <strong>Θεραπεία:</strong> {rec.treatment}
                            </p>
                          )}
                          {rec.notes && (
                            <p>
                              <strong>Σημειώσεις:</strong> {rec.notes}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1">
                            {rec.weight > 0 && <span>Βάρος: {rec.weight} kg</span>}
                            {rec.temperature > 0 && <span>Θερμ.: {rec.temperature} °C</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2: Vaccinations & Treatments */}
      {activeTab === 'vaccinations' && (
        <Card className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Εμβολιασμοί & Θεραπείες
            </h2>
            <Button pill size="sm" onClick={() => setIsVacModalOpen(true)}>
              + Νέος Εμβολιασμός / Θεραπεία
            </Button>
          </div>

          {vaccinations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Δεν υπάρχουν καταχωρημένοι εμβολιασμοί ή αγωγές για αυτόν τον ασθενή.
            </p>
          ) : (
            <div className="space-y-3">
              {vaccinations.map((v) => {
                const badgeVariant =
                  v.status === 'OVERDUE' ? 'danger' : v.status === 'DUE_SOON' ? 'warning' : 'success';
                const statusLabel =
                  v.status === 'OVERDUE'
                    ? 'Εκπρόθεσμο'
                    : v.status === 'DUE_SOON'
                      ? 'Λήγει Σύντομα'
                      : 'Ενεργό';

                return (
                  <div
                    key={v.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {v.productName}
                        </span>
                        <Badge variant={badgeVariant}>{statusLabel}</Badge>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {v.lotNumber ? `Lot: ${v.lotNumber} · ` : ''}
                        Δόση: {formatDateGR(v.administeredAt)}
                        {v.nextDueAt ? ` · Επόμενη: ${formatDateGR(v.nextDueAt)}` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Identification */}
      {activeTab === 'identification' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Στοιχεία Ταυτοποίησης
            </h2>
            <Button size="sm" variant="secondary" onClick={openEditPatient}>
              Επεξεργασία Στοιχείων
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Αριθμός Microchip</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {patient.microchipNumber || '—'}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Ημ. Τοποθέτησης Microchip</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {formatDateGR(patient.microchipDate)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Αριθμός Διαβατηρίου</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {patient.passportNumber || '—'}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Ημερομηνία Γέννησης</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {formatDateGR(patient.birthDate)}{' '}
                {patient.isDobApproximate ? '(Κατά προσέγγιση)' : ''}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Στείρωση</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {patient.isSterilized ? `Ναι (${formatDateGR(patient.sterilizationDate)})` : 'Όχι'}
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* Add Alert Modal */}
      <BottomSheetModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        title="Προσθήκη Ιατρικής Ειδοποίησης"
        size="md"
      >
        <form onSubmit={handleCreateAlert} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="alert-type" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Τύπος Ειδοποίησης
            </label>
            <select
              id="alert-type"
              value={alertForm.alertType}
              onChange={(e) => setAlertForm((p) => ({ ...p, alertType: e.target.value }))}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
            >
              {ALERT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="alert-severity" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Σοβαρότητα
            </label>
            <select
              id="alert-severity"
              value={alertForm.severity}
              onChange={(e) => setAlertForm((p) => ({ ...p, severity: e.target.value }))}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
            >
              {SEVERITIES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="alert-description"
            label="Περιγραφή *"
            placeholder="π.χ. Αλλεργία στην Πενικιλίνη"
            value={alertForm.description}
            onChange={(e) => setAlertForm((p) => ({ ...p, description: e.target.value }))}
            required
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsAlertModalOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={savingAlert}>
              Αποθήκευση Ειδοποίησης
            </Button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Edit Patient Modal */}
      <BottomSheetModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Επεξεργασία Στοιχείων Ασθενούς"
        size="lg"
      >
        <PatientForm
          formData={editForm}
          onChange={(name, value) => setEditForm((prev) => ({ ...prev, [name]: value }))}
          onSubmit={handleUpdatePatient}
          onCancel={() => setIsEditModalOpen(false)}
          isEdit
          saving={savingPatient}
        />
      </BottomSheetModal>

      {/* Add Vaccination Modal */}
      <BottomSheetModal
        isOpen={isVacModalOpen}
        onClose={() => setIsVacModalOpen(false)}
        title="Καταχώρηση Εμβολίου / Θεραπείας"
        size="lg"
      >
        <form onSubmit={handleCreateVaccination} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="pd-vac-product"
              label="Σκεύασμα / Εμβόλιο *"
              value={vacForm.productName}
              onChange={(e) => setVacForm((p) => ({ ...p, productName: e.target.value }))}
              required
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pd-vac-cat" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Κατηγορία
              </label>
              <select
                id="pd-vac-cat"
                value={vacForm.category}
                onChange={(e) => setVacForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="VACCINE">Εμβολιασμός</option>
                <option value="DEWORMING">Αποπαρασίτωση</option>
                <option value="ECTOPARASITE">Εξωπαρασιτοκτόνο</option>
              </select>
            </div>
            <Input
              id="pd-vac-lot"
              label="Αρ. Παρτίδας (Lot)"
              value={vacForm.lotNumber}
              onChange={(e) => setVacForm((p) => ({ ...p, lotNumber: e.target.value }))}
              className="font-mono tabular-nums"
            />
            <Input
              id="pd-vac-dose"
              label="Δοσολογία & Οδός"
              value={vacForm.doseRoute}
              onChange={(e) => setVacForm((p) => ({ ...p, doseRoute: e.target.value }))}
            />
            <Input
              id="pd-vac-admin"
              type="date"
              label="Ημ. Χορήγησης *"
              value={vacForm.administeredAt}
              onChange={(e) => setVacForm((p) => ({ ...p, administeredAt: e.target.value }))}
              required
            />
            <Input
              id="pd-vac-next"
              type="date"
              label="Επόμενη Δόση"
              value={vacForm.nextDueAt}
              onChange={(e) => setVacForm((p) => ({ ...p, nextDueAt: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsVacModalOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={savingVac}>
              Αποθήκευση
            </Button>
          </div>
        </form>
      </BottomSheetModal>
    </div>
  );
};

export default PatientDetailPage;
