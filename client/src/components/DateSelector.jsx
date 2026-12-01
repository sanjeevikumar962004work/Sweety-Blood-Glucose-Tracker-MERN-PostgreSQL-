import React from 'react';
import { formatFriendlyDate, getTodayDateString, pad2 } from '../utils/date.js';

export function DateSelector({ selectedDate, onDateChange, onAddReadingClick }) {
  const today = getTodayDateString();

  const handlePrevDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() - 1);
    const prev = `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
    onDateChange(prev);
  };

  const handleNextDay = () => {
    if (selectedDate >= today) return;
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + 1);
    const next = `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
    if (next <= today) {
      onDateChange(next);
    }
  };

  const isToday = selectedDate === today;

  return (
    <div className="dashboard-topbar">
      <div className="date-picker-section">
        <span className="date-picker-label">Date:</span>
        <div className="date-input-group">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handlePrevDay}
            title="Previous day"
            data-testid="prev-day-btn"
          >
            ◀
          </button>

          <input
            type="date"
            className="date-input-field"
            value={selectedDate}
            max={today}
            onChange={(e) => {
              if (e.target.value) {
                onDateChange(e.target.value);
              }
            }}
            data-testid="selected-date-input"
          />

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleNextDay}
            disabled={isToday}
            title={isToday ? 'Cannot select a future date' : 'Next day'}
            data-testid="next-day-btn"
          >
            ▶
          </button>

          {!isToday && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onDateChange(today)}
              data-testid="today-btn"
            >
              Today
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onAddReadingClick}
          data-testid="record-reading-btn"
        >
          + Record Reading
        </button>
      </div>
    </div>
  );
}
