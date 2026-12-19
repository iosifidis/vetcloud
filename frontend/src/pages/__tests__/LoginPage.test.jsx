import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../LoginPage';
import { ThemeProvider } from '../../context/ThemeContext';
import { authAPI } from '../../api';

const mockLogin = vi.fn();
const mockNavigate = vi.fn();
const mockUseTenant = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin }),
}));

vi.mock('../../context/TenantContext', () => ({
  useTenant: () => mockUseTenant(),
}));

vi.mock('../../api', () => ({
  authAPI: {
    login: vi.fn(),
  },
}));

const renderLogin = () =>
  render(
    <MemoryRouter>
      <ThemeProvider>
        <LoginPage />
      </ThemeProvider>
    </MemoryRouter>
  );

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits username/password and calls AuthContext.login', async () => {
    mockUseTenant.mockReturnValue({
      loading: false,
      settings: { clinicName: 'VetCloud', oidcEnabled: false },
    });

    const userObj = { id: 1, username: 'vet1', role: 'VET' };
    authAPI.login.mockResolvedValue({
      data: { accessToken: 'acc-123', refreshToken: 'ref-456', user: userObj },
    });

    renderLogin();

    expect(screen.queryByRole('button', { name: /SSO/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Όνομα χρήστη / Email'), {
      target: { value: 'vet1' },
    });
    fireEvent.change(screen.getByLabelText('Κωδικός πρόσβασης'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Σύνδεση' }));

    await waitFor(() => {
      expect(authAPI.login).toHaveBeenCalledWith({
        username: 'vet1',
        password: 'secret123',
      });
      expect(mockLogin).toHaveBeenCalledWith(userObj, 'acc-123', 'ref-456');
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  it('renders OIDC SSO button only when oidcEnabled is true', () => {
    mockUseTenant.mockReturnValue({
      loading: false,
      settings: { clinicName: 'VetCloud', oidcEnabled: true },
    });

    renderLogin();

    expect(screen.getByRole('button', { name: /Σύνδεση μέσω SSO/i })).toBeInTheDocument();
  });
});
