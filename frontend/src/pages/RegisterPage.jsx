import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { Button, Card, Input, ThemeToggle } from '../components/ui';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { settings } = useTenant();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    username: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        username: formData.username,
        password: formData.password,
      });
      setSuccess('Η εγγραφή ολοκληρώθηκε! Μετάβαση στη σύνδεση...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Η εγγραφή απέτυχε. Παρακαλώ δοκιμάστε ξανά.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-12">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md p-6 sm:p-8 rounded-2xl">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-[#0F766E] dark:text-[#14B8A6]">
            {settings?.clinicName || 'VetCloud'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Δημιουργία λογαριασμού</p>
        </div>

        {success && (
          <div
            role="status"
            className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm text-center font-medium"
          >
            {success}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm text-center font-medium"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="firstName"
              name="firstName"
              label="Όνομα"
              type="text"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="π.χ. Ελένη"
              required
            />
            <Input
              id="lastName"
              name="lastName"
              label="Επώνυμο"
              type="text"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="π.χ. Παπαδοπούλου"
              required
            />
          </div>

          <Input
            id="username"
            name="username"
            label="Όνομα χρήστη"
            type="text"
            value={formData.username}
            onChange={handleChange}
            placeholder="Επιλέξτε όνομα χρήστη"
            required
          />

          <Input
            id="email"
            name="email"
            label="Email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="email@clinic.gr"
            required
          />

          <Input
            id="password"
            name="password"
            label="Κωδικός πρόσβασης"
            type="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Δημιουργήστε κωδικό"
            required
          />

          <Button type="submit" loading={submitting} className="w-full mt-2">
            Δημιουργία λογαριασμού
          </Button>
        </form>

        <div className="text-center mt-6">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Έχετε ήδη λογαριασμό;{' '}
            <Link
              to="/login"
              className="text-[#0F766E] dark:text-[#14B8A6] hover:underline font-semibold"
            >
              Σύνδεση
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};

export default RegisterPage;
