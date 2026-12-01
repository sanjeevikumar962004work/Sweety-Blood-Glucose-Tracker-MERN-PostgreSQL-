import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReportsSection } from '../components/ReportsSection.jsx';

describe('ReportsSection Component', () => {
  it('renders all 3 reports: Daily, Month-to-date, Monthly', () => {
    const mockReports = {
      selectedDate: '2026-10-15',
      daily: {
        dateRange: '15 Oct 2026',
        count: 2,
        highest: 135,
        lowest: 95,
        average: 115.0,
        readings: [
          { id: 1, slot: 'Morning (fasting)', value: 95 },
          { id: 2, slot: 'After lunch', value: 135 },
        ],
      },
      monthToDate: {
        dateRange: '1 Oct – 15 Oct 2026',
        count: 14,
        highest: 160,
        lowest: 88,
        average: 122.4,
      },
      monthly: {
        dateRange: '1 Sep – 30 Sep 2026',
        count: 0,
        highest: null,
        lowest: null,
        average: null,
      },
    };

    render(<ReportsSection reports={mockReports} selectedDate="2026-10-15" />);

    // Titles & Date ranges
    expect(screen.getByText('15 Oct 2026')).toBeInTheDocument();
    expect(screen.getByText('1 Oct – 15 Oct 2026')).toBeInTheDocument();
    expect(screen.getByText('1 Sep – 30 Sep 2026')).toBeInTheDocument();

    // Daily stats
    expect(screen.getByTestId('daily-count')).toHaveTextContent('2 / 4');
    expect(screen.getByText('95 mg/dl')).toBeInTheDocument();
    expect(screen.getByText('135 mg/dl')).toBeInTheDocument();

    // Monthly empty state
    expect(
      screen.getByText('No readings were recorded during the whole previous calendar month.')
    ).toBeInTheDocument();
  });

  it('renders friendly empty states when all reports have no readings', () => {
    const emptyReports = {
      selectedDate: '2026-05-10',
      daily: { dateRange: '10 May 2026', count: 0, highest: null, lowest: null, average: null, readings: [] },
      monthToDate: { dateRange: '1 May – 10 May 2026', count: 0, highest: null, lowest: null, average: null },
      monthly: { dateRange: '1 Apr – 30 Apr 2026', count: 0, highest: null, lowest: null, average: null },
    };

    render(<ReportsSection reports={emptyReports} selectedDate="2026-05-10" />);

    expect(screen.getByText('No readings for this day')).toBeInTheDocument();
    expect(screen.getByText('No readings this month yet')).toBeInTheDocument();
    expect(screen.getByText('No previous month data')).toBeInTheDocument();
  });
});
