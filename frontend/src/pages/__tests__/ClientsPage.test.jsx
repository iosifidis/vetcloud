import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ClientsPage from '../ClientsPage';

const mockUseClients = vi.fn();

vi.mock('../../hooks', () => ({
  useClients: () => mockUseClients(),
}));

vi.mock('../../api', () => ({
  patientsAPI: {
    create: vi.fn(),
  },
}));

const SAMPLE_CLIENTS = [
  {
    id: 1,
    firstName: 'Γιώργος',
    lastName: 'Παπαδόπουλος',
    email: 'giorgos@example.com',
    phone: '6945128830',
    afm: '124859302',
    isStrayCaretaker: false,
    petCount: 2,
  },
  {
    id: 2,
    firstName: 'Ελένη',
    lastName: 'Κωνσταντίνου',
    email: 'eleni@example.com',
    phone: '6973341905',
    afm: '098412556',
    isStrayCaretaker: true,
    petCount: 4,
  },
];

describe('ClientsPage', () => {
  beforeEach(() => {
    mockUseClients.mockReturnValue({
      clients: SAMPLE_CLIENTS,
      loading: false,
      error: null,
      fetchClients: vi.fn(),
      createClient: vi.fn(),
      updateClient: vi.fn(),
      deleteClient: vi.fn(),
    });
  });

  it('renders client list and filter pills with counts', () => {
    render(<ClientsPage />);

    expect(screen.getByRole('button', { name: 'Όλοι (2)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Φροντιστές Αδέσποτων (1)' })).toBeInTheDocument();
    expect(screen.getAllByText('Γιώργος Παπαδόπουλος').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Ελένη Κωνσταντίνου').length).toBeGreaterThanOrEqual(1);
  });

  it('filters by Φροντιστές Αδέσποτων pill and search input', () => {
    render(<ClientsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Φροντιστές Αδέσποτων (1)' }));
    expect(screen.queryByText('Γιώργος Παπαδόπουλος')).not.toBeInTheDocument();
    expect(screen.getAllByText('Ελένη Κωνσταντίνου').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Όλοι (2)' }));
    const search = screen.getByLabelText('Αναζήτηση πελατών');
    fireEvent.change(search, { target: { value: '124859302' } });
    expect(screen.getAllByText('Γιώργος Παπαδόπουλος').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Ελένη Κωνσταντίνου')).not.toBeInTheDocument();
  });

  it('opens the New Client BottomSheetModal', () => {
    render(<ClientsPage />);

    fireEvent.click(screen.getByRole('button', { name: '+ Νέος Πελάτης' }));
    const dialog = screen.getByRole('dialog', { name: 'Νέος Πελάτης' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByLabelText('Όνομα *')).toBeInTheDocument();
  });
});
