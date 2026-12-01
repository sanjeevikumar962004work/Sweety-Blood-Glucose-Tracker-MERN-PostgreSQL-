import React, { useEffect, useState } from 'react';
import { getTodayDateString, SLOTS } from '../utils/date.js';
import { validateReading } from '../utils/validation.js';

export function ReadingModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  initialSlot = 'Morning (fasting)',
  selectedDate,
  existingReadings = [],
}) {
  const today = getTodayDateString();

  const [date, setDate] = useState(selectedDate || today);
  const [slot, setSlot] = useState(initialSlot);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setDate(initialData.reading_date || selectedDate || today);
      setSlot(initialData.slot || 'Morning (fasting)');
      setValue(String(initialData.value ?? ''));
    } else {
      setDate(selectedDate || today);
      setSlot(initialSlot || 'Morning (fasting)');
      setValue('');
    }
    setError('');
  }, [initialData, initialSlot, selectedDate, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validation using the exact rule set
    const validation = validateReading({
      date,
      slot,
      value,
      existingReadings,
      currentReadingId: initialData?.id,
    });

    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        id: initialData?.id,
        date,
        slot,
        value: Number(value),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save glucose reading.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="modal-title" className="modal-title">
            {initialData ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {error && (
              <div
                className="alert alert-danger"
                role="alert"
                data-testid="reading-form-error"
              >
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="reading-date">
                Date
              </label>
              <input
                id="reading-date"
                type="date"
                className="form-input"
                max={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                data-testid="reading-date-input"
              />
              <div className="form-help">Readings cannot be logged for future dates.</div>
            </div>

            <div className="form-group">
              <label className="form-label">Time Slot</label>
              <div className="slot-pill-group">
                {SLOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`slot-pill-btn ${slot === s ? 'active' : ''}`}
                    onClick={() => setSlot(s)}
                    data-testid={`slot-option-${s.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                  >
                    <span>{slot === s ? '●' : '○'}</span>
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reading-value">
                Glucose Value (mg/dl)
              </label>
              <input
                id="reading-value"
                type="number"
                min="40"
                max="600"
                step="1"
                placeholder="e.g. 115"
                className="form-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                data-testid="reading-value-input"
                autoFocus
              />
              <div className="form-help">Must be a whole number between 40 and 600 mg/dl.</div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
                data-testid="save-reading-button"
              >
                {isSubmitting
                  ? 'Saving...'
                  : initialData
                  ? 'Update Reading'
                  : 'Save Reading'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
