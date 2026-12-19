import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUsers } from '../hooks';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const ROLE_META = {
  ADMIN: { label: 'Διαχειριστής / ADMIN', variant: 'amber' },
  ROLE_ADMIN: { label: 'Διαχειριστής / ADMIN', variant: 'amber' },
  VET: { label: 'Κτηνίατρος / VET', variant: 'primary' },
  CLIENT: { label: 'Πελάτης / CLIENT', variant: 'neutral' },
};

const EMPTY_USER = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  roleName: 'VET',
};

const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const { users, loading, error, createUser, toggleActive, deleteUser } = useUsers();

  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_USER);
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return users;
    return users.filter((u) => {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      return (
        fullName.includes(term) ||
        (u.username || '').toLowerCase().includes(term) ||
        (u.email || '').toLowerCase().includes(term)
      );
    });
  }, [users, searchTerm]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);
    setActionError('');
    try {
      await createUser(formData);
      setIsCreateOpen(false);
      setFormData(EMPTY_USER);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Αποτυχία δημιουργίας χρήστη.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (targetUser) => {
    if (targetUser.id === currentUser?.id) {
      setActionError('Δεν μπορείτε να απενεργοποιήσετε τον δικό σας λογαριασμό.');
      return;
    }
    setActionError('');
    try {
      await toggleActive(targetUser.id, targetUser.isActive);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Αποτυχία αλλαγής κατάστασης χρήστη.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError('');
    try {
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Αποτυχία διαγραφής χρήστη.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Διαχείριση Χρηστών
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Διαχείριση προσωπικού, ρόλων πρόσβασης και ενεργοποίησης λογαριασμών
          </p>
        </div>

        <Button
          pill
          onClick={() => {
            setActionError('');
            setFormData(EMPTY_USER);
            setIsCreateOpen(true);
          }}
          className="w-full sm:w-auto shrink-0"
        >
          + Νέος Χρήστης
        </Button>
      </div>

      {/* Full-width Search */}
      <Input
        aria-label="Αναζήτηση χρηστών"
        placeholder="Αναζήτηση με ονοματεπώνυμο, username ή email..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      {(error || actionError) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
        >
          {error || actionError}
        </div>
      )}

      {loading ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Φόρτωση χρηστών...
        </Card>
      ) : filteredUsers.length === 0 ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Δεν βρέθηκαν χρήστες.
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {filteredUsers.map((u) => {
              const roleMeta = ROLE_META[u.roleName] || { label: u.roleName, variant: 'neutral' };
              const isSelf = u.id === currentUser?.id;

              return (
                <Card key={u.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                          {u.firstName} {u.lastName}
                        </h2>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          @{u.username}
                        </p>
                      </div>
                      <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{u.email || '—'}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer">
                      <input
                        type="checkbox"
                        role="switch"
                        aria-checked={Boolean(u.isActive)}
                        aria-label={`Ενεργός λογαριασμός ${u.username}`}
                        checked={Boolean(u.isActive)}
                        disabled={isSelf}
                        onChange={() => handleToggleActive(u)}
                        className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
                      />
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {u.isActive ? 'Ενεργός' : 'Ανενεργός'}
                      </span>
                    </label>

                    {!isSelf && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 dark:text-red-400"
                        onClick={() => setDeleteTarget(u)}
                      >
                        Διαγραφή
                      </Button>
                    )}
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
                      Χρήστης
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Email
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ρόλος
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
                  {filteredUsers.map((u) => {
                    const roleMeta = ROLE_META[u.roleName] || { label: u.roleName, variant: 'neutral' };
                    const isSelf = u.id === currentUser?.id;

                    return (
                      <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">
                            {u.firstName} {u.lastName}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            @{u.username}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                          {u.email || '—'}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer">
                            <input
                              type="checkbox"
                              role="switch"
                              aria-checked={Boolean(u.isActive)}
                              checked={Boolean(u.isActive)}
                              disabled={isSelf}
                              onChange={() => handleToggleActive(u)}
                              className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
                            />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                              {u.isActive ? 'Ενεργός' : 'Ανενεργός'}
                            </span>
                          </label>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-right">
                          {!isSelf && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 dark:text-red-400"
                              onClick={() => setDeleteTarget(u)}
                            >
                              Διαγραφή
                            </Button>
                          )}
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

      {/* Create User Modal */}
      <BottomSheetModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Νέος Χρήστης"
        size="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="u-firstName"
              label="Όνομα *"
              value={formData.firstName}
              onChange={(e) => setFormData((p) => ({ ...p, firstName: e.target.value }))}
              required
            />
            <Input
              id="u-lastName"
              label="Επώνυμο *"
              value={formData.lastName}
              onChange={(e) => setFormData((p) => ({ ...p, lastName: e.target.value }))}
              required
            />
            <Input
              id="u-username"
              label="Όνομα χρήστη *"
              value={formData.username}
              onChange={(e) => setFormData((p) => ({ ...p, username: e.target.value }))}
              required
            />
            <Input
              id="u-email"
              type="email"
              label="Email *"
              value={formData.email}
              onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
              required
            />
            <Input
              id="u-password"
              type="password"
              label="Κωδικός πρόσβασης *"
              value={formData.password}
              onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
              required
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="u-role" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Ρόλος *
              </label>
              <select
                id="u-role"
                value={formData.roleName}
                onChange={(e) => setFormData((p) => ({ ...p, roleName: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="VET">Κτηνίατρος (VET)</option>
                <option value="ADMIN">Διαχειριστής (ADMIN)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={creating}>
              Δημιουργία Χρήστη
            </Button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Delete Confirmation Modal */}
      <BottomSheetModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Διαγραφή Χρήστη"
        size="sm"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
          Είστε σίγουροι ότι θέλετε να διαγράψετε τον χρήστη{' '}
          <strong className="text-slate-900 dark:text-white">
            {deleteTarget?.firstName} {deleteTarget?.lastName} (@{deleteTarget?.username})
          </strong>
          ;
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Ακύρωση
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
            Διαγραφή
          </Button>
        </div>
      </BottomSheetModal>
    </div>
  );
};

export default UsersPage;
