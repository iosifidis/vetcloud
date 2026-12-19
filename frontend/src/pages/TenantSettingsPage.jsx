import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import api from '../api/client';
import { exportAPI, smtpAPI } from '../api';
import { Badge, Button, Card, Input } from '../components/ui';

const AVAILABLE_MODULES = [
  { id: 'appointments', label: 'Ραντεβού' },
  { id: 'clients', label: 'Πελάτες' },
  { id: 'patients', label: 'Ασθενείς' },
  { id: 'records', label: 'Ιστορικό (SOAP)' },
  { id: 'users', label: 'Χρήστες & Προσωπικό' },
];

const TenantSettingsPage = () => {
  const { user } = useAuth();
  const { settings, updateSettings, fetchSettings } = useTenant();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    clinicName: settings?.clinicName || '',
    primaryColor: settings?.primaryColor || '#0F766E',
    secondaryColor: settings?.secondaryColor || '#0D9488',
    logoUrl: settings?.logoUrl || '',
    enabledModules: settings?.enabledModules || [],
  });

  const [oidcData, setOidcData] = useState({
    enabled: false,
    issuerUrl: '',
    clientId: '',
    clientSecret: '',
    secretSet: false,
  });

  const [smtpData, setSmtpData] = useState({
    enabled: false,
    host: '',
    port: '587',
    username: '',
    password: '',
    from: '',
    encryption: 'starttls',
    secretSet: false,
  });
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testMessage, setTestMessage] = useState({ type: '', text: '' });
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState({ type: '', text: '' });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'ROLE_ADMIN') {
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    let mounted = true;
    const fetchAdminConfigs = async () => {
      try {
        const [oidcRes, smtpRes] = await Promise.allSettled([
          api.get('/api/settings/oidc'),
          smtpAPI.get(),
        ]);
        if (!mounted) return;
        if (oidcRes.status === 'fulfilled' && oidcRes.value?.data) {
          const d = oidcRes.value.data;
          setOidcData({
            enabled: Boolean(d.enabled),
            issuerUrl: d.issuerUrl || '',
            clientId: d.clientId || '',
            clientSecret: '',
            secretSet: Boolean(d.secretSet),
          });
        }
        if (smtpRes.status === 'fulfilled' && smtpRes.value?.data) {
          const s = smtpRes.value.data;
          setSmtpData({
            enabled: Boolean(s.enabled),
            host: s.host || '',
            port: String(s.port || 587),
            username: s.username || '',
            password: '',
            from: s.from || '',
            encryption: s.encryption || 'starttls',
            secretSet: Boolean(s.secretSet),
          });
        }
      } catch {
        // Optional configs may not be initialized
      }
    };

    if (user && (user.role === 'ADMIN' || user.role === 'ROLE_ADMIN')) {
      fetchAdminConfigs();
    }
    return () => {
      mounted = false;
    };
  }, [user]);

  const handleModuleToggle = (moduleId) => {
    setFormData((prev) => {
      const exists = prev.enabledModules.includes(moduleId);
      return {
        ...prev,
        enabledModules: exists
          ? prev.enabledModules.filter((m) => m !== moduleId)
          : [...prev.enabledModules, moduleId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const clinicRes = await api.put('/api/settings/clinic', formData);
      updateSettings(clinicRes.data);

      const oidcRes = await api.put('/api/settings/oidc', {
        enabled: oidcData.enabled,
        issuerUrl: oidcData.issuerUrl,
        clientId: oidcData.clientId,
        clientSecret: oidcData.clientSecret,
      });

      setOidcData((prev) => ({
        ...prev,
        secretSet: Boolean(oidcRes.data?.secretSet),
        clientSecret: '',
      }));

      const smtpRes = await smtpAPI.update({
        enabled: smtpData.enabled,
        host: smtpData.host,
        port: Number(smtpData.port || 587),
        username: smtpData.username,
        password: smtpData.password,
        from: smtpData.from,
        encryption: smtpData.encryption,
      });

      setSmtpData((prev) => ({
        ...prev,
        secretSet: Boolean(smtpRes.data?.secretSet),
        password: '',
      }));

      setMessage({ type: 'success', text: 'Οι ρυθμίσεις αποθηκεύτηκαν επιτυχώς!' });
      fetchSettings();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Σφάλμα κατά την αποθήκευση των ρυθμίσεων.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmail.trim()) {
      setTestMessage({ type: 'error', text: 'Εισάγετε email παραλήπτη για δοκιμή.' });
      return;
    }
    setSendingTest(true);
    setTestMessage({ type: '', text: '' });
    try {
      const res = await smtpAPI.sendTest(testEmail.trim());
      setTestMessage({
        type: 'success',
        text: res.data?.message || 'Το δοκιμαστικό email στάλθηκε επιτυχώς.',
      });
    } catch (err) {
      setTestMessage({
        type: 'error',
        text: err.response?.data?.message || 'Αποτυχία αποστολής δοκιμαστικού email.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    setExportMessage({ type: '', text: '' });
    try {
      const res = await exportAPI.downloadJson();
      const blob = new Blob([res.data], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const today = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `vetcloud-export-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportMessage({ type: 'success', text: 'Η εξαγωγή δεδομένων (JSON Backup) ολοκληρώθηκε.' });
    } catch (err) {
      setExportMessage({
        type: 'error',
        text: err.response?.data?.message || 'Αποτυχία εξαγωγής δεδομένων.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Ρυθμίσεις Ιατρείου
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Διαχείριση στοιχείων κλινικής, ενεργών ενοτήτων και προαιρετικής σύνδεσης SSO
          </p>
        </div>
        <Button type="submit" pill loading={saving} className="w-full sm:w-auto">
          Αποθήκευση Ρυθμίσεων
        </Button>
      </div>

      {message.text && (
        <div
          role={message.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl border text-sm font-medium ${
            message.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Clinic Branding */}
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Στοιχεία Κλινικής & Branding
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input
              id="clinicName"
              label="Όνομα Ιατρείου *"
              value={formData.clinicName}
              onChange={(e) => setFormData((p) => ({ ...p, clinicName: e.target.value }))}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <Input
              id="logoUrl"
              type="url"
              label="URL Λογότυπου (Προαιρετικό)"
              value={formData.logoUrl}
              onChange={(e) => setFormData((p) => ({ ...p, logoUrl: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="primaryColor" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Κύριο Χρώμα
            </label>
            <div className="flex items-center gap-3">
              <input
                id="primaryColor"
                type="color"
                value={formData.primaryColor}
                onChange={(e) => setFormData((p) => ({ ...p, primaryColor: e.target.value }))}
                className="h-12 w-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
              />
              <Input
                aria-label="Κύριο Χρώμα (Hex)"
                value={formData.primaryColor}
                onChange={(e) => setFormData((p) => ({ ...p, primaryColor: e.target.value }))}
                className="font-mono tabular-nums"
                containerClassName="flex-1"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="secondaryColor" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Δευτερεύον Χρώμα
            </label>
            <div className="flex items-center gap-3">
              <input
                id="secondaryColor"
                type="color"
                value={formData.secondaryColor}
                onChange={(e) => setFormData((p) => ({ ...p, secondaryColor: e.target.value }))}
                className="h-12 w-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
              />
              <Input
                aria-label="Δευτερεύον Χρώμα (Hex)"
                value={formData.secondaryColor}
                onChange={(e) => setFormData((p) => ({ ...p, secondaryColor: e.target.value }))}
                className="font-mono tabular-nums"
                containerClassName="flex-1"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Enabled Modules */}
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Ενεργά Modules
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {AVAILABLE_MODULES.map((mod) => {
            const checked = formData.enabledModules.includes(mod.id);
            return (
              <label
                key={mod.id}
                className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 cursor-pointer"
              >
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {mod.label}
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  aria-checked={checked}
                  checked={checked}
                  onChange={() => handleModuleToggle(mod.id)}
                  className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
                />
              </label>
            );
          })}
        </div>
      </Card>

      {/* Optional OIDC / Authentik SSO */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              OIDC / Authentik SSO (Προαιρετικό)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Προαιρετική σύνδεση SSO — δεν απαιτείται για τοπική λειτουργία
            </p>
          </div>
          {oidcData.secretSet && <Badge variant="sage">Ορισμένο</Badge>}
        </div>

        <label className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Ενεργοποίηση σύνδεσης OIDC SSO
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-checked={oidcData.enabled}
            checked={oidcData.enabled}
            onChange={(e) => setOidcData((p) => ({ ...p, enabled: e.target.checked }))}
            className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input
              id="oidc-issuer"
              type="url"
              label="OIDC Issuer URL"
              placeholder="https://auth.example.gr/application/o/vetcloud/"
              value={oidcData.issuerUrl}
              onChange={(e) => setOidcData((p) => ({ ...p, issuerUrl: e.target.value }))}
            />
          </div>
          <Input
            id="oidc-clientId"
            label="Client ID"
            value={oidcData.clientId}
            onChange={(e) => setOidcData((p) => ({ ...p, clientId: e.target.value }))}
            className="font-mono"
          />
          <Input
            id="oidc-clientSecret"
            type="password"
            label="Client Secret"
            placeholder={oidcData.secretSet ? '•••••••• (Ορισμένο — αφήστε κενό για διατήρηση)' : 'Εισάγετε Client Secret'}
            value={oidcData.clientSecret}
            onChange={(e) => setOidcData((p) => ({ ...p, clientSecret: e.target.value }))}
          />
        </div>
      </Card>

      {/* Email / SMTP (Optional) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Email / SMTP (Προαιρετικό)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Προαιρετική αποστολή υπενθυμίσεων εμβολιασμών — δεν απαιτείται για τοπική λειτουργία
            </p>
          </div>
          {smtpData.secretSet && (
            <Badge variant="sage" data-testid="smtp-secret-badge">
              Ορισμένο
            </Badge>
          )}
        </div>

        <label className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Ενεργοποίηση αποστολής Email (SMTP)
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-checked={smtpData.enabled}
            checked={smtpData.enabled}
            onChange={(e) => setSmtpData((p) => ({ ...p, enabled: e.target.checked }))}
            className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="smtp-host"
            label="SMTP Host"
            placeholder="smtp.gmail.com"
            value={smtpData.host}
            onChange={(e) => setSmtpData((p) => ({ ...p, host: e.target.value }))}
          />
          <Input
            id="smtp-port"
            type="number"
            label="SMTP Port"
            value={smtpData.port}
            onChange={(e) => setSmtpData((p) => ({ ...p, port: e.target.value }))}
            className="font-mono tabular-nums"
          />
          <Input
            id="smtp-username"
            label="SMTP Username"
            value={smtpData.username}
            onChange={(e) => setSmtpData((p) => ({ ...p, username: e.target.value }))}
          />
          <Input
            id="smtp-password"
            type="password"
            label="SMTP Password"
            placeholder={smtpData.secretSet ? '•••••••• (Ορισμένο — αφήστε κενό για διατήρηση)' : 'Εισάγετε κωδικό SMTP'}
            value={smtpData.password}
            onChange={(e) => setSmtpData((p) => ({ ...p, password: e.target.value }))}
          />
          <Input
            id="smtp-from"
            type="email"
            label="Διεύθυνση Αποστολέα (From)"
            placeholder="clinic@vetcare.gr"
            value={smtpData.from}
            onChange={(e) => setSmtpData((p) => ({ ...p, from: e.target.value }))}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="smtp-encryption" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Κρυπτογράφηση
            </label>
            <select
              id="smtp-encryption"
              value={smtpData.encryption}
              onChange={(e) => setSmtpData((p) => ({ ...p, encryption: e.target.value }))}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
            >
              <option value="starttls">STARTTLS (587)</option>
              <option value="tls">TLS / SSL (465)</option>
              <option value="none">Χωρίς κρυπτογράφηση (25)</option>
            </select>
          </div>
        </div>

        {/* Test Email Row */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
            Αποστολή Δοκιμαστικού Email
          </span>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              aria-label="Email δοκιμής"
              type="email"
              placeholder="test@example.gr"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              containerClassName="flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              loading={sendingTest}
              onClick={handleSendTestEmail}
              className="shrink-0"
            >
              Αποστολή Test
            </Button>
          </div>
          {testMessage.text && (
            <p
              role={testMessage.type === 'error' ? 'alert' : 'status'}
              className={`text-xs font-medium ${
                testMessage.type === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {testMessage.text}
            </p>
          )}
        </div>
      </Card>

      {/* Safe JSON Backup Export */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Αντίγραφα Ασφαλείας (Backup)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Λήψη ασφαλούς αντιγράφου JSON με τα κλινικά δεδομένα (χωρίς κωδικούς πρόσβασης ή μυστικά).
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            loading={exporting}
            onClick={handleExportJson}
            className="w-full sm:w-auto shrink-0"
          >
            Εξαγωγή Δεδομένων (JSON Backup)
          </Button>
        </div>
        {exportMessage.text && (
          <p
            role={exportMessage.type === 'error' ? 'alert' : 'status'}
            className={`text-xs font-medium ${
              exportMessage.type === 'error'
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {exportMessage.text}
          </p>
        )}
      </Card>
    </form>
  );
};

export default TenantSettingsPage;
