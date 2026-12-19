import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PatientsPage from '../PatientsPage';

const mockUsePatients = vi.fn();

vi.mock('../../hooks', () => ({
  usePatients: () => mockUsePatients(),
}));

vi.mock('../../components/PatientHistoryModal', () => ({
  default: ({ patient }) => <div data-testid="history-modal">{patient.name}</div>,
}));

const SAMPLE_PATIENTS = [
  {
    id: 10,
    name: 'Μαξ',
    species: 'DOG',
    breed: 'Golden Retriever',
    ownerFirstName: 'Γιώργος',
    ownerLastName: 'Παπαδόπουλος',
    microchipNumber: '900118000452910',
    isSterilized: true,
    isDeceased: false,
  },
  {
    id: 11,
    name: 'Λούνα',
    species: 'CAT',
    breed: 'Ευρωπαϊκή',
    ownerFirstName: 'Ελένη',
    ownerLastName: 'Κωνσταντίνου',
    microchipNumber: '900118000999888',
    isSterilized: false,
    isDeceased: false,
  },
];

describe('PatientsPage', () => {
  beforeEach(() => {
    mockUsePatients.mockReturnValue({
      patients: SAMPLE_PATIENTS,
      loading: false,
      error: null,
    });
  });

  it('renders patient list and filters by species pills', () => {
    render(
      <MemoryRouter>
        <PatientsPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Όλα (2)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Σκύλος (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Γάτα (1)' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Σκύλος (1)' }));
    expect(screen.getAllByText('Μαξ').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Λούνα')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Γάτα (1)' }));
    expect(screen.getAllByText('Λούνα').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Μαξ')).not.toBeInTheDocument();
  });

  it('filters patients by search query (name or microchip)', () => {
    render(
      <MemoryRouter>
        <PatientsPage />
      </MemoryRouter>
    );

    const search = screen.getByLabelText('Αναζήτηση ασθενών');
    fireEvent.change(search, { target: { value: '900118000452910' } });

    expect(screen.getAllByText('Μαξ').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Λούνα')).not.toBeInTheDocument();
  });
});
