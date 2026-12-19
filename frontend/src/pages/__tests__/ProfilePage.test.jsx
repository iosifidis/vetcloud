import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ProfilePage from '../ProfilePage';
import { ThemeProvider } from '../../context/ThemeContext';
import { usersAPI } from '../../api';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      firstName: 'Ελένη',
      lastName: 'Παπαδοπούλου',
      email: 'eleni@vetcare.gr',
      role: 'VET',
      specialty: 'Παθολογία',
    },
    token: 'tok-123',
    login: vi.fn(),
  }),
}));

vi.mock('../../api', () => ({
  usersAPI: {
    update: vi.fn(),
    changePassword: vi.fn(),
  },
}));

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders specialty field and submits password change', async () => {
    usersAPI.changePassword.mockResolvedValue({ data: { message: 'ok' } });

    render(
      <ThemeProvider>
        <ProfilePage />
      </ThemeProvider>
    );

    expect(screen.getByLabelText('Ειδικότητα')).toHaveValue('Παθολογία');

    fireEvent.change(screen.getByLabelText('Τρέχων Κωδικός *'), {
      target: { value: 'oldpass123' },
    });
    fireEvent.change(screen.getByLabelText('Νέος Κωδικός *'), {
      target: { value: 'newpass123' },
    });
    fireEvent.change(screen.getByLabelText('Επιβεβαίωση Νέου Κωδικού *'), {
      target: { value: 'newpass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ενημέρωση Κωδικού' }));

    await waitFor(() => {
      expect(usersAPI.changePassword).toHaveBeenCalledWith({
        currentPassword: 'oldpass123',
        newPassword: 'newpass123',
      });
      expect(screen.getByText('Ο κωδικός πρόσβασης ενημερώθηκε επιτυχώς.')).toBeInTheDocument();
    });
  });
});
