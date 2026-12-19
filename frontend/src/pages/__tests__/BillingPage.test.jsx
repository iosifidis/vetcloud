import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BillingPage from '../BillingPage';
import { billingAPI, clientsAPI } from '../../api';

vi.mock('../../api', () => ({
  billingAPI: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    addPayment: vi.fn(),
    cancel: vi.fn(),
    markMyDataReady: vi.fn(),
  },
  clientsAPI: {
    list: vi.fn(),
  },
}));

describe('BillingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    billingAPI.list.mockResolvedValue({
      data: [
        {
          id: 1,
          invoiceNumber: 'ALP-2026-0001',
          clientId: 10,
          clientName: 'Γιώργος Παπαδόπουλος',
          clientAfm: '124859302',
          documentType: 'RECEIPT',
          issueDate: '2026-12-19',
          totalAmount: 62.0,
          status: 'PAID',
          mydataStatus: 'NOT_SENT',
        },
        {
          id: 2,
          invoiceNumber: 'INV-2026-0001',
          clientId: 11,
          clientName: 'Ελένη Κωνσταντίνου',
          clientAfm: '098412556',
          documentType: 'INVOICE',
          issueDate: '2026-12-19',
          totalAmount: 45.0,
          status: 'PENDING',
          mydataStatus: 'READY',
        },
      ],
    });
    clientsAPI.list.mockResolvedValue({ data: [] });
  });

  it('renders KPI cards, filters by status pills, and opens New Invoice builder modal', async () => {
    render(<BillingPage />);

    await waitFor(() => {
      expect(screen.getAllByText('€ 62.00').length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getAllByText('€ 45.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: 'Όλα (2)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Εκκρεμεί (1)' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Εκκρεμεί (1)' }));
    expect(screen.getAllByText('INV-2026-0001').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('ALP-2026-0001')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Νέο Παραστατικό' }));
    expect(screen.getByRole('dialog', { name: 'Νέο Παραστατικό' })).toBeInTheDocument();
    expect(screen.getByText('ΦΠΑ 24%')).toBeInTheDocument();
  });
});
