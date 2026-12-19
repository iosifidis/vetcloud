import { Button, Input } from '../ui';

const SPECIES_OPTIONS = [
  { value: 'DOG', label: 'Σκύλος' },
  { value: 'CAT', label: 'Γάτα' },
  { value: 'RABBIT', label: 'Κουνέλι' },
  { value: 'BIRD', label: 'Πτηνό' },
  { value: 'OTHER', label: 'Άλλο' },
];

const ClientForm = ({
  formData,
  onChange,
  onSubmit,
  onCancel,
  isEdit = false,
  saving = false,
  addInitialPet = false,
  onToggleInitialPet,
  initialPet = {},
  onInitialPetChange,
}) => {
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
          id="cf-firstName"
          name="firstName"
          label="Όνομα *"
          value={formData.firstName || ''}
          onChange={handleChange}
          required
        />
        <Input
          id="cf-lastName"
          name="lastName"
          label="Επώνυμο *"
          value={formData.lastName || ''}
          onChange={handleChange}
          required
        />
        <Input
          id="cf-email"
          name="email"
          type="email"
          label="Email *"
          value={formData.email || ''}
          onChange={handleChange}
          required
        />
        <Input
          id="cf-phone"
          name="phone"
          type="tel"
          label="Τηλέφωνο"
          value={formData.phone || ''}
          onChange={handleChange}
          className="font-mono tabular-nums"
        />
        <div className="sm:col-span-2">
          <Input
            id="cf-address"
            name="address"
            label="Διεύθυνση"
            value={formData.address || ''}
            onChange={handleChange}
          />
        </div>
        <Input
          id="cf-afm"
          name="afm"
          label="ΑΦΜ"
          value={formData.afm || ''}
          onChange={handleChange}
          className="font-mono tabular-nums"
        />
        <Input
          id="cf-adt"
          name="adt"
          label="ΑΔΤ"
          value={formData.adt || ''}
          onChange={handleChange}
          className="font-mono tabular-nums"
        />
      </div>

      {/* Touch-friendly switches */}
      <div className="space-y-2 pt-2">
        <label className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Φροντιστής Αδέσποτων
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-checked={Boolean(formData.isStrayCaretaker)}
            name="isStrayCaretaker"
            checked={Boolean(formData.isStrayCaretaker)}
            onChange={handleChange}
            className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
          />
        </label>

        <label className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Συγκατάθεση GDPR
          </span>
          <input
            type="checkbox"
            name="gdprConsent"
            checked={Boolean(formData.gdprConsent)}
            onChange={handleChange}
            className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
          />
        </label>
      </div>

      {/* Optional Initial Pet on Create */}
      {!isEdit && onToggleInitialPet && (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-3">
          <label className="flex items-center justify-between min-h-[44px] px-4 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/30 cursor-pointer">
            <span className="text-sm font-semibold text-[#0F766E] dark:text-[#14B8A6]">
              + Προσθήκη πρώτου κατοικιδίου τώρα
            </span>
            <input
              type="checkbox"
              checked={addInitialPet}
              onChange={(e) => onToggleInitialPet(e.target.checked)}
              className="h-5 w-5 rounded accent-[#0F766E] dark:accent-[#14B8A6]"
            />
          </label>

          {addInitialPet && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <Input
                id="init-pet-name"
                label="Όνομα Ζώου *"
                value={initialPet.name || ''}
                onChange={(e) => onInitialPetChange('name', e.target.value)}
                required={addInitialPet}
              />
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="init-pet-species"
                  className="text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Είδος *
                </label>
                <select
                  id="init-pet-species"
                  value={initialPet.species || 'DOG'}
                  onChange={(e) => onInitialPetChange('species', e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 dark:focus:ring-[#14B8A6]/25"
                >
                  {SPECIES_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                id="init-pet-breed"
                label="Φυλή"
                value={initialPet.breed || ''}
                onChange={(e) => onInitialPetChange('breed', e.target.value)}
              />
              <Input
                id="init-pet-microchip"
                label="Microchip"
                value={initialPet.microchipNumber || ''}
                onChange={(e) => onInitialPetChange('microchipNumber', e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Ακύρωση
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? 'Ενημέρωση' : 'Αποθήκευση'}
        </Button>
      </div>
    </form>
  );
};

export default ClientForm;
