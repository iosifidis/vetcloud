import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, Input, Badge, BottomSheetModal } from '../index';

describe('Touch-First UI Primitives', () => {
  describe('Button', () => {
    it('renders with touch-friendly min-h-[48px] and handles clicks', () => {
      const onClick = vi.fn();
      render(<Button onClick={onClick}>Αποθήκευση</Button>);

      const btn = screen.getByRole('button', { name: 'Αποθήκευση' });
      expect(btn.className).toContain('min-h-[48px]');
      expect(btn.className).toContain('rounded-xl');

      fireEvent.click(btn);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('supports pill shape and loading state', () => {
      render(
        <Button pill loading>
          Φόρτωση
        </Button>
      );

      const btn = screen.getByRole('button', { name: 'Φόρτωση' });
      expect(btn).toBeDisabled();
      expect(btn).toHaveAttribute('aria-busy', 'true');
      expect(btn.className).toContain('rounded-full');
    });
  });

  describe('Input', () => {
    it('associates label and displays error message', () => {
      render(<Input label="Microchip" placeholder="900..." error="Υποχρεωτικό πεδίο" />);

      const input = screen.getByLabelText('Microchip');
      expect(input.className).toContain('min-h-[48px]');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByRole('alert')).toHaveTextContent('Υποχρεωτικό πεδίο');
    });
  });

  describe('Badge', () => {
    it('renders pill badge with semantic variant', () => {
      render(<Badge variant="coral">Αλλεργία</Badge>);

      const badge = screen.getByText('Αλλεργία');
      expect(badge.className).toContain('rounded-full');
      expect(badge.className).toContain('text-red-700');
    });
  });

  describe('BottomSheetModal', () => {
    it('renders when open and closes on close button or Escape key', () => {
      const onClose = vi.fn();
      render(
        <BottomSheetModal isOpen onClose={onClose} title="Νέο Ραντεβού">
          <p>Περιεχόμενο</p>
        </BottomSheetModal>
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Νέο Ραντεβού')).toBeInTheDocument();
      expect(screen.getByText('Περιεχόμενο')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
      expect(onClose).toHaveBeenCalledTimes(1);

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('renders nothing when closed', () => {
      render(
        <BottomSheetModal isOpen={false} onClose={vi.fn()} title="Hidden">
          <p>Body</p>
        </BottomSheetModal>
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
