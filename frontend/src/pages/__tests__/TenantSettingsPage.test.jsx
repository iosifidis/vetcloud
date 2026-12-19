import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TenantSettingsPage from '../TenantSettingsPage';
import api from '../../api/client';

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
  });

  it('renders Clinic Branding card and optional OIDC section with secretSet badge', async () => {
    render(
      <MemoryRouter>
        <TenantSettingsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Στοιχεία Κλινικής & Branding')).toBeInTheDocument();
    expect(screen.getByLabelText('Όνομα Ιατρείου *')).toHaveValue('Κλινική Αθηνών');
    expect(screen.getByText('OIDC / Authentik SSO (Προαιρετικό)')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Ορισμένο')).toBeInTheDocument();
    });

    expect(screen.getByLabelText('Client Secret')).toHaveValue('');
    expect(screen.getByText('Φάση B · TICKET-12')).toBeInTheDocument();
  });
});
