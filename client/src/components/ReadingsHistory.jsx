import React from 'react';
import { formatFriendlyDate, SLOT_INFO } from '../utils/date.js';

export function ReadingsHistory({
  readings = [],
  pagination,
  onPageChange,
  onEdit,
  onDelete,
  loading = false,
}) {
  return (
    <section className="history-section" aria-labelledby="history-heading" data-testid="readings-history-section">
      <div className="history-card">
        <div className="history-header">
          <div>
            <h2 id="history-heading" className="section-title">
              <span>🗂️</span> All Readings History
            </h2>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              Browse all your recorded blood glucose entries across dates.
            </p>
          </div>

          {pagination && (
            <span className="readings-count-value" data-testid="history-total-badge">
              {pagination.total} total {pagination.total === 1 ? 'reading' : 'readings'}
            </span>
          )}
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', padding: '1rem 0' }}>Loading history...</p>
        ) : readings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <div className="empty-state-title">No readings recorded yet</div>
            <div className="empty-state-text">
              Your blood glucose log history will appear here once you add your first reading.
            </div>
          </div>
        ) : (
          <>
            <div className="history-table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time Slot</th>
                    <th>Glucose</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((reading) => {
                    const info = SLOT_INFO[reading.slot] || { icon: '🩸' };
                    return (
                      <tr key={reading.id} data-testid="history-row">
                        <td className="history-date-cell">
                          {formatFriendlyDate(reading.reading_date)}
                        </td>
                        <td>
                          <span className="daily-reading-slot">
                            <span>{info.icon}</span>
                            <span>{reading.slot}</span>
                          </span>
                        </td>
                        <td>
                          <span className="history-value">{reading.value} mg/dl</span>
                        </td>
                        <td className="history-actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onEdit(reading)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => onDelete(reading.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="pagination-bar" data-testid="pagination-bar">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => onPageChange(pagination.page - 1)}
                  data-testid="pagination-prev"
                >
                  ◀ Previous
                </button>
                <span className="pagination-info" data-testid="pagination-info">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => onPageChange(pagination.page + 1)}
                  data-testid="pagination-next"
                >
                  Next ▶
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
