import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { formatFriendlyDate, getTodayDateString } from '../utils/date.js';
import { MonthlyChart } from './MonthlyChart.jsx';
import { ReportsSection } from './ReportsSection.jsx';

export function DoctorDashboard({ user }) {
  const today = getTodayDateString();
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [patientReports, setPatientReports] = useState(null);

  const [assignEmail, setAssignEmail] = useState('');
  const [banner, setBanner] = useState(null);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);

  const showBanner = (type, message) => {
    setBanner({ type, message });
    setTimeout(() => {
      setBanner((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const loadPatients = useCallback(async () => {
    setLoadingPatients(true);
    try {
      const res = await api.getDoctorPatients();
      const list = res.patients || [];
      setPatients(list);
      if (list.length > 0 && !list.some((p) => p.id === selectedPatientId)) {
        setSelectedPatientId(list[0].id);
      } else if (list.length === 0) {
        setSelectedPatientId(null);
        setPatientReports(null);
      }
    } catch (err) {
      showBanner('danger', err.message || 'Failed to load assigned patients.');
    } finally {
      setLoadingPatients(false);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const activePatient = patients.find((p) => p.id === selectedPatientId);

  useEffect(() => {
    if (!selectedPatientId || !activePatient || activePatient.status !== 'accepted') {
      setPatientReports(null);
      return;
    }

    setLoadingReports(true);
    api
      .getPatientReports(selectedPatientId, selectedDate)
      .then((res) => {
        setPatientReports(res);
      })
      .catch((err) => {
        showBanner('danger', err.message || 'Failed to load patient reports.');
      })
      .finally(() => {
        setLoadingReports(false);
      });
  }, [selectedPatientId, selectedDate, activePatient?.status]);

  const handleAssignPatient = async (e) => {
    e.preventDefault();
    if (!assignEmail.trim()) {
      showBanner('danger', 'Please enter a patient email address.');
      return;
    }

    try {
      const res = await api.assignPatient(assignEmail.trim());
      setAssignEmail('');
      showBanner('success', res.message || `Access request sent to ${res.patient.name}.`);
      await loadPatients();
      setSelectedPatientId(res.patient.id);
    } catch (err) {
      showBanner('danger', err.message || 'Could not request patient access.');
    }
  };

  const handleUnassign = async (patient) => {
    if (!window.confirm(`Remove ${patient.name} from your patient list?`)) return;
    try {
      await api.unassignPatient(patient.id);
      showBanner('success', `Removed ${patient.name}.`);
      await loadPatients();
    } catch (err) {
      showBanner('danger', err.message || 'Failed to remove patient.');
    }
  };

  return (
    <main className="main-content" data-testid="doctor-dashboard">
      {banner && (
        <div className={`alert alert-${banner.type}`} role="alert">
          <span>{banner.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{banner.message}</span>
        </div>
      )}

      <div className="dashboard-topbar">
        <div>
          <h1 className="section-title" style={{ marginBottom: '0.15rem' }}>
            <span>🩺</span> Doctor Portal — Dr. {user.name}
          </h1>
          <p className="section-desc" style={{ marginBottom: 0 }}>
            Request access by patient email and review reports once approved by the patient.
          </p>
        </div>

        <form className="doctor-assign-form" onSubmit={handleAssignPatient}>
          <input
            type="email"
            className="form-input"
            placeholder="Request patient by email..."
            value={assignEmail}
            onChange={(e) => setAssignEmail(e.target.value)}
            data-testid="assign-patient-email"
          />
          <button type="submit" className="btn btn-primary" data-testid="assign-patient-btn">
            + Request Access
          </button>
        </form>
      </div>

      {loadingPatients ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading assigned patients...</p>
      ) : patients.length === 0 ? (
        <div className="empty-state" data-testid="doctor-empty-patients">
          <div className="empty-state-icon">🩺</div>
          <div className="empty-state-title">No patients assigned yet</div>
          <div className="empty-state-text">
            Enter a registered patient&apos;s email above to send a consent request and review their glucose reports once approved.
          </div>
        </div>
      ) : (
        <>
          <section className="doctor-patients-section" aria-label="Assigned patients">
            <div className="doctor-patients-grid">
              {patients.map((patient) => (
                <div
                  key={patient.id}
                  className={`doctor-patient-card ${patient.id === selectedPatientId ? 'active' : ''}`}
                  onClick={() => setSelectedPatientId(patient.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedPatientId(patient.id);
                  }}
                  data-testid={`patient-card-${patient.id}`}
                >
                  <div className="doctor-patient-top">
                    <div>
                      <div className="doctor-patient-name">
                        {patient.name}{' '}
                        <span
                          className={`consent-pill ${patient.status === 'accepted' ? 'approved' : 'pending'}`}
                        >
                          {patient.status === 'accepted' ? 'Approved' : 'Pending'}
                        </span>
                      </div>
                      <div className="doctor-patient-email">{patient.email}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnassign(patient);
                      }}
                      title="Remove patient"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="doctor-patient-meta">
                    {patient.status === 'accepted' ? (
                      <>
                        <span>{patient.total_readings || 0} readings</span>
                        <span>
                          {patient.last_reading_date
                            ? `Last: ${formatFriendlyDate(patient.last_reading_date)}`
                            : 'No readings yet'}
                        </span>
                      </>
                    ) : (
                      <span>Awaiting patient approval</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {activePatient && activePatient.status !== 'accepted' ? (
            <div className="empty-state" style={{ marginTop: '1.5rem' }} data-testid="pending-consent-notice">
              <div className="empty-state-icon">⏳</div>
              <div className="empty-state-title">Waiting for {activePatient.name}&apos;s approval</div>
              <div className="empty-state-text">
                For patient privacy, glucose readings and reports stay hidden until {activePatient.name} approves your access request from their dashboard.
              </div>
            </div>
          ) : (
            activePatient && (
              <>
                <div className="dashboard-topbar" style={{ marginTop: '1.5rem' }}>
                  <div>
                    <div className="section-title" style={{ marginBottom: 0 }}>
                      Viewing Reports: {activePatient.name}
                    </div>
                    <div className="form-help" style={{ marginTop: 0 }}>
                      {activePatient.email}
                    </div>
                  </div>
                  <div className="date-picker-section">
                    <label className="date-picker-label" htmlFor="doctor-report-date">
                      Report Date:
                    </label>
                    <input
                      id="doctor-report-date"
                      type="date"
                      className="date-input-field"
                      value={selectedDate}
                      max={today}
                      onChange={(e) => {
                        if (e.target.value) setSelectedDate(e.target.value);
                      }}
                    />
                  </div>
                </div>

                {loadingReports ? (
                  <p style={{ color: 'var(--text-muted)' }}>Loading patient reports...</p>
                ) : (
                  patientReports && (
                    <>
                      <ReportsSection reports={patientReports} selectedDate={selectedDate} />
                      <MonthlyChart
                        series={patientReports.monthlySeries || []}
                        selectedDate={selectedDate}
                      />
                    </>
                  )
                )}
              </>
            )
          )}
        </>
      )}
    </main>
  );
}
