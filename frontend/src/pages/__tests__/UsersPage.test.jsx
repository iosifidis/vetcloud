import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import UsersPage from '../UsersPage';

const mockUseUsers = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, username: 'admin', role: 'ADMIN' } }),
}));

vi.mock('../../hooks', () => ({
  useUsers: () => mockUseUsers(),
}));

const SAMPLE_USERS = [
  {
    id: 1,
    username: 'admin',
    firstName: 'Μαρία',
    lastName: 'Αλεξάνδρου',
    email: 'maria@vetcare.gr',
    roleName: 'ADMIN',
    isActive: true,
  },
  {
    id: 2,
    username: 'dr.eleni',
    firstName: 'Ελένη',
    lastName: 'Παπαδοπούλου',
    email: 'eleni@vetcare.gr',
    roleName: 'VET',
    isActive: true,
  },
];

describe('UsersPage', () => {
  beforeEach(() => {
    mockUseUsers.mockReturnValue({
      users: SAMPLE_USERS,
      loading: false,
      error: null,
      createUser: vi.fn(),
      toggleActive: vi.fn(),
      deleteUser: vi.fn(),
    });
  });

  it('renders staff list with role badges, filters by search, and opens New User modal', () => {
    render(<UsersPage />);

    expect(screen.getAllByText('Διαχειριστής / ADMIN').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Κτηνίατρος / VET').length).toBeGreaterThanOrEqual(1);

    const search = screen.getByLabelText('Αναζήτηση χρηστών');
    fireEvent.change(search, { target: { value: 'dr.eleni' } });

    expect(screen.getAllByText('Ελένη Παπαδοπούλου').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Μαρία Αλεξάνδρου')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Νέος Χρήστης' }));
    expect(screen.getByRole('dialog', { name: 'Νέος Χρήστης' })).toBeInTheDocument();
  });
});
