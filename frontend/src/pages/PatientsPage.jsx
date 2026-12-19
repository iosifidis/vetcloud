import { useMemo, useState } from 'react';
import PatientHistoryModal from '../components/PatientHistoryModal';
import { usePatients } from '../hooks';
import { Badge, Button, Card, Input } from '../components/ui';

const SPECIES_LABELS_GR = {
  DOG: 'Σκύλος',
  CAT: 'Γάτα',
  RABBIT: 'Κουνέλι',
  BIRD: 'Πτηνό',
  OTHER: 'Άλλο',
};

const PatientsPage = () => {
  const { patients, loading, error } = usePatients();
  const [searchTerm, setSearchTerm] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('ALL'); // 'ALL' | 'DOG' | 'CAT'
  const [selectedPatient, setSelectedPatient] = useState(null);

  const dogCount = useMemo(
    () => patients.filter((p) => p.species === 'DOG').length,
    [patients]
  );
  const catCount = useMemo(
    () => patients.filter((p) => p.species === 'CAT').length,
    [patients]
  );

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return patients.filter((p) => {
      if (speciesFilter !== 'ALL' && p.species !== speciesFilter) {
        return false;
      }
      if (!term) return true;
      const ownerFull = `${p.ownerFirstName || ''} ${p.ownerLastName || ''}`.toLowerCase();
      return (
        (p.name || '').toLowerCase().includes(term) ||
        (p.species || '').toLowerCase().includes(term) ||
        (p.breed || '').toLowerCase().includes(term) ||
        (p.microchipNumber || '').toLowerCase().includes(term) ||
        ownerFull.includes(term)
      );
    });
  }, [patients, searchTerm, speciesFilter]);

  const handleViewHistory = (patient) => {
    setSelectedPatient({
      ...patient,
      ownerName: `${patient.ownerFirstName || ''} ${patient.ownerLastName || ''}`.trim(),
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Ασθενείς</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Αναζήτηση καρτέλας ασθενούς, microchip και ιατρικού ιστορικού
        </p>
      </div>

      {/* Full-width Search & Species Filter Pills */}
      <div className="space-y-3">
        <Input
          aria-label="Αναζήτηση ασθενών"
          placeholder="Αναζήτηση με όνομα, είδος, φυλή, ιδιοκτήτη ή Microchip..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSpeciesFilter('ALL')}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              speciesFilter === 'ALL'
                ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Όλα ({patients.length})
          </button>
          <button
            type="button"
            onClick={() => setSpeciesFilter('DOG')}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              speciesFilter === 'DOG'
                ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Σκύλος ({dogCount})
          </button>
          <button
            type="button"
            onClick={() => setSpeciesFilter('CAT')}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              speciesFilter === 'CAT'
                ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Γάτα ({catCount})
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
          Φόρτωση ασθενών...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          {searchTerm ? 'Δεν βρέθηκαν ασθενείς με αυτά τα κριτήρια.' : 'Δεν υπάρχουν καταχωρημένοι ασθενείς.'}
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {filtered.map((patient) => (
              <Card key={patient.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {patient.name}
                      </h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {SPECIES_LABELS_GR[patient.species] || patient.species}
                        {patient.breed ? ` · ${patient.breed}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {patient.isSterilized && <Badge variant="sage">Στειρωμένο</Badge>}
                      {patient.isDeceased && <Badge variant="neutral">Απεβίωσε</Badge>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Ιδιοκτήτης</span>
                      <span className="font-medium">
                        {patient.ownerFirstName} {patient.ownerLastName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Microchip</span>
                      <span className="font-mono tabular-nums">{patient.microchipNumber || '—'}</span>
                    </div>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  className="w-full"
                  onClick={() => handleViewHistory(patient)}
                >
                  Καρτέλα / Ιστορικό
                </Button>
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
                      Ασθενής
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Είδος / Φυλή
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ιδιοκτήτης
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Microchip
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
                  {filtered.map((patient) => (
                    <tr
                      key={patient.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-sm text-slate-900 dark:text-white">
                        {patient.name}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                        <span className="font-medium">
                          {SPECIES_LABELS_GR[patient.species] || patient.species}
                        </span>
                        {patient.breed ? ` · ${patient.breed}` : ''}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm font-medium text-[#0F766E] dark:text-[#14B8A6]">
                        {patient.ownerFirstName} {patient.ownerLastName}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {patient.microchipNumber || '—'}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          {patient.isSterilized && <Badge variant="sage">Στειρωμένο</Badge>}
                          {patient.isDeceased && <Badge variant="neutral">Απεβίωσε</Badge>}
                          {!patient.isSterilized && !patient.isDeceased && (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <Button size="sm" onClick={() => handleViewHistory(patient)}>
                          Ιστορικό
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* History Modal */}
      {selectedPatient && (
        <PatientHistoryModal
          patient={selectedPatient}
          onClose={() => setSelectedPatient(null)}
        />
      )}
    </div>
  );
};

export default PatientsPage;
