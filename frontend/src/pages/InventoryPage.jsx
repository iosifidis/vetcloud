import { useCallback, useEffect, useMemo, useState } from 'react';
import { inventoryAPI } from '../api';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const CATEGORY_LABELS = {
  VACCINE: 'Εμβόλια',
  MEDICATION: 'Φάρμακα',
  SUPPLY: 'Αναλώσιμα',
  FOOD: 'Τροφές',
};

const STATUS_META = {
  EXPIRED: { label: 'Ληγμένο', variant: 'danger' },
  LOW_STOCK: { label: 'Χαμηλό Απόθεμα', variant: 'danger' },
  EXPIRING_SOON: { label: 'Λήγει Σύντομα', variant: 'warning' },
  OK: { label: 'Επαρκές', variant: 'success' },
};

const formatDateGR = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('el-GR');
};

const EMPTY_ITEM = {
  name: '',
  category: 'MEDICATION',
  sku: '',
  unit: 'τεμ.',
  quantity: '0',
  minStockThreshold: '5',
  lotNumber: '',
  expiryDate: '',
  unitPrice: '0',
  notes: '',
};

const EMPTY_MOVEMENT = {
  movementType: 'IN',
  quantityDelta: '1',
  reason: '',
};

const InventoryPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'LOW_STOCK' | 'VACCINE' | 'MEDICATION' | 'SUPPLY'
  const [searchTerm, setSearchTerm] = useState('');

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(EMPTY_ITEM);
  const [savingItem, setSavingItem] = useState(false);
  const [modalError, setModalError] = useState('');

  const [movementTarget, setMovementTarget] = useState(null);
  const [movementForm, setMovementForm] = useState(EMPTY_MOVEMENT);
  const [savingMovement, setSavingMovement] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await inventoryAPI.list();
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Αποτυχία φόρτωσης αποθήκης.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const counts = useMemo(() => {
    return {
      all: items.length,
      lowStock: items.filter((i) => i.isLowStock || i.status === 'LOW_STOCK').length,
      vaccine: items.filter((i) => i.category === 'VACCINE').length,
      medication: items.filter((i) => i.category === 'MEDICATION').length,
      supply: items.filter((i) => i.category === 'SUPPLY').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (filterMode === 'LOW_STOCK' && !item.isLowStock && item.status !== 'LOW_STOCK') {
        return false;
      }
      if (['VACCINE', 'MEDICATION', 'SUPPLY'].includes(filterMode) && item.category !== filterMode) {
        return false;
      }
      if (!term) return true;
      return (
        (item.name || '').toLowerCase().includes(term) ||
        (item.lotNumber || '').toLowerCase().includes(term) ||
        (item.sku || '').toLowerCase().includes(term)
      );
    });
  }, [items, filterMode, searchTerm]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData(EMPTY_ITEM);
    setModalError('');
    setIsItemModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      category: item.category || 'MEDICATION',
      sku: item.sku || '',
      unit: item.unit || 'τεμ.',
      quantity: String(item.quantity ?? 0),
      minStockThreshold: String(item.minStockThreshold ?? 5),
      lotNumber: item.lotNumber || '',
      expiryDate: item.expiryDate ? String(item.expiryDate).slice(0, 10) : '',
      unitPrice: String(item.unitPrice ?? 0),
      notes: item.notes || '',
    });
    setModalError('');
    setIsItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setModalError('Το όνομα είδους είναι υποχρεωτικό.');
      return;
    }

    setSavingItem(true);
    setModalError('');
    try {
      const payload = {
        name: formData.name.trim(),
        category: formData.category,
        sku: formData.sku.trim(),
        unit: formData.unit.trim() || 'τεμ.',
        quantity: Number(formData.quantity || 0),
        minStockThreshold: Number(formData.minStockThreshold || 5),
        lotNumber: formData.lotNumber.trim(),
        expiryDate: formData.expiryDate || '',
        unitPrice: Number(formData.unitPrice || 0),
        notes: formData.notes.trim(),
      };

      if (editingItem) {
        await inventoryAPI.update(editingItem.id, payload);
      } else {
        await inventoryAPI.create(payload);
      }
      setIsItemModalOpen(false);
      await loadItems();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία αποθήκευσης είδους.');
    } finally {
      setSavingItem(false);
    }
  };

  const openMovementModal = (item) => {
    setMovementTarget(item);
    setMovementForm(EMPTY_MOVEMENT);
    setModalError('');
  };

  const handleSaveMovement = async (e) => {
    e.preventDefault();
    if (!movementTarget) return;

    setSavingMovement(true);
    setModalError('');
    try {
      await inventoryAPI.addMovement(movementTarget.id, {
        movementType: movementForm.movementType,
        quantityDelta: Number(movementForm.quantityDelta),
        reason: movementForm.reason.trim(),
      });
      setMovementTarget(null);
      await loadItems();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία καταχώρησης κίνησης.');
    } finally {
      setSavingMovement(false);
    }
  };

  const handleDelete = async (id) => {
    await inventoryAPI.remove(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Αποθήκη & Φάρμακα
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Διαχείριση αποθέματος, παρτίδων (Lot), ημερομηνιών λήξης και κινήσεων
          </p>
        </div>
        <Button pill onClick={openCreateModal} className="w-full sm:w-auto shrink-0">
          + Νέο Είδος
        </Button>
      </div>

      {/* Search & Filter Pills */}
      <div className="space-y-3">
        <Input
          aria-label="Αναζήτηση αποθήκης"
          placeholder="Αναζήτηση με όνομα, Lot ή SKU..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'ALL', label: `Όλα (${counts.all})` },
            { id: 'LOW_STOCK', label: `Χαμηλό Απόθεμα (${counts.lowStock})` },
            { id: 'VACCINE', label: `Εμβόλια (${counts.vaccine})` },
            { id: 'MEDICATION', label: `Φάρμακα (${counts.medication})` },
            { id: 'SUPPLY', label: `Αναλώσιμα (${counts.supply})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterMode(pill.id)}
              className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                filterMode === pill.id
                  ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {pill.label}
            </button>
          ))}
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
          Φόρτωση αποθήκης...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Δεν βρέθηκαν είδη αποθήκης.
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {filtered.map((item) => {
              const statusMeta = STATUS_META[item.status] || STATUS_META.OK;
              return (
                <Card key={item.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {CATEGORY_LABELS[item.category] || item.category}
                          {item.lotNumber ? ` · Lot: ${item.lotNumber}` : ''}
                        </p>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                      <div>
                        <span className="text-slate-400 block">Απόθεμα</span>
                        <span className="font-mono tabular-nums font-semibold">
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Λήξη</span>
                        <span className="font-mono tabular-nums">{formatDateGR(item.expiryDate)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Τιμή</span>
                        <span className="font-mono tabular-nums">€ {Number(item.unitPrice || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <Button size="sm" variant="primary" onClick={() => openMovementModal(item)}>
                      Παραλαβή / Εξαγωγή
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openEditModal(item)}>
                      Επεξεργασία
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 dark:text-red-400 ml-auto"
                      onClick={() => handleDelete(item.id)}
                    >
                      Διαγραφή
                    </Button>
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
                      Είδος / Σκεύασμα
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Κατηγορία
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Παρτίδα (Lot)
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Απόθεμα
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ημ. Λήξης
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Τιμή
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
                  {filtered.map((item) => {
                    const statusMeta = STATUS_META[item.status] || STATUS_META.OK;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 whitespace-nowrap font-semibold text-sm text-slate-900 dark:text-white">
                          {item.name}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                          {CATEGORY_LABELS[item.category] || item.category}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {item.lotNumber || '—'}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-900 dark:text-white">
                          {item.quantity} {item.unit}
                          <span className="text-xs text-slate-400 ml-1">(min {item.minStockThreshold})</span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatDateGR(item.expiryDate)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          € {Number(item.unitPrice || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-right">
                          <div className="inline-flex gap-2">
                            <Button size="sm" variant="primary" onClick={() => openMovementModal(item)}>
                              Κίνηση
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => openEditModal(item)}>
                              Επεξεργασία
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 dark:text-red-400"
                              onClick={() => handleDelete(item.id)}
                            >
                              Διαγραφή
                            </Button>
                          </div>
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

      {/* Create / Edit Item Modal */}
      <BottomSheetModal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        title={editingItem ? 'Επεξεργασία Είδους' : 'Νέο Είδος Αποθήκης'}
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

        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="inv-name"
              label="Όνομα Είδους *"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              required
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="inv-category" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Κατηγορία
              </label>
              <select
                id="inv-category"
                value={formData.category}
                onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="MEDICATION">Φάρμακα</option>
                <option value="VACCINE">Εμβόλια</option>
                <option value="SUPPLY">Αναλώσιμα</option>
                <option value="FOOD">Τροφές</option>
              </select>
            </div>

            <Input
              id="inv-unit"
              label="Μονάδα"
              value={formData.unit}
              onChange={(e) => setFormData((p) => ({ ...p, unit: e.target.value }))}
            />

            {!editingItem && (
              <Input
                id="inv-qty"
                type="number"
                min="0"
                label="Αρχικό Απόθεμα"
                value={formData.quantity}
                onChange={(e) => setFormData((p) => ({ ...p, quantity: e.target.value }))}
                className="font-mono tabular-nums"
              />
            )}

            <Input
              id="inv-threshold"
              type="number"
              min="0"
              label="Ελάχιστο Όριο"
              value={formData.minStockThreshold}
              onChange={(e) => setFormData((p) => ({ ...p, minStockThreshold: e.target.value }))}
              className="font-mono tabular-nums"
            />

            <Input
              id="inv-lot"
              label="Αρ. Παρτίδας (Lot)"
              value={formData.lotNumber}
              onChange={(e) => setFormData((p) => ({ ...p, lotNumber: e.target.value }))}
              className="font-mono tabular-nums"
            />

            <Input
              id="inv-expiry"
              type="date"
              label="Ημ. Λήξης"
              value={formData.expiryDate}
              onChange={(e) => setFormData((p) => ({ ...p, expiryDate: e.target.value }))}
            />

            <Input
              id="inv-price"
              type="number"
              step="0.01"
              min="0"
              label="Τιμή Μονάδας (€)"
              value={formData.unitPrice}
              onChange={(e) => setFormData((p) => ({ ...p, unitPrice: e.target.value }))}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsItemModalOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={savingItem}>
              Αποθήκευση
            </Button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Stock Movement Modal */}
      <BottomSheetModal
        isOpen={Boolean(movementTarget)}
        onClose={() => setMovementTarget(null)}
        title={movementTarget ? `Κίνηση Αποθέματος · ${movementTarget.name}` : 'Κίνηση Αποθέματος'}
        size="md"
      >
        {modalError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
          >
            {modalError}
          </div>
        )}

        <form onSubmit={handleSaveMovement} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="mv-type" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Τύπος Κίνησης
            </label>
            <select
              id="mv-type"
              value={movementForm.movementType}
              onChange={(e) => setMovementForm((p) => ({ ...p, movementType: e.target.value }))}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
            >
              <option value="IN">Παραλαβή (+)</option>
              <option value="OUT">Χορήγηση / Εξαγωγή (-)</option>
              <option value="ADJUST">Διόρθωση (+/-)</option>
            </select>
          </div>

          <Input
            id="mv-delta"
            type="number"
            label="Ποσότητα *"
            value={movementForm.quantityDelta}
            onChange={(e) => setMovementForm((p) => ({ ...p, quantityDelta: e.target.value }))}
            className="font-mono tabular-nums"
            required
          />

          <Input
            id="mv-reason"
            label="Αιτιολογία"
            placeholder="π.χ. Νέα παραλαβή προμηθευτή"
            value={movementForm.reason}
            onChange={(e) => setMovementForm((p) => ({ ...p, reason: e.target.value }))}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setMovementTarget(null)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={savingMovement}>
              Καταχώρηση Κίνησης
            </Button>
          </div>
        </form>
      </BottomSheetModal>
    </div>
  );
};

export default InventoryPage;
