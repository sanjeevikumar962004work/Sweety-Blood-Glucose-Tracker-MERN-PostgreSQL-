import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SlotCard } from '../components/SlotCard.jsx';

describe('SlotCard Component', () => {
  it('renders empty slot state with "+ Add reading" button', () => {
    const onAdd = vi.fn();
    render(
      <SlotCard
        slot="Morning (fasting)"
        reading={null}
        onAdd={onAdd}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Morning (fasting)')).toBeInTheDocument();
    expect(screen.getByText('No reading recorded')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /\+ add reading/i });
    fireEvent.click(addBtn);
    expect(onAdd).toHaveBeenCalledWith('Morning (fasting)');
  });

  it('renders recorded reading with value, unit, status and edit/delete buttons', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const reading = {
      id: 42,
      reading_date: '2026-10-15',
      slot: 'After breakfast',
      value: 128,
    };

    render(
      <SlotCard
        slot="After breakfast"
        reading={reading}
        onAdd={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText('128')).toBeInTheDocument();
    expect(screen.getByText('mg/dl')).toBeInTheDocument();
    expect(screen.getByText('Normal')).toBeInTheDocument();

    const editBtn = screen.getByTestId('edit-reading-button');
    fireEvent.click(editBtn);
    expect(onEdit).toHaveBeenCalledWith(reading);

    const deleteBtn = screen.getByTestId('delete-reading-button');
    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith(42);
  });
});
