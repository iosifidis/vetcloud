import { Button, Input } from '../ui';
import { SPECIES_OPTIONS, SEX_OPTIONS } from '../../constants/appointments';

const SPECIES_LABELS_GR = {
  DOG: 'Σκύλος',
  CAT: 'Γάτα',
  RABBIT: 'Κουνέλι',
  BIRD: 'Πτηνό',
  OTHER: 'Άλλο',
};

const SEX_LABELS_GR = {
  MALE: 'Αρσενικό',
  FEMALE: 'Θηλυκό',
};

const PatientForm = ({ formData, onChange, onSubmit, onCancel, isEdit = false, saving = false }) => {
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    onChange(name, type === 'checkbox' ? checked : value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          id="pf-name"
          name="name"
          label="Όνομα Ζώου *"
          value={formData.name || ''}
          onChange={handleChange}
          required
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="pf-species" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Είδος *
          </label>
          <select
            id="pf-species"
            name="species"
            value={formData.species || ''}
            onChange={handleChange}
            required
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 dark:focus:ring-[#14B8A6]/25"
          >
            <option value="">Επιλέξτε είδος</option>
            {SPECIES_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {SPECIES_LABELS_GR[opt.value] || opt.label}
              </option>
            ))}
          </select>
        </div>

        <Input
          id="pf-breed"
          name="breed"
          label="Φυλή"
          value={formData.breed || ''}
          onChange={handleChange}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="pf-sex" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Φύλο
          </label>
          <select
            id="pf-sex"
            name="sex"
            value={formData.sex || ''}
            onChange={handleChange}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 dark:focus:ring-[#14B8A6]/25"
          >
            <option value="">Επιλέξτε φύλο</option>
            {SEX_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {SEX_LABELS_GR[opt.value] || opt.label}
              </option>
            ))}
          </select>
        </div>

        <Input
          id="pf-birthDate"
          name="birthDate"
          type="date"
          label="Ημ. Γέννησης"
          value={formData.birthDate || ''}
          onChange={handleChange}
        />

        <Input
          id="pf-weight"
          name="weight"
          type="number"
          step="0.1"
          min="0"
          label="Βάρος (kg)"
          value={formData.weight ?? ''}
          onChange={handleChange}
          className="font-mono tabular-nums"
        />

        <div>
          <Input
            id="pf-microchipNumber"
            name="microchipNumber"
            label="Microchip"
            value={formData.microchipNumber || ''}
            onChange={handleChange}
            className="font-mono tabular-nums"
          />
        </div>

        <div>
          <Input
            id="pf-passportNumber"
            name="passportNumber"
            label="Αριθμός Διαβατηρίου"
            value={formData.passportNumber || ''}
            onChange={handleChange}
            className="font-mono tabular-nums"
          />
        </div>
      </div>

      <label className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Στειρωμένο
        </span>
        <input
          type="checkbox"
          name="isSterilized"
          checked={Boolean(formData.isSterilized)}
          onChange={handleChange}
          className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
        />
      </label>

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Ακύρωση
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? 'Ενημέρωση' : 'Προσθήκη Ζώου'}
        </Button>
      </div>
    </form>
  );
};

export default PatientForm;
