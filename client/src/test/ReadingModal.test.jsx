import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReadingModal } from '../components/ReadingModal.jsx';

describe('ReadingModal (Reading Form) Tests', () => {
  it('shows error when glucose value is missing', async () => {
    const onSubmit = vi.fn();
    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(screen.getByTestId('reading-form-error')).toHaveTextContent(
      'Please enter a glucose value.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when value is below 40, above 600, or decimal', async () => {
    const onSubmit = vi.fn();
    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
      />
    );

    const valueInput = screen.getByTestId('reading-value-input');
    const saveBtn = screen.getByTestId('save-reading-button');

    for (const badValue of ['25', '650', '110.5']) {
      await act(async () => {
        fireEvent.change(valueInput, { target: { value: badValue } });
      });
      await act(async () => {
        fireEvent.click(saveBtn);
      });

      expect(screen.getByTestId('reading-form-error')).toHaveTextContent(
        'Value must be between 40 and 600 mg/dl.'
      );
    }

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when date is in the future', async () => {
    const onSubmit = vi.fn();
    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
      />
    );

    await act(async () => {
      fireEvent.change(screen.getByTestId('reading-date-input'), {
        target: { value: '2099-12-31' },
      });
      fireEvent.change(screen.getByTestId('reading-value-input'), {
        target: { value: '110' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(screen.getByTestId('reading-form-error')).toHaveTextContent(
      'Date cannot be in the future.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when slot already exists for the selected date', async () => {
    const onSubmit = vi.fn();
    const existingReadings = [
      { id: 1, reading_date: '2026-10-15', slot: 'After lunch', value: 132 },
    ];

    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
        existingReadings={existingReadings}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('slot-option-after-lunch'));
      fireEvent.change(screen.getByTestId('reading-value-input'), {
        target: { value: '140' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(screen.getByTestId('reading-form-error')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when 4 readings already exist for the selected date', async () => {
    const onSubmit = vi.fn();
    const existingReadings = [
      { id: 1, reading_date: '2026-10-15', slot: 'Morning (fasting)', value: 92 },
      { id: 2, reading_date: '2026-10-15', slot: 'After breakfast', value: 130 },
      { id: 3, reading_date: '2026-10-15', slot: 'After lunch', value: 125 },
      { id: 4, reading_date: '2026-10-15', slot: 'After dinner', value: 115 },
    ];

    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
        existingReadings={existingReadings}
      />
    );

    await act(async () => {
      fireEvent.change(screen.getByTestId('reading-value-input'), {
        target: { value: '100' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(screen.getByTestId('reading-form-error')).toHaveTextContent(
      'You can add only 4 readings per day.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('supports editing an existing reading in the same slot without duplicate error', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();
    const existingReadings = [
      { id: 7, reading_date: '2026-10-15', slot: 'After breakfast', value: 130 },
    ];

    render(
      <ReadingModal
        isOpen={true}
        onClose={onClose}
        onSubmit={onSubmit}
        initialData={existingReadings[0]}
        selectedDate="2026-10-15"
        existingReadings={existingReadings}
      />
    );

    expect(screen.getByText('Edit Glucose Reading')).toBeInTheDocument();
    expect(screen.getByTestId('reading-value-input')).toHaveValue(130);

    await act(async () => {
      fireEvent.change(screen.getByTestId('reading-value-input'), {
        target: { value: '122' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(onSubmit).toHaveBeenCalledWith({
      id: 7,
      date: '2026-10-15',
      slot: 'After breakfast',
      value: 122,
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('displays server error message when onSubmit rejects', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new Error('You already have an After lunch reading for this date.'));

    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
        initialSlot="After lunch"
      />
    );

    await act(async () => {
      fireEvent.change(screen.getByTestId('reading-value-input'), {
        target: { value: '145' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(screen.getByTestId('reading-form-error')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });

  it('submits valid reading and selects chosen slot', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <ReadingModal
        isOpen={true}
        onClose={onClose}
        onSubmit={onSubmit}
        selectedDate="2026-10-15"
        initialSlot="Morning (fasting)"
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('slot-option-after-dinner'));
      fireEvent.change(screen.getByTestId('reading-value-input'), {
        target: { value: '118' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('save-reading-button'));
    });

    expect(onSubmit).toHaveBeenCalledWith({
      id: undefined,
      date: '2026-10-15',
      slot: 'After dinner',
      value: 118,
    });
    expect(onClose).toHaveBeenCalled();
  });
});
