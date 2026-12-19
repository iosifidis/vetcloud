import { useCallback, useEffect, useMemo, useState } from 'react';
import { billingAPI, clientsAPI } from '../api';
import ClientSearchDropdown from '../components/appointments/ClientSearchDropdown';
import { Badge, BottomSheetModal, Button, Card, Input } from '../components/ui';

const STATUS_META = {
  PENDING: { label: 'Εκκρεμεί', variant: 'warning' },
  PAID: { label: 'Εξοφλημένο', variant: 'success' },
  CANCELLED: { label: 'Ακυρωμένο', variant: 'danger' },
};

const MYDATA_META = {
  NOT_SENT: { label: 'Μη απεσταλμένο', variant: 'neutral' },
  READY: { label: 'Έτοιμο myDATA', variant: 'primary' },
  SENT: { label: 'Απεσταλμένο', variant: 'success' },
};

const DOC_TYPE_LABELS = {
  RECEIPT: 'Απόδειξη',
  INVOICE: 'Τιμολόγιο',
};

const PAYMENT_METHODS = [
  { id: 'POS', label: 'POS' },
  { id: 'CASH', label: 'Μετρητά' },
  { id: 'BANK_TRANSFER', label: 'Τράπεζα' },
];

const formatDateGR = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('el-GR');
};

const round2 = (n) => Math.round(n * 100) / 100;

const BillingPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');

  // Builder Modal state
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [docType, setDocType] = useState('RECEIPT');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState([{ description: '', quantity: '1', unitPrice: '0' }]);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [modalError, setModalError] = useState('');

  // Payment Modal state
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('POS');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  // Detail Modal state
  const [detailInvoice, setDetailInvoice] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invRes, cliRes] = await Promise.all([billingAPI.list(), clientsAPI.list()]);
      setInvoices(Array.isArray(invRes.data) ? invRes.data : []);
      setClients(Array.isArray(cliRes.data) ? cliRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Αποτυχία φόρτωσης παραστατικών.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const kpis = useMemo(() => {
    let paidTotal = 0;
    let pendingTotal = 0;
    let pendingCount = 0;
    let paidCount = 0;
    let cancelledCount = 0;

    invoices.forEach((inv) => {
      if (inv.status === 'PAID') {
        paidTotal += Number(inv.totalAmount || 0);
        paidCount += 1;
      } else if (inv.status === 'PENDING') {
        pendingTotal += Number(inv.totalAmount || 0);
        pendingCount += 1;
      } else if (inv.status === 'CANCELLED') {
        cancelledCount += 1;
      }
    });

    return {
      paidTotal: round2(paidTotal),
      pendingTotal: round2(pendingTotal),
      totalCount: invoices.length,
      pendingCount,
      paidCount,
      cancelledCount,
    };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    if (statusFilter === 'ALL') return invoices;
    return invoices.filter((inv) => inv.status === statusFilter);
  }, [invoices, statusFilter]);

  const builderTotals = useMemo(() => {
    const subtotal = round2(
      lineItems.reduce(
        (acc, it) => acc + Number(it.quantity || 0) * Number(it.unitPrice || 0),
        0
      )
    );
    const vatAmount = round2(subtotal * 0.24);
    const total = round2(subtotal + vatAmount);
    return { subtotal, vatAmount, total };
  }, [lineItems]);

  const openBuilder = () => {
    setSelectedClient(null);
    setDocType('RECEIPT');
    setNotes('');
    setLineItems([{ description: '', quantity: '1', unitPrice: '0' }]);
    setModalError('');
    setIsBuilderOpen(true);
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!selectedClient) {
      setModalError('Επιλέξτε πελάτη.');
      return;
    }
    const validItems = lineItems.filter((it) => it.description.trim() && Number(it.quantity) > 0);
    if (validItems.length === 0) {
      setModalError('Προσθέστε τουλάχιστον μία γραμμή υπηρεσίας ή φαρμάκου.');
      return;
    }

    setSavingInvoice(true);
    setModalError('');
    try {
      await billingAPI.create({
        clientId: selectedClient.id,
        documentType: docType,
        vatRate: 24,
        notes: notes.trim(),
        items: validItems.map((it) => ({
          description: it.description.trim(),
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice || 0),
        })),
      });
      setIsBuilderOpen(false);
      await loadData();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία έκδοσης παραστατικού.');
    } finally {
      setSavingInvoice(false);
    }
  };

  const openPaymentModal = (inv) => {
    setPaymentTarget(inv);
    setPaymentAmount(String(Number(inv.totalAmount || 0).toFixed(2)));
    setPaymentMethod('POS');
    setPaymentNotes('');
    setModalError('');
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    if (!paymentTarget) return;
    setSavingPayment(true);
    setModalError('');
    try {
      await billingAPI.addPayment(paymentTarget.id, {
        amount: Number(paymentAmount),
        method: paymentMethod,
        notes: paymentNotes.trim(),
      });
      setPaymentTarget(null);
      await loadData();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Αποτυχία καταχώρησης πληρωμής.');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleMyDataReady = async (inv) => {
    await billingAPI.markMyDataReady(inv.id);
    await loadData();
  };

  const handleCancel = async (inv) => {
    await billingAPI.cancel(inv.id);
    await loadData();
  };

  const handleViewDetails = async (inv) => {
    const res = await billingAPI.get(inv.id);
    setDetailInvoice(res.data);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Τιμολόγηση & Αποδείξεις
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Έκδοση αποδείξεων/τιμολογίων, εξόφληση POS και προετοιμασία myDATA
          </p>
        </div>
        <Button pill onClick={openBuilder} className="w-full sm:w-auto shrink-0">
          + Νέο Παραστατικό
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        <Card className="space-y-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Εξοφλημένα (€)
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 block">
            € {kpis.paidTotal.toFixed(2)}
          </span>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Εκκρεμή (€)
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 block">
            € {kpis.pendingTotal.toFixed(2)}
          </span>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Πλήθος Παραστατικών
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white block">
            {kpis.totalCount}
          </span>
        </Card>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'ALL', label: `Όλα (${kpis.totalCount})` },
          { id: 'PENDING', label: `Εκκρεμεί (${kpis.pendingCount})` },
          { id: 'PAID', label: `Εξοφλημένο (${kpis.paidCount})` },
          { id: 'CANCELLED', label: `Ακυρωμένο (${kpis.cancelledCount})` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setStatusFilter(pill.id)}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              statusFilter === pill.id
                ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {pill.label}
          </button>
        ))}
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
          Φόρτωση παραστατικών...
        </Card>
      ) : filteredInvoices.length === 0 ? (
        <Card className="text-center py-12 text-slate-500 dark:text-slate-400">
          Δεν υπάρχουν καταχωρημένα παραστατικά.
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {filteredInvoices.map((inv) => {
              const statusMeta = STATUS_META[inv.status] || STATUS_META.PENDING;
              const mydataMeta = MYDATA_META[inv.mydataStatus] || MYDATA_META.NOT_SENT;
              return (
                <Card key={inv.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-sm font-mono tabular-nums font-bold text-[#0F766E] dark:text-[#14B8A6]">
                          {inv.invoiceNumber}
                        </span>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {inv.clientName}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {DOC_TYPE_LABELS[inv.documentType] || inv.documentType}
                          {inv.clientAfm ? ` · ΑΦΜ ${inv.clientAfm}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <Badge variant={mydataMeta.variant}>{mydataMeta.label}</Badge>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-sm">
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatDateGR(inv.issueDate)}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        € {Number(inv.totalAmount || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    {inv.status === 'PENDING' && (
                      <Button size="sm" variant="primary" onClick={() => openPaymentModal(inv)}>
                        Εξόφληση
                      </Button>
                    )}
                    {inv.mydataStatus === 'NOT_SENT' && inv.status !== 'CANCELLED' && (
                      <Button size="sm" variant="secondary" onClick={() => handleMyDataReady(inv)}>
                        myDATA
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => handleViewDetails(inv)}>
                      Προβολή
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
                      Αριθμός
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Πελάτης / ΑΦΜ
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Τύπος
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ημερομηνία
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Σύνολο
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Κατάσταση
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      myDATA
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ενέργειες
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-[#111827]">
                  {filteredInvoices.map((inv) => {
                    const statusMeta = STATUS_META[inv.status] || STATUS_META.PENDING;
                    const mydataMeta = MYDATA_META[inv.mydataStatus] || MYDATA_META.NOT_SENT;
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 whitespace-nowrap font-mono tabular-nums font-semibold text-sm text-[#0F766E] dark:text-[#14B8A6]">
                          {inv.invoiceNumber}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">
                            {inv.clientName}
                          </div>
                          {inv.clientAfm && (
                            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              ΑΦΜ: {inv.clientAfm}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                          {DOC_TYPE_LABELS[inv.documentType] || inv.documentType}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatDateGR(inv.issueDate)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          € {Number(inv.totalAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={mydataMeta.variant}>{mydataMeta.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-right">
                          <div className="inline-flex gap-1.5">
                            {inv.status === 'PENDING' && (
                              <Button size="sm" variant="primary" onClick={() => openPaymentModal(inv)}>
                                Εξόφληση
                              </Button>
                            )}
                            {inv.mydataStatus === 'NOT_SENT' && inv.status !== 'CANCELLED' && (
                              <Button size="sm" variant="secondary" onClick={() => handleMyDataReady(inv)}>
                                myDATA
                              </Button>
                            )}
                            <Button size="sm" variant="secondary" onClick={() => handleViewDetails(inv)}>
                              Προβολή
                            </Button>
                            {inv.status === 'PENDING' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-600 dark:text-red-400"
                                onClick={() => handleCancel(inv)}
                              >
                                Ακύρωση
                              </Button>
                            )}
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

      {/* Invoice Builder Modal */}
      <BottomSheetModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        title="Νέο Παραστατικό"
        size="2xl"
      >
        {modalError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
          >
            {modalError}
          </div>
        )}

        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Πελάτης *
              </label>
              <ClientSearchDropdown
                clients={clients}
                selectedClient={selectedClient}
                onSelect={setSelectedClient}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="inv-docType" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Τύπος Παραστατικού
              </label>
              <select
                id="inv-docType"
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
              >
                <option value="RECEIPT">Απόδειξη Λιανικής</option>
                <option value="INVOICE">Τιμολόγιο</option>
              </select>
            </div>
          </div>

          {selectedClient && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-4">
              <span>
                ΑΦΜ: <strong className="font-mono tabular-nums">{selectedClient.afm || '—'}</strong>
              </span>
              <span>Διεύθυνση: {selectedClient.address || '—'}</span>
            </div>
          )}

          {/* Line Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Αναλυτικές Υπηρεσίες & Φάρμακα
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setLineItems((prev) => [...prev, { description: '', quantity: '1', unitPrice: '0' }])
                }
              >
                + Προσθήκη Γραμμής
              </Button>
            </div>

            {lineItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-6">
                  <Input
                    aria-label={`Περιγραφή γραμμής ${idx + 1}`}
                    placeholder="Περιγραφή υπηρεσίας / φαρμάκου"
                    value={item.description}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row))
                      )
                    }
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    aria-label={`Ποσότητα γραμμής ${idx + 1}`}
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="Ποσ."
                    value={item.quantity}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, quantity: e.target.value } : row))
                      )
                    }
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    aria-label={`Τιμή μονάδας γραμμής ${idx + 1}`}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Τιμή (€)"
                    value={item.unitPrice}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, unitPrice: e.target.value } : row))
                      )
                    }
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  {lineItems.length > 1 && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Αφαίρεση γραμμής"
                      className="text-red-500"
                      onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ×
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Input
            id="inv-notes"
            label="Σημειώσεις"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          {/* Totals Summary */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1 text-sm font-mono tabular-nums">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Υποσύνολο</span>
              <span>€ {builderTotals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>ΦΠΑ 24%</span>
              <span>€ {builderTotals.vatAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
              <span>Σύνολο</span>
              <span>€ {builderTotals.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsBuilderOpen(false)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={savingInvoice}>
              Έκδοση Παραστατικού
            </Button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Payment Modal */}
      <BottomSheetModal
        isOpen={Boolean(paymentTarget)}
        onClose={() => setPaymentTarget(null)}
        title={paymentTarget ? `Εξόφληση · ${paymentTarget.invoiceNumber}` : 'Εξόφληση'}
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

        <form onSubmit={handleAddPayment} className="space-y-4">
          <Input
            id="pay-amount"
            type="number"
            step="0.01"
            min="0.01"
            label="Ποσό Εξόφλησης (€) *"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
            className="font-mono tabular-nums"
            required
          />

          <div className="space-y-1.5">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
              Τρόπος Πληρωμής
            </span>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`min-h-[44px] px-4 rounded-full text-sm font-semibold transition-colors ${
                    paymentMethod === m.id
                      ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <Input
            id="pay-notes"
            label="Σημειώσεις"
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setPaymentTarget(null)}>
              Ακύρωση
            </Button>
            <Button type="submit" loading={savingPayment}>
              Καταχώρηση Πληρωμής
            </Button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Invoice Details Modal */}
      <BottomSheetModal
        isOpen={Boolean(detailInvoice)}
        onClose={() => setDetailInvoice(null)}
        title={detailInvoice ? `Παραστατικό ${detailInvoice.invoiceNumber}` : 'Παραστατικό'}
        size="lg"
      >
        {detailInvoice && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {detailInvoice.clientName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {detailInvoice.clientAfm ? `ΑΦΜ: ${detailInvoice.clientAfm}` : ''}
                </div>
              </div>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                {formatDateGR(detailInvoice.issueDate)}
              </span>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
              {detailInvoice.items?.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>
                    {it.description} × {it.quantity}
                  </span>
                  <span className="font-mono tabular-nums">€ {Number(it.lineTotal).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 font-mono tabular-nums space-y-1">
              <div className="flex justify-between text-slate-500">
                <span>Υποσύνολο</span>
                <span>€ {Number(detailInvoice.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>ΦΠΑ ({detailInvoice.vatRate}%)</span>
                <span>€ {Number(detailInvoice.vatAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-base text-slate-900 dark:text-white">
                <span>Σύνολο</span>
                <span>€ {Number(detailInvoice.totalAmount).toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
};

export default BillingPage;
