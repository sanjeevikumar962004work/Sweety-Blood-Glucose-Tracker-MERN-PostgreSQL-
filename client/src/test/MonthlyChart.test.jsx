import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MonthlyChart } from '../components/MonthlyChart.jsx';

describe('MonthlyChart Component', () => {
  it('renders friendly empty state when there are no readings for the month', () => {
    render(<MonthlyChart series={[]} selectedDate="2026-10-15" />);

    expect(screen.getByTestId('chart-empty-state')).toBeInTheDocument();
    expect(screen.getByText('No chart data for October 2026')).toBeInTheDocument();
  });

  it('renders chart container when readings exist', () => {
    const series = [
      { id: 1, reading_date: '2026-10-01', slot: 'Morning (fasting)', value: 95 },
      { id: 2, reading_date: '2026-10-15', slot: 'After lunch', value: 140 },
    ];

    render(<MonthlyChart series={series} selectedDate="2026-10-15" />);

    expect(screen.getByTestId('monthly-line-chart')).toBeInTheDocument();
    expect(screen.getByText(/Monthly Glucose Trend \(October 2026\)/i)).toBeInTheDocument();
  });
});
