import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DashboardPage from '../DashboardPage';
import { alertsAPI } from '../../api';

const mockUseDashboard = vi.fn();
const mockUseAppointments = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, firstName: 'Ελένη' } }),
}));

vi.mock('../../hooks', () => ({
  useDashboard: () => mockUseDashboard(),
  useAppointments: () => mockUseAppointments(),
}));

vi.mock('../../api', () => ({
  alertsAPI: {
    listActive: vi.fn(),
  },
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    mockUseDashboard.mockReturnValue({
      loading: false,
      error: null,
      stats: {
        todayAppointments: 18,
        weekAppointments: 64,
        totalPatients: 1284,
        totalClients: 842,
        dogsCount: 812,
        catsCount: 472,
        strayCaretakersCount: 48,
        todayCompleted: 14,
        todayScheduled: 4,
      },
      nextAppointment: {
        id: 100,
        patientId: 10,
        patientName: 'Μαξ',
        clientFirstName: 'Γιώργος',
        clientLastName: 'Παπαδόπουλος',
        startTime: new Date().toISOString(),
        type: 'EXAM',
        reason: 'Ετήσιος έλεγχος',
      },
    });

    mockUseAppointments.mockReturnValue({
      appointments: [],
    });

    alertsAPI.listActive.mockResolvedValue({
      data: [
        {
          id: 1,
          patientId: 10,
          patientName: 'Μαξ',
          alertType: 'ALLERGY',
          description: 'Πενικιλίνη',
          severity: 'CRITICAL',
        },
      ],
    });
  });

  it('renders 4 KPI stat cards with breakdowns, active alerts feed, and quick actions', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Σημερινά Ραντεβού')).toBeInTheDocument();
    expect(screen.getByText('18').className).toContain('tabular-nums');
    expect(screen.getByText('812 σκύλοι · 472 γάτες')).toBeInTheDocument();
    expect(screen.getByText('48 φροντιστές αδέσποτων')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Κρίσιμες Ειδοποιήσεις')).toBeInTheDocument();
      expect(screen.getByText(/ALLERGY: Πενικιλίνη/)).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: 'Καρτέλα' })).toHaveAttribute('href', '/patients/10');
  });
});
