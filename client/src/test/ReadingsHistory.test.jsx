import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReadingsHistory } from '../components/ReadingsHistory.jsx';

describe('ReadingsHistory Component', () => {
  it('renders paginated readings and triggers page navigation', () => {
    const onPageChange = vi.fn();
    const readings = [
      { id: 1, reading_date: '2026-10-15', slot: 'Morning (fasting)', value: 94 },
      { id: 2, reading_date: '2026-10-14', slot: 'After lunch', value: 132 },
    ];
    const pagination = {
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: false,
    };

    render(
      <ReadingsHistory
        readings={readings}
        pagination={pagination}
        onPageChange={onPageChange}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByTestId('history-total-badge')).toHaveTextContent('5 total readings');
    expect(screen.getAllByTestId('history-row')).toHaveLength(2);
    expect(screen.getByTestId('pagination-info')).toHaveTextContent('Page 1 of 3');
    expect(screen.getByTestId('pagination-prev')).toBeDisabled();

    fireEvent.click(screen.getByTestId('pagination-next'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
