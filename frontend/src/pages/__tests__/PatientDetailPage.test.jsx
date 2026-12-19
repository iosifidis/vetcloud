import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PatientDetailPage from '../PatientDetailPage';
import { alertsAPI, clientsAPI, medicalRecordsAPI, patientsAPI, vaccinationsAPI } from '../../api';

vi.mock('../../api', () => ({
  patientsAPI: {
    getById: vi.fn(),
    update: vi.fn(),
  },
  clientsAPI: {
    getById: vi.fn(),
  },
  alertsAPI: {
    listByPatient: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  medicalRecordsAPI: {
    listByPatient: vi.fn(),
    create: vi.fn(),
  },
  vaccinationsAPI: {
    listByPatient: vi.fn(),
    create: vi.fn(),
  },
}));

const renderDetailPage = () =>
  render(
    <MemoryRouter initialEntries={['/patients/10']}>
      <Routes>
        <Route path="/patients/:id" element={<PatientDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

describe('PatientDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    patientsAPI.getById.mockResolvedValue({
      data: {
        id: 10,
        clientId: 1,
        name: 'Μαξ',
        species: 'DOG',
        breed: 'Golden Retriever',
        sex: 'MALE',
        birthDate: '2021-05-10',
        isDobApproximate: true,
        microchipNumber: '900118000452910',
        microchipDate: '2021-06-01',
        isSterilized: true,
        sterilizationDate: '2022-03-15',
        weight: 28.4,
        isDeceased: false,
      },
    });

    clientsAPI.getById.mockResolvedValue({
      data: {
        id: 1,
        firstName: 'Γιώργος',
        lastName: 'Παπαδόπουλος',
        phone: '6945128830',
        isStrayCaretaker: true,
      },
    });

    alertsAPI.listByPatient.mockResolvedValue({
      data: [
        {
          id: 100,
          patientId: 10,
          alertType: 'ALLERGY',
          description: 'Πενικιλίνη',
          severity: 'CRITICAL',
          isActive: true,
        },
      ],
    });

    medicalRecordsAPI.listByPatient.mockResolvedValue({
      data: [
        {
          id: 50,
          patientId: 10,
          diagnosis: 'Ήπια ωτίτιδα',
          treatment: 'Ωτικές σταγόνες',
          symptoms: 'Κνησμός',
          visitDate: '2026-12-09T09:30:00Z',
          appointmentType: 'EXAM',
        },
      ],
    });

    vaccinationsAPI.listByPatient.mockResolvedValue({
      data: [
        {
          id: 77,
          patientId: 10,
          productName: 'Πολυδύναμο (DHPPi + L)',
          lotNumber: 'VAC-26-8841',
          administeredAt: '2026-10-18',
          nextDueAt: '2027-10-18',
          status: 'ACTIVE',
        },
      ],
    });
  });

  it('renders patient header, microchip copy chip, and active critical medical alerts', async () => {
    renderDetailPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Μαξ' })).toBeInTheDocument();
    });

    expect(screen.getByText(/ALLERGY: Πενικιλίνη/)).toBeInTheDocument();
    expect(screen.getByText('Γιώργος Παπαδόπουλος')).toBeInTheDocument();
    expect(screen.getByText('Φροντιστής Αδέσποτων')).toBeInTheDocument();

    const chipBtn = screen.getByRole('button', { name: /Microchip: 900118000452910/i });
    fireEvent.click(chipBtn);
    expect(screen.getByText('Αντιγράφηκε!')).toBeInTheDocument();
  });

  it('switches between SOAP, Vaccinations, and Identification pill tabs', async () => {
    renderDetailPage();

    await waitFor(() => {
      expect(screen.getByText('Νέα Εγγραφή SOAP')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Εμβολιασμοί & Θεραπείες' }));
    expect(screen.getByText('Πολυδύναμο (DHPPi + L)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Νέος Εμβολιασμός / Θεραπεία' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Στοιχεία Ταυτοποίησης' }));
    expect(screen.getByText('900118000452910')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Επεξεργασία Στοιχείων' })).toBeInTheDocument();
  });

  it('submits a new alert modal and refreshes the alerts bar', async () => {
    alertsAPI.create.mockResolvedValue({ data: { id: 101 } });
    alertsAPI.listByPatient
      .mockResolvedValueOnce({
        data: [
          {
            id: 100,
            patientId: 10,
            alertType: 'ALLERGY',
            description: 'Πενικιλίνη',
            severity: 'CRITICAL',
            isActive: true,
          },
        ],
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 100,
            patientId: 10,
            alertType: 'ALLERGY',
            description: 'Πενικιλίνη',
            severity: 'CRITICAL',
            isActive: true,
          },
          {
            id: 101,
            patientId: 10,
            alertType: 'BEHAVIORAL',
            description: 'Επιθετικό',
            severity: 'HIGH',
            isActive: true,
          },
        ],
      });

    renderDetailPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '+ Προσθήκη Ειδοποίησης' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Προσθήκη Ειδοποίησης' }));
    expect(screen.getByRole('dialog', { name: 'Προσθήκη Ιατρικής Ειδοποίησης' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Περιγραφή *'), {
      target: { value: 'Επιθετικό' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Αποθήκευση Ειδοποίησης' }));

    await waitFor(() => {
      expect(alertsAPI.create).toHaveBeenCalledWith('10', {
        alertType: 'ALLERGY',
        severity: 'HIGH',
        description: 'Επιθετικό',
        isActive: true,
      });
      expect(screen.getByText(/Επιθετικό/)).toBeInTheDocument();
    });
  });
});
