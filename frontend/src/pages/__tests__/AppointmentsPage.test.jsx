import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppointmentsPage from '../AppointmentsPage';

const mockUseAppointments = vi.fn();

vi.mock('@fullcalendar/react', () => ({
  default: () => <div data-testid="fullcalendar-mock" />,
}));
vi.mock('@fullcalendar/daygrid', () => ({ default: {} }));
vi.mock('@fullcalendar/timegrid', () => ({ default: {} }));
vi.mock('@fullcalendar/interaction', () => ({ default: {} }));

vi.mock('../../hooks', () => ({
  useAppointments: () => mockUseAppointments(),
}));

vi.mock('../../api', () => ({
  clientsAPI: { list: vi.fn().mockResolvedValue({ data: [] }) },
  patientsAPI: { listByOwner: vi.fn().mockResolvedValue({ data: [] }) },
  usersAPI: { listVets: vi.fn().mockResolvedValue({ data: [] }) },
}));

describe('AppointmentsPage', () => {
  beforeEach(() => {
    const todayStart = new Date();
    todayStart.setHours(10, 0, 0, 0);
    const todayEnd = new Date(todayStart.getTime() + 30 * 60 * 1000);

    mockUseAppointments.mockReturnValue({
      appointments: [
        {
          id: 1,
          clientId: 2,
          patientId: 10,
          patientName: 'Μαξ',
          clientFirstName: 'Γιώργος',
          clientLastName: 'Παπαδόπουλος',
          startTime: todayStart.toISOString(),
          endTime: todayEnd.toISOString(),
          type: 'EXAM',
          status: 'SCHEDULED',
          reason: 'Έλεγχος',
        },
      ],
      loading: false,
      error: null,
      createAppointment: vi.fn(),
      updateAppointment: vi.fn(),
      deleteAppointment: vi.fn(),
    });
  });

  it('renders 7-day strip agenda, switches day, and opens New Appointment modal', () => {
    render(
      <MemoryRouter>
        <AppointmentsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Μαξ')).toBeInTheDocument();

    // Switch to another day in the 7-day strip (not pressed)
    const dayButtons = screen
      .getAllByRole('button')
      .filter((btn) => btn.hasAttribute('aria-pressed'));
    expect(dayButtons.length).toBe(7);

    const otherDay = dayButtons.find((btn) => btn.getAttribute('aria-pressed') === 'false');
    fireEvent.click(otherDay);

    expect(otherDay.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Δεν υπάρχουν ραντεβού για αυτή την ημέρα.')).toBeInTheDocument();

    // Open New Appointment modal
    fireEvent.click(screen.getByRole('button', { name: '+ Νέο Ραντεβού' }));
    expect(screen.getByRole('dialog', { name: 'Νέο Ραντεβού' })).toBeInTheDocument();
  });
});
