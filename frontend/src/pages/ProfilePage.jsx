import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { usersAPI } from '../api';
import { Badge, Button, Card, Input, ThemeToggle } from '../components/ui';

const ROLE_LABELS = {
  ADMIN: 'Διαχειριστής / ADMIN',
  ROLE_ADMIN: 'Διαχειριστής / ADMIN',
  VET: 'Κτηνίατρος / VET',
  CLIENT: 'Πελάτης / CLIENT',
};

const ProfilePage = () => {
  const { user, login, token } = useAuth();
  const { isDark } = useTheme();

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    specialty: user?.specialty || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwMessage, setPwMessage] = useState({ type: '', text: '' });
  const [pushStatus, setPushStatus] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!user?.id) return;

    setMessage({ type: '', text: '' });
    setSaving(true);

    try {
      const response = await usersAPI.update(user.id, {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        specialty: formData.specialty,
      });

      const updatedUser = {
        ...user,
        firstName: response.data?.firstName ?? formData.firstName,
        lastName: response.data?.lastName ?? formData.lastName,
        email: response.data?.email ?? formData.email,
        specialty: response.data?.specialty ?? formData.specialty,
      };
      if (token) {
        login(updatedUser, token);
      }
      setMessage({ type: 'success', text: 'Τα στοιχεία προφίλ ενημερώθηκαν επιτυχώς.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Αποτυχία ενημέρωσης προφίλ.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMessage({ type: '', text: '' });

    if (pwForm.newPassword.length < 8) {
      setPwMessage({ type: 'error', text: 'Ο νέος κωδικός πρέπει να έχει τουλάχιστον 8 χαρακτήρες.' });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMessage({ type: 'error', text: 'Οι νέοι κωδικοί δεν ταιριάζουν.' });
      return;
    }

    setSavingPw(true);
    try {
      await usersAPI.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMessage({ type: 'success', text: 'Ο κωδικός πρόσβασης ενημερώθηκε επιτυχώς.' });
    } catch (err) {
      setPwMessage({
        type: 'error',
        text: err.response?.data?.message || 'Αποτυχία αλλαγής κωδικού.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  const handleEnablePush = async () => {
    setPushStatus('');
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      setPushStatus('Οι ειδοποιήσεις Push δεν υποστηρίζονται από αυτόν τον περιηγητή.');
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      if (permission !== 'granted') {
        setPushStatus('Η άδεια ειδοποιήσεων απορρίφθηκε.');
        return;
      }
      await navigator.serviceWorker.register('/sw.js');
      setPushStatus('Το Service Worker καταχωρήθηκε και οι ειδοποιήσεις ενεργοποιήθηκαν.');
    } catch {
      setPushStatus('Αδυναμία ενεργοποίησης ειδοποιήσεων Push σε αυτό το περιβάλλον.');
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        Φόρτωση προφίλ...
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Προφίλ Ιατρού & Ρυθμίσεις
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Διαχείριση προσωπικών στοιχείων, κωδικού και προτιμήσεων εμφάνισης
          </p>
        </div>
        <Badge variant="primary">{ROLE_LABELS[user.role] || user.role || 'VET'}</Badge>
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

      {/* Personal Details Card */}
      <Card>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Προσωπικά Στοιχεία
        </h2>
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="firstName"
              name="firstName"
              label="Όνομα"
              type="text"
              value={formData.firstName}
              onChange={handleChange}
            />
            <Input
              id="lastName"
              name="lastName"
              label="Επώνυμο"
              type="text"
              value={formData.lastName}
              onChange={handleChange}
            />
            <Input
              id="email"
              name="email"
              label="Email Επικοινωνίας"
              type="email"
              value={formData.email}
              onChange={handleChange}
            />
            <Input
              id="specialty"
              name="specialty"
              label="Ειδικότητα"
              type="text"
              placeholder="π.χ. Παθολογία & Χειρουργική"
              value={formData.specialty}
              onChange={handleChange}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={saving}>
              Αποθήκευση Αλλαγών
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password Card */}
      <Card>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Αλλαγή Κωδικού
        </h2>

        {pwMessage.text && (
          <div
            role={pwMessage.type === 'error' ? 'alert' : 'status'}
            className={`mb-4 p-3.5 rounded-xl border text-sm font-medium ${
              pwMessage.type === 'error'
                ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {pwMessage.text}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <Input
            id="currentPassword"
            label="Τρέχων Κωδικός *"
            type="password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="newPassword"
              label="Νέος Κωδικός *"
              type="password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
            <Input
              id="confirmPassword"
              label="Επιβεβαίωση Νέου Κωδικού *"
              type="password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              required
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="secondary" loading={savingPw}>
              Ενημέρωση Κωδικού
            </Button>
          </div>
        </form>
      </Card>

      {/* Push Notifications Card */}
      <Card className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Ειδοποιήσεις Push (Tablet / Κινητό)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Ενεργοποίηση ειδοποιήσεων συσκευής μέσω PWA Service Worker
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={handleEnablePush}>
            Ενεργοποίηση Push
          </Button>
        </div>
        {pushStatus && (
          <p role="status" className="text-xs font-medium text-[#0F766E] dark:text-[#14B8A6]">
            {pushStatus}
          </p>
        )}
      </Card>

      {/* Appearance Card */}
      <Card className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Εμφάνιση Εφαρμογής
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Επιλογή φωτεινού ή σκοτεινού θέματος ({isDark ? 'Σκοτεινό' : 'Φωτεινό'})
          </p>
        </div>
        <ThemeToggle />
      </Card>
    </div>
  );
};

export default ProfilePage;
