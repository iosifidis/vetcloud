import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VaccinationsPage from '../VaccinationsPage';
import { patientsAPI, vaccinationsAPI } from '../../api';

vi.mock('../../api', () => ({
  vaccinationsAPI: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  patientsAPI: {
    listAll: vi.fn(),
  },
}));

describe('VaccinationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vaccinationsAPI.list.mockResolvedValue({
      data: [
        {
          id: 1,
          patientId: 10,
          patientName: 'Ρεξ',
          ownerName: 'Νίκος Αλεξίου',
          ownerPhone: '6941112233',
          productName: 'Αντιλυσσικό',
          category: 'VACCINE',
          lotNumber: 'RAB-25-9921',
          administeredAt: '2025-12-02',
          nextDueAt: '2026-12-02',
          status: 'OVERDUE',
        },
        {
          id: 2,
          patientId: 11,
          patientName: 'Μαξ',
          ownerName: 'Γιώργος Παπαδόπουλος',
          ownerPhone: '6945128830',
          productName: 'Λεϊσμανίαση',
          category: 'VACCINE',
          lotNumber: 'LEI-26-4410',
          administeredAt: '2026-06-01',
          nextDueAt: '2027-06-01',
          status: 'ACTIVE',
        },
      ],
    });
    patientsAPI.listAll.mockResolvedValue({
      data: [{ id: 10, name: 'Ρεξ', ownerFirstName: 'Νίκος', ownerLastName: 'Αλεξίου' }],
    });
  });

  it('renders vaccination list, filters by status pills, and opens New Vaccination modal', async () => {
    render(
      <MemoryRouter>
        <VaccinationsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Όλα (2)' })).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'Εκπρόθεσμο (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ενεργό (1)' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Εκπρόθεσμο (1)' }));
    expect(screen.getAllByText('Αντιλυσσικό').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Λεϊσμανίαση')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Νέος Εμβολιασμός' }));
    expect(screen.getByRole('dialog', { name: 'Νέος Εμβολιασμός / Αγωγή' })).toBeInTheDocument();
  });
});
