import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DashboardPage from '../DashboardPage';

const mockUseDashboard = vi.fn();
const mockUseAppointments = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, firstName: 'Ελένη' } }),
}));

vi.mock('../../hooks', () => ({
  useDashboard: () => mockUseDashboard(),
  useAppointments: () => mockUseAppointments(),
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
  });

  it('renders 4 KPI stat cards with tabular-nums, next appointment, and quick actions', () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Σημερινά Ραντεβού')).toBeInTheDocument();
    const todayVal = screen.getByText('18');
    expect(todayVal.className).toContain('tabular-nums');

    expect(screen.getByText('Ραντεβού Εβδομάδας')).toBeInTheDocument();
    expect(screen.getByText('64')).toBeInTheDocument();
    expect(screen.getByText('Ενεργοί Ασθενείς')).toBeInTheDocument();
    expect(screen.getByText('1284')).toBeInTheDocument();
    expect(screen.getByText('Συνολικοί Πελάτες')).toBeInTheDocument();
    expect(screen.getByText('842')).toBeInTheDocument();

    expect(screen.getByText('Μαξ')).toBeInTheDocument();
    const chartLink = screen.getByRole('link', { name: 'Καρτέλα' });
    expect(chartLink).toHaveAttribute('href', '/patients/10');

    expect(screen.getByRole('button', { name: 'Ημερολόγιο Ραντεβού' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Πελάτες & Ιδιοκτήτες' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Αναζήτηση Ασθενών' })).toBeInTheDocument();
  });
});
