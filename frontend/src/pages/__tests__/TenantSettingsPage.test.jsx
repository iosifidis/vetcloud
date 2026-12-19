import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TenantSettingsPage from '../TenantSettingsPage';
import api from '../../api/client';
import { smtpAPI } from '../../api';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, role: 'ADMIN' } }),
}));

vi.mock('../../context/TenantContext', () => ({
  useTenant: () => ({
    settings: {
      clinicName: 'Κλινική Αθηνών',
      primaryColor: '#0F766E',
      secondaryColor: '#0D9488',
      logoUrl: '',
      enabledModules: ['appointments', 'clients', 'patients'],
    },
    updateSettings: vi.fn(),
    fetchSettings: vi.fn(),
  }),
}));

vi.mock('../../api/client', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

vi.mock('../../api', () => ({
  smtpAPI: {
    get: vi.fn(),
    update: vi.fn(),
    sendTest: vi.fn(),
  },
}));

describe('TenantSettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({
      data: {
        enabled: true,
        issuerUrl: 'https://auth.vetcare.gr/application/o/vetcloud/',
        clientId: 'vetcloud-client',
        secretSet: true,
      },
    });
    smtpAPI.get.mockResolvedValue({
      data: {
        enabled: true,
        host: 'smtp.vetcare.gr',
        port: 587,
        username: 'mailer@vetcare.gr',
        from: 'clinic@vetcare.gr',
        encryption: 'starttls',
        secretSet: true,
      },
    });
  });

  it('renders Clinic Branding, optional OIDC, and optional SMTP card with masked secrets', async () => {
    render(
      <MemoryRouter>
        <TenantSettingsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Στοιχεία Κλινικής & Branding')).toBeInTheDocument();
    expect(screen.getByLabelText('Όνομα Ιατρείου *')).toHaveValue('Κλινική Αθηνών');
    expect(screen.getByText('OIDC / Authentik SSO (Προαιρετικό)')).toBeInTheDocument();
    expect(screen.getByText('Email / SMTP (Προαιρετικό)')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('smtp-secret-badge')).toHaveTextContent('Ορισμένο');
    });

    expect(screen.getByLabelText('Client Secret')).toHaveValue('');
    expect(screen.getByLabelText('SMTP Password')).toHaveValue('');
    expect(screen.getByLabelText('SMTP Host')).toHaveValue('smtp.vetcare.gr');
    expect(screen.getByRole('button', { name: 'Αποστολή Test' })).toBeInTheDocument();
  });
});
