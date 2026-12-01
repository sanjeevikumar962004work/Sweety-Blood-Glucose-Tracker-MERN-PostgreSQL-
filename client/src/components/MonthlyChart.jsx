import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatFriendlyDate } from '../utils/date.js';

function shortDateLabel(dateStr) {
  if (!dateStr) return '';
  const [, month, day] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[month - 1]}`;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-date">{formatFriendlyDate(item.reading_date)}</div>
      <div className="chart-tooltip-slot">{item.slot}</div>
      <div className="chart-tooltip-value">{item.value} mg/dl</div>
    </div>
  );
}

export function MonthlyChart({ series = [], selectedDate }) {
  const monthLabel = selectedDate
    ? (() => {
        const [y, m] = selectedDate.split('-').map(Number);
        const months = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December',
        ];
        return `${months[m - 1]} ${y}`;
      })()
    : 'Selected Month';

  const chartData = series.map((item) => ({
    ...item,
    shortLabel: shortDateLabel(item.reading_date),
  }));

  return (
    <section className="chart-section" aria-labelledby="chart-heading" data-testid="monthly-chart-section">
      <div className="chart-card">
        <div className="chart-header">
          <div>
            <h2 id="chart-heading" className="section-title">
              <span>📈</span> Monthly Glucose Trend ({monthLabel})
            </h2>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              Chronological plot of readings for {monthLabel} with target reference markers (70 &amp; 180 mg/dl).
            </p>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="empty-state" data-testid="chart-empty-state">
            <div className="empty-state-icon">📉</div>
            <div className="empty-state-title">No chart data for {monthLabel}</div>
            <div className="empty-state-text">
              Log readings in {monthLabel} to visualize your blood glucose trend over the month.
            </div>
          </div>
        ) : (
          <div className="chart-container" data-testid="monthly-line-chart">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData} margin={{ top: 16, right: 20, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  stroke="#cbd5e1"
                />
                <YAxis
                  domain={[40, 'auto']}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  stroke="#cbd5e1"
                  unit=" mg/dl"
                  width={78}
                />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine
                  y={70}
                  stroke="#d97706"
                  strokeDasharray="4 4"
                  label={{ value: 'Low (70)', position: 'insideBottomRight', fill: '#d97706', fontSize: 11 }}
                />
                <ReferenceLine
                  y={180}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{ value: 'High (180)', position: 'insideTopRight', fill: '#dc2626', fontSize: 11 }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
