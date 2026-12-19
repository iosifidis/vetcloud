import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import api from '../api/client';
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

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'ROLE_ADMIN') {
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    let mounted = true;
    const fetchOIDC = async () => {
      try {
        const response = await api.get('/api/settings/oidc');
        if (!mounted) return;
        setOidcData({
          enabled: Boolean(response.data?.enabled),
          issuerUrl: response.data?.issuerUrl || '',
          clientId: response.data?.clientId || '',
          clientSecret: '',
          secretSet: Boolean(response.data?.secretSet),
        });
      } catch {
        // Optional OIDC config may not be initialized
      }
    };

    if (user && (user.role === 'ADMIN' || user.role === 'ROLE_ADMIN')) {
      fetchOIDC();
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

      {/* Email / SMTP Phase B Placeholder */}
      <Card className="border-dashed space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Email / SMTP Ειδοποιήσεις
          </h2>
          <Badge variant="neutral">Φάση B · TICKET-12</Badge>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Η ρύθμιση διακομιστή SMTP και τα δοκιμαστικά email υπενθυμίσεων θα προστεθούν στο επόμενο στάδιο (TICKET-12).
        </p>
      </Card>
    </form>
  );
};

export default TenantSettingsPage;
