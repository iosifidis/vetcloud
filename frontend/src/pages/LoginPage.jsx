import { useMemo, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { authAPI } from '../api';
import api from '../api/client';
import { Button, Card, Input, ThemeToggle } from '../components/ui';

const OIDC_ERROR_MAP = {
  invalid_state: 'Η επαλήθευση ασφαλείας απέτυχε. Παρακαλώ δοκιμάστε ξανά.',
  missing_nonce: 'Σφάλμα ασφαλείας (nonce). Παρακαλώ δοκιμάστε ξανά.',
  oidc_disabled: 'Η υπηρεσία SSO δεν είναι ενεργοποιημένη.',
  provider_error: 'Αδυναμία σύνδεσης με τον πάροχο ταυτοποίησης (SSO).',
  exchange_failed: 'Η ταυτοποίηση με τον πάροχο απέτυχε.',
  user_error: 'Αδυναμία δημιουργίας/σύνδεσης λογαριασμού χρήστη.',
  token_error: 'Σφάλμα κατά την έκδοση του token συνεδρίας.',
};

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { settings, loading } = useTenant();
  const navigate = useNavigate();
  const location = useLocation();

  const oidcError = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const errParam = params.get('error');
    if (!errParam) return '';
    return OIDC_ERROR_MAP[errParam] || 'Παρουσιάστηκε άγνωστο σφάλμα κατά τη σύνδεση OIDC.';
  }, [location.search]);

  const error = submitError || oidcError;

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);

    try {
      const response = await authAPI.login({ username, password });
      const { accessToken, refreshToken, user } = response.data;
      login(user, accessToken, refreshToken);
      navigate('/');
    } catch (err) {
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        setSubmitError('Λάθος όνομα χρήστη ή κωδικός πρόσβασης');
      } else if (err.response && err.response.status === 404) {
        setSubmitError('Το endpoint σύνδεσης δεν βρέθηκε (Επικοινωνήστε με το διαχειριστή)');
      } else {
        setSubmitError('Σφάλμα διακομιστή. Παρακαλώ δοκιμάστε αργότερα.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOIDCLogin = () => {
    window.location.href = `${api.defaults.baseURL}/api/auth/oidc/login`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-500 dark:text-slate-400">
        Φόρτωση...
      </div>
    );
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Hero Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[#0F766E] dark:bg-[#0D9488] text-white">
        <div className="flex items-center gap-3">
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="h-10 w-10 rounded-xl bg-white/10 object-contain p-1" />
          ) : (
            <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-base">
              VC
            </div>
          )}
          <span className="text-xl font-bold tracking-tight">{settings?.clinicName || 'VetCloud'}</span>
        </div>

        <div className="max-w-md space-y-4">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Ήρεμη κλινική ροή, από το ραντεβού έως το ιατρικό ιστορικό.
          </h1>
          <p className="text-teal-100 text-base leading-relaxed">
            Σύγχρονη διαχείριση κτηνιατρικής κλινικής σχεδιασμένη για γρήγορη χρήση σε tablet, κινητό και υπολογιστή.
          </p>
        </div>

        <p className="text-xs text-teal-100/80">VetCare GR Clinical Workspace</p>
      </div>

      {/* Right / Main Login Area */}
      <div className="relative flex items-center justify-center p-4 sm:p-8">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>

        <Card className="w-full max-w-md p-6 sm:p-8 rounded-2xl">
          <div className="flex flex-col items-center text-center mb-6">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="h-14 w-auto mb-3 rounded-xl object-contain" />
            ) : (
              <div className="lg:hidden h-12 w-12 rounded-2xl bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-slate-950 flex items-center justify-center font-bold text-lg mb-3">
                VC
              </div>
            )}
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {settings?.clinicName || 'VetCloud'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Σύνδεση στο σύστημα</p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm font-medium text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              id="username"
              label="Όνομα χρήστη / Email"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <Input
              id="password"
              label="Κωδικός πρόσβασης"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button type="submit" loading={submitting} className="w-full mt-2">
              Σύνδεση
            </Button>
          </form>

          {settings?.oidcEnabled && (
            <div className="mt-5">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
                <span className="shrink mx-3 text-xs font-medium uppercase text-slate-400 dark:text-slate-500">
                  Ή εναλλακτικά
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={handleOIDCLogin}
                className="w-full mt-2"
              >
                Σύνδεση μέσω SSO (OIDC)
              </Button>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Δεν έχετε λογαριασμό;{' '}
              <Link
                to="/register"
                className="font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline"
              >
                Δημιουργία λογαριασμού
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
