import { useMemo, useState } from 'react';
import { useClients } from '../hooks';
import { patientsAPI } from '../api';
import { ClientForm } from '../components/clients';
import { PatientForm } from '../components/patients';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const EMPTY_CLIENT = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  afm: '',
  adt: '',
  gdprConsent: false,
  isStrayCaretaker: false,
};

const EMPTY_PET = {
  name: '',
  species: 'DOG',
  breed: '',
  sex: '',
  birthDate: '',
  weight: '',
  microchipNumber: '',
  isSterilized: false,
};

const ClientsPage = () => {
  const { clients, loading, error, fetchClients, createClient, updateClient, deleteClient } = useClients();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'STRAY'

  // Client create/edit modal state
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [clientFormData, setClientFormData] = useState(EMPTY_CLIENT);
  const [addInitialPet, setAddInitialPet] = useState(false);
  const [initialPet, setInitialPet] = useState(EMPTY_PET);
  const [savingClient, setSavingClient] = useState(false);
  const [modalError, setModalError] = useState('');

  // Quick Add Pet modal state
  const [petTargetClient, setPetTargetClient] = useState(null);
  const [petFormData, setPetFormData] = useState(EMPTY_PET);
  const [savingPet, setSavingPet] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const strayCount = useMemo(
    () => clients.filter((c) => Boolean(c.isStrayCaretaker)).length,
    [clients]
  );

  const filteredClients = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return clients.filter((client) => {
      if (filterMode === 'STRAY' && !client.isStrayCaretaker) {
        return false;
      }
      if (!term) return true;
      const fullName = `${client.firstName || ''} ${client.lastName || ''}`.toLowerCase();
      return (
        fullName.includes(term) ||
        (client.phone || '').toLowerCase().includes(term) ||
        (client.afm || '').toLowerCase().includes(term) ||
        (client.email || '').toLowerCase().includes(term)
      );
    });
  }, [clients, filterMode, searchTerm]);

  const openCreateModal = () => {
    setEditingClient(null);
    setClientFormData(EMPTY_CLIENT);
    setAddInitialPet(false);
    setInitialPet(EMPTY_PET);
    setModalError('');
    setIsClientModalOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setClientFormData({
      firstName: client.firstName || '',
      lastName: client.lastName || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      afm: client.afm || '',
      adt: client.adt || '',
      gdprConsent: Boolean(client.gdprConsent),
      isStrayCaretaker: Boolean(client.isStrayCaretaker),
    });
    setAddInitialPet(false);
    setModalError('');
    setIsClientModalOpen(true);
  };

  const handleClientFieldChange = (name, value) => {
    setClientFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleInitialPetChange = (name, value) => {
    setInitialPet((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveClient = async (data) => {
    setSavingClient(true);
    setModalError('');
    try {
      if (editingClient) {
        await updateClient(editingClient.id, data);
      } else {
        const created = await createClient(data);
        if (addInitialPet && initialPet.name?.trim()) {
          await patientsAPI.create(created.id, {
            name: initialPet.name.trim(),
            species: initialPet.species || 'DOG',
            breed: initialPet.breed || '',
            microchipNumber: initialPet.microchipNumber || '',
          });
          await fetchClients();
        }
      }
      setIsClientModalOpen(false);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία αποθήκευσης πελάτη.');
    } finally {
      setSavingClient(false);
    }
  };

  const openAddPetModal = (client) => {
    setPetTargetClient(client);
    setPetFormData(EMPTY_PET);
    setModalError('');
  };

  const handleSavePet = async (data) => {
    if (!petTargetClient) return;
    setSavingPet(true);
    setModalError('');
    try {
      const payload = {
        ...data,
        weight: data.weight !== '' && data.weight !== null ? Number(data.weight) : null,
      };
      await patientsAPI.create(petTargetClient.id, payload);
      await fetchClients();
      setPetTargetClient(null);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία προσθήκης ζώου.');
    } finally {
      setSavingPet(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteClient(deleteTarget.id);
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
            Πελάτες & Ιδιοκτήτες
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Διαχείριση ιδιοκτητών, φροντιστών αδέσποτων και συνδεδεμένων ζώων
          </p>
        </div>

        <Button pill onClick={openCreateModal} className="w-full sm:w-auto shrink-0">
          + Νέος Πελάτης
        </Button>
      </div>

      {/* Search & Filter Pills */}
      <div className="space-y-3">
        <Input
          aria-label="Αναζήτηση πελατών"
          placeholder="Αναζήτηση με όνομα, τηλέφωνο, email ή ΑΦΜ..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterMode('ALL')}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              filterMode === 'ALL'
                ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Όλοι ({clients.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('STRAY')}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              filterMode === 'STRAY'
                ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Φροντιστές Αδέσποτων ({strayCount})
          </button>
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

      {loading ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Φόρτωση πελατών...
        </Card>
      ) : filteredClients.length === 0 ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Δεν βρέθηκαν πελάτες.
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {filteredClients.map((client) => (
              <Card key={client.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {client.firstName} {client.lastName}
                      </h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{client.email}</p>
                    </div>
                    <Badge variant="neutral">
                      <span className="tabular-nums">{client.petCount ?? 0}</span> ζώα
                    </Badge>
                  </div>

                  {client.isStrayCaretaker && (
                    <div>
                      <Badge variant="amber">Φροντιστής Αδέσποτων</Badge>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Τηλέφωνο</span>
                      <span className="font-mono tabular-nums">{client.phone || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">ΑΦΜ</span>
                      <span className="font-mono tabular-nums">{client.afm || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <Button size="sm" variant="secondary" onClick={() => openEditModal(client)}>
                    Επεξεργασία
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => openAddPetModal(client)}>
                    + Ζώο
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 dark:text-red-400 ml-auto"
                    onClick={() => setDeleteTarget(client)}
                  >
                    Διαγραφή
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table (>= lg) */}
          <Card className="hidden lg:block p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ονοματεπώνυμο
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Τηλέφωνο
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Email
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      ΑΦΜ
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Κατοικίδια
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ενέργειες
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-[#111827]">
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {client.firstName} {client.lastName}
                        </div>
                        {client.isStrayCaretaker && (
                          <div className="mt-1">
                            <Badge variant="amber">Φροντιστής Αδέσποτων</Badge>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {client.phone || '—'}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                        {client.email}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {client.afm || '—'}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <Badge variant="neutral">
                          <span className="tabular-nums">{client.petCount ?? 0}</span> ζώα
                        </Badge>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button size="sm" variant="secondary" onClick={() => openEditModal(client)}>
                            Επεξεργασία
                          </Button>
                          <Button size="sm" variant="primary" onClick={() => openAddPetModal(client)}>
                            + Ζώο
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 dark:text-red-400"
                            onClick={() => setDeleteTarget(client)}
                          >
                            Διαγραφή
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Create / Edit Client Modal */}
      <BottomSheetModal
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        title={editingClient ? 'Επεξεργασία Πελάτη' : 'Νέος Πελάτης'}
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
        <ClientForm
          formData={clientFormData}
          onChange={handleClientFieldChange}
          onSubmit={handleSaveClient}
          onCancel={() => setIsClientModalOpen(false)}
          isEdit={Boolean(editingClient)}
          saving={savingClient}
          addInitialPet={addInitialPet}
          onToggleInitialPet={setAddInitialPet}
          initialPet={initialPet}
          onInitialPetChange={handleInitialPetChange}
        />
      </BottomSheetModal>

      {/* Quick Add Pet Modal */}
      <BottomSheetModal
        isOpen={Boolean(petTargetClient)}
        onClose={() => setPetTargetClient(null)}
        title={
          petTargetClient
            ? `Νέο Ζώο για ${petTargetClient.firstName} ${petTargetClient.lastName}`
            : 'Νέο Ζώο'
        }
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
        <PatientForm
          formData={petFormData}
          onChange={(name, value) => setPetFormData((prev) => ({ ...prev, [name]: value }))}
          onSubmit={handleSavePet}
          onCancel={() => setPetTargetClient(null)}
          saving={savingPet}
        />
      </BottomSheetModal>

      {/* Delete Confirmation Modal */}
      <BottomSheetModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Διαγραφή Πελάτη"
        size="sm"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
          Είστε σίγουροι ότι θέλετε να διαγράψετε τον πελάτη{' '}
          <strong className="text-slate-900 dark:text-white">
            {deleteTarget?.firstName} {deleteTarget?.lastName}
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

export default ClientsPage;
