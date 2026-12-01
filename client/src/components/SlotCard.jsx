import React from 'react';
import { SLOT_INFO } from '../utils/date.js';

function getGlucoseStatus(slot, value) {
  if (value < 70) {
    return { label: 'Low', className: 'low' };
  }

  const isFasting = slot === 'Morning (fasting)';
  const normalUpper = isFasting ? 100 : 140;
  const elevatedUpper = isFasting ? 125 : 180;

  if (value <= normalUpper) {
    return { label: 'Normal', className: 'normal' };
  }
  if (value <= elevatedUpper) {
    return { label: 'Pre-diabetes / Elevated', className: 'low' };
  }
  return { label: 'High', className: 'high' };
}

export function SlotCard({ slot, reading, onAdd, onEdit, onDelete }) {
  const info = SLOT_INFO[slot] || { icon: '🩸', label: slot, desc: '' };
  const hasReading = Boolean(reading);

  return (
    <div
      className={`slot-card ${hasReading ? 'is-filled' : ''}`}
      data-testid={`slot-card-${slot.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
    >
      <div className="slot-header">
        <div className="slot-title-area">
          <span className="slot-icon" aria-hidden="true">
            {info.icon}
          </span>
          <div>
            <div className="slot-name">{info.label}</div>
            <div className="slot-subtext">{info.desc}</div>
          </div>
        </div>
      </div>

      {hasReading ? (
        <div>
          <div className="slot-value-display">
            <span className="glucose-number" data-testid="reading-value">
              {reading.value}
            </span>
            <span className="glucose-unit">mg/dl</span>
          </div>

          <div>
            {(() => {
              const status = getGlucoseStatus(slot, reading.value);
              return (
                <span className={`status-pill ${status.className}`}>
                  {status.label}
                </span>
              );
            })()}
          </div>

          <div className="slot-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(reading)}
              data-testid="edit-reading-button"
            >
              ✏️ Edit
            </button>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => onDelete(reading.id)}
              data-testid="delete-reading-button"
            >
              🗑️ Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="slot-empty-state">
          <p>No reading recorded</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onAdd(slot)}
            data-testid={`add-slot-${slot.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
          >
            + Add reading
          </button>
        </div>
      )}
    </div>
  );
}
