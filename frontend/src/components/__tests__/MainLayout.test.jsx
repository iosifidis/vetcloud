import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MainLayout from '../MainLayout';
import { ThemeProvider } from '../../context/ThemeContext';
import { notificationsAPI } from '../../api';

const mockUseAuth = vi.fn();
const mockUseTenant = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../../context/TenantContext', () => ({
  useTenant: () => mockUseTenant(),
}));

vi.mock('../../api', () => ({
  notificationsAPI: {
    list: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
  searchAPI: {
    global: vi.fn(),
  },
}));

const renderLayout = () =>
  render(
    <MemoryRouter>
      <ThemeProvider>
        <MainLayout>
          <div>Main Content</div>
        </MainLayout>
      </ThemeProvider>
    </MemoryRouter>
  );

describe('MainLayout', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockUseTenant.mockReturnValue({
      settings: { clinicName: 'Κλινική Αθηνών', logoUrl: '' },
      isModuleEnabled: () => true,
    });
    notificationsAPI.list.mockResolvedValue({
      data: {
        notifications: [
          { id: 1, title: 'Εμβολιασμός Μαξ', body: 'Λήγει σε 5 ημέρες', linkUrl: '/patients/10', isRead: false },
        ],
        unreadCount: 1,
      },
    });
  });

  it('renders navigation links and hides admin links for VET role', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, username: 'vet1', firstName: 'Ελένη', lastName: 'Π.', role: 'VET' },
      logout: vi.fn(),
    });

    renderLayout();

    expect(screen.getByText('Πίνακας Ελέγχου')).toBeInTheDocument();
    expect(screen.getAllByText('Ημερολόγιο').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Πελάτες').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Ασθενείς').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Οικονομικά')).toBeInTheDocument();

    expect(screen.queryByText('Διαχείριση Χρηστών')).not.toBeInTheDocument();
    expect(screen.queryByText('Ρυθμίσεις')).not.toBeInTheDocument();
  });

  it('shows admin navigation links when user role is ADMIN', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 2, username: 'admin', firstName: 'Μαρία', lastName: 'Α.', role: 'ADMIN' },
      logout: vi.fn(),
    });

    renderLayout();

    expect(screen.getByText('Διαχείριση Χρηστών')).toBeInTheDocument();
    expect(screen.getByText('Ρυθμίσεις')).toBeInTheDocument();
  });

  it('opens the mobile menu drawer when clicking Μενού', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 2, username: 'admin', firstName: 'Μαρία', lastName: 'Α.', role: 'ADMIN' },
      logout: vi.fn(),
    });

    renderLayout();

    expect(screen.queryByRole('dialog', { name: 'Δευτερεύον μενού' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Άνοιγμα μενού' }));

    const drawer = screen.getByRole('dialog', { name: 'Δευτερεύον μενού' });
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveTextContent('Οικονομικά');
    expect(drawer).toHaveTextContent('Προφίλ');
    expect(drawer).toHaveTextContent('Αποσύνδεση');
  });

  it('renders notification bell with unread badge and toggles notification panel', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, username: 'vet1', firstName: 'Ελένη', lastName: 'Π.', role: 'VET' },
      logout: vi.fn(),
    });

    renderLayout();

    await waitFor(() => {
      expect(screen.getByTestId('notif-badge')).toHaveTextContent('1');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Ειδοποιήσεις' }));
    const panel = screen.getByRole('region', { name: 'Πίνακας ειδοποιήσεων' });
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveTextContent('Εμβολιασμός Μαξ');
    expect(panel).toHaveTextContent('Σήμανση όλων ως αναγνωσμένων');
  });
});
