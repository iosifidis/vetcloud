import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import InventoryPage from '../InventoryPage';
import { inventoryAPI } from '../../api';

vi.mock('../../api', () => ({
  inventoryAPI: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addMovement: vi.fn(),
  },
}));

describe('InventoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    inventoryAPI.list.mockResolvedValue({
      data: [
        {
          id: 1,
          name: 'Εμβόλιο Λεϊσμανίασης',
          category: 'VACCINE',
          unit: 'δόσεις',
          quantity: 4,
          minStockThreshold: 5,
          lotNumber: 'LEI-26-5104',
          expiryDate: '2027-06-15',
          unitPrice: 28.5,
          status: 'LOW_STOCK',
          isLowStock: true,
        },
        {
          id: 2,
          name: 'Αντιλυσσικό (Nobivac Rabies)',
          category: 'VACCINE',
          unit: 'δόσεις',
          quantity: 22,
          minStockThreshold: 5,
          lotNumber: 'RAB-26-1092',
          expiryDate: '2027-10-18',
          unitPrice: 12.0,
          status: 'OK',
          isLowStock: false,
        },
      ],
    });
  });

  it('renders inventory items, filters by low stock pill, and opens New Item modal', async () => {
    render(<InventoryPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Όλα (2)' })).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'Χαμηλό Απόθεμα (1)' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Χαμηλό Απόθεμα (1)' }));
    expect(screen.getAllByText('Εμβόλιο Λεϊσμανίασης').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Αντιλυσσικό (Nobivac Rabies)')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Νέο Είδος' }));
    expect(screen.getByRole('dialog', { name: 'Νέο Είδος Αποθήκης' })).toBeInTheDocument();
  });
});
