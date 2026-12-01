import React from 'react';
import { SLOT_INFO } from '../utils/date.js';

function EmptyState({ title, text }) {
  return (
    <div className="empty-state" data-testid="report-empty-state">
      <div className="empty-state-icon">📋</div>
      <div className="empty-state-title">{title}</div>
      <div className="empty-state-text">{text}</div>
    </div>
  );
}

function StatDisplay({ highest, lowest, average }) {
  return (
    <div className="stats-grid">
      <div className="stat-box">
        <div className="stat-label">Highest</div>
        <div className="stat-value" data-testid="stat-highest">
          {highest}
        </div>
        <div className="stat-unit">mg/dl</div>
      </div>
      <div className="stat-box">
        <div className="stat-label">Lowest</div>
        <div className="stat-value" data-testid="stat-lowest">
          {lowest}
        </div>
        <div className="stat-unit">mg/dl</div>
      </div>
      <div className="stat-box">
        <div className="stat-label">Average</div>
        <div className="stat-value" data-testid="stat-average">
          {average}
        </div>
        <div className="stat-unit">mg/dl</div>
      </div>
    </div>
  );
}

export function ReportsSection({ reports, selectedDate, loading = false }) {
  if (loading && !reports) {
    return (
      <section className="reports-section" aria-labelledby="reports-heading" aria-busy="true">
        <h2 id="reports-heading" className="section-title">
          <span>📊</span> Glucose Reports & Insights
        </h2>
        <p className="section-desc">Loading daily, month-to-date, and previous month reports...</p>
      </section>
    );
  }

  if (!reports) return null;

  const { daily, monthToDate, monthly } = reports;

  return (
    <section className="reports-section" aria-labelledby="reports-heading">
      <h2 id="reports-heading" className="section-title">
        <span>📊</span> Glucose Reports & Insights
      </h2>
      <p className="section-desc">
        Summary of highest, lowest, and average readings across daily, month-to-date, and previous month periods.
      </p>

      <div className="reports-grid">
        {/* Daily Report */}
        <div className="report-card" data-testid="daily-report-card">
          <div className="report-card-header">
            <span className="report-type-badge">Daily Report</span>
            <div className="report-card-title">Day Summary</div>
            <div className="report-date-range">{daily?.dateRange || selectedDate}</div>
          </div>

          {!daily || daily.count === 0 ? (
            <EmptyState
              title="No readings for this day"
              text="Add your morning, breakfast, lunch, or dinner readings to see daily stats."
            />
          ) : (
            <>
              <StatDisplay
                highest={daily.highest}
                lowest={daily.lowest}
                average={daily.average}
              />

              <div className="readings-count-row">
                <span>Total Readings</span>
                <span className="readings-count-value" data-testid="daily-count">
                  {daily.count} / 4
                </span>
              </div>

              {daily.readings && daily.readings.length > 0 && (
                <div className="daily-readings-list">
                  <div className="daily-readings-heading">Readings by Slot</div>
                  {daily.readings.map((r) => {
                    const info = SLOT_INFO[r.slot] || { icon: '🩸' };
                    return (
                      <div key={r.id} className="daily-reading-item" data-testid="daily-reading-item">
                        <span className="daily-reading-slot">
                          <span>{info.icon}</span>
                          <span>{r.slot}</span>
                        </span>
                        <span className="daily-reading-val">{r.value} mg/dl</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Month-to-date Report */}
        <div className="report-card" data-testid="mtd-report-card">
          <div className="report-card-header">
            <span className="report-type-badge">Month-to-Date</span>
            <div className="report-card-title">Current Month</div>
            <div className="report-date-range">{monthToDate?.dateRange}</div>
          </div>

          {!monthToDate || monthToDate.count === 0 ? (
            <EmptyState
              title="No readings this month yet"
              text="Your month-to-date trends will automatically appear here as you log readings."
            />
          ) : (
            <>
              <StatDisplay
                highest={monthToDate.highest}
                lowest={monthToDate.lowest}
                average={monthToDate.average}
              />

              <div className="readings-count-row">
                <span>Total Readings</span>
                <span className="readings-count-value" data-testid="mtd-count">
                  {monthToDate.count} {monthToDate.count === 1 ? 'reading' : 'readings'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Monthly (Previous Month) Report */}
        <div className="report-card" data-testid="monthly-report-card">
          <div className="report-card-header">
            <span className="report-type-badge">Monthly</span>
            <div className="report-card-title">Previous Month</div>
            <div className="report-date-range">{monthly?.dateRange}</div>
          </div>

          {!monthly || monthly.count === 0 ? (
            <EmptyState
              title="No previous month data"
              text="No readings were recorded during the whole previous calendar month."
            />
          ) : (
            <>
              <StatDisplay
                highest={monthly.highest}
                lowest={monthly.lowest}
                average={monthly.average}
              />

              <div className="readings-count-row">
                <span>Total Readings</span>
                <span className="readings-count-value" data-testid="monthly-count">
                  {monthly.count} {monthly.count === 1 ? 'reading' : 'readings'}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
