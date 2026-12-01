import React, { useCallback, useEffect, useState } from 'react';
import { AuthForm } from './components/AuthForm.jsx';
import { DateSelector } from './components/DateSelector.jsx';
import { DoctorAccessPanel } from './components/DoctorAccessPanel.jsx';
import { DoctorDashboard } from './components/DoctorDashboard.jsx';
import { MonthlyChart } from './components/MonthlyChart.jsx';
import { Navbar } from './components/Navbar.jsx';
import { ReadingModal } from './components/ReadingModal.jsx';
import { ReadingsHistory } from './components/ReadingsHistory.jsx';
import { ReportsSection } from './components/ReportsSection.jsx';
import { SlotCard } from './components/SlotCard.jsx';
import { api } from './services/api.js';
import { formatFriendlyDate, getTodayDateString, SLOTS } from './utils/date.js';

export function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [readings, setReadings] = useState([]);
  const [reports, setReports] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  // Paginated history state
  const [historyReadings, setHistoryReadings] = useState([]);
  const [historyPagination, setHistoryPagination] = useState(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [doctorAccessList, setDoctorAccessList] = useState([]);

  // Notifications
  const [banner, setBanner] = useState(null); // { type: 'success' | 'danger', message: string }

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [modalSlot, setModalSlot] = useState('Morning (fasting)');

  const showBanner = (type, message) => {
    setBanner({ type, message });
    setTimeout(() => {
      setBanner((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Check auth status on mount
  useEffect(() => {
    const token = localStorage.getItem('sweety_token');
    if (!token) {
      setAuthChecking(false);
      return;
    }

    api
      .me()
      .then((res) => {
        if (res?.user && ['patient', 'doctor'].includes(res.user.role)) {
          setUser(res.user);
        } else {
          localStorage.removeItem('sweety_token');
          setUser(null);
        }
      })
      .catch(() => {
        localStorage.removeItem('sweety_token');
        setUser(null);
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, []);

  // Fetch readings and reports whenever user or selectedDate changes
  const loadDashboardData = useCallback(async () => {
    if (!user || user.role === 'doctor') return;
    setLoadingData(true);
    try {
      const [readingsRes, reportsRes] = await Promise.all([
        api.getReadings(selectedDate),
        api.getReports(selectedDate),
      ]);
      setReadings(readingsRes.readings || []);
      setReports(reportsRes);
    } catch (err) {
      showBanner('danger', err.message || 'Failed to load dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, [user, selectedDate]);

  const loadHistory = useCallback(async (pageToLoad = historyPage) => {
    if (!user || user.role === 'doctor') return;
    setLoadingHistory(true);
    try {
      const res = await api.getPaginatedReadings(pageToLoad, 20);
      setHistoryReadings(res.readings || []);
      setHistoryPagination(res.pagination || null);
    } catch (err) {
      showBanner('danger', err.message || 'Failed to load readings history.');
    } finally {
      setLoadingHistory(false);
    }
  }, [user, historyPage]);

  const loadDoctorAccess = useCallback(async () => {
    if (!user || user.role === 'doctor') return;
    try {
      const res = await api.getPatientDoctors();
      setDoctorAccessList(res.doctors || []);
    } catch {
      // non-blocking
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    loadHistory(historyPage);
  }, [loadHistory, historyPage]);

  useEffect(() => {
    loadDoctorAccess();
  }, [loadDoctorAccess]);

  const handleLogout = () => {
    localStorage.removeItem('sweety_token');
    setUser(null);
    setReadings([]);
    setReports(null);
    setHistoryReadings([]);
    setHistoryPagination(null);
    setDoctorAccessList([]);
  };

  const handleRespondDoctorRequest = async (assignmentId, action) => {
    try {
      await api.respondToDoctorRequest(assignmentId, action);
      showBanner('success', action === 'accept' ? 'Doctor access approved.' : 'Doctor request declined.');
      await loadDoctorAccess();
    } catch (err) {
      showBanner('danger', err.message || 'Could not update doctor access.');
    }
  };

  const handleRevokeDoctorAccess = async (assignmentId) => {
    if (!window.confirm('Revoke this doctor’s access to your glucose reports?')) return;
    try {
      await api.revokeDoctorAccess(assignmentId);
      showBanner('success', 'Doctor access revoked.');
      await loadDoctorAccess();
    } catch (err) {
      showBanner('danger', err.message || 'Could not revoke doctor access.');
    }
  };

  const handleOpenAddModal = (slot = 'Morning (fasting)') => {
    setEditingReading(null);
    setModalSlot(slot);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (reading) => {
    setEditingReading(reading);
    setModalSlot(reading.slot);
    setIsModalOpen(true);
  };

  const handleSaveReading = async ({ id, date, slot, value }) => {
    if (id) {
      await api.updateReading(id, { date, slot, value });
      showBanner('success', `Updated ${slot} reading.`);
    } else {
      await api.createReading({ date, slot, value });
      showBanner('success', `Added ${slot} reading (${value} mg/dl).`);
    }
    // Refresh dashboard and history
    await Promise.all([loadDashboardData(), loadHistory(historyPage)]);
  };

  const handleDeleteReading = async (id) => {
    const target =
      readings.find((r) => r.id === id) ||
      historyReadings.find((r) => r.id === id);
    const confirmed = window.confirm(
      `Are you sure you want to delete the ${target?.slot || 'this'} reading?`
    );
    if (!confirmed) return;

    try {
      await api.deleteReading(id);
      showBanner('success', 'Reading deleted.');
      await Promise.all([loadDashboardData(), loadHistory(historyPage)]);
    } catch (err) {
      showBanner('danger', err.message || 'Failed to delete reading.');
    }
  };

  if (authChecking) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading Sweety...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <Navbar user={null} />
        <AuthForm onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />
      </div>
    );
  }

  if (user.role === 'doctor') {
    return (
      <div>
        <Navbar user={user} onLogout={handleLogout} />
        <DoctorDashboard user={user} />
      </div>
    );
  }

  const readingsMap = new Map();
  readings.forEach((r) => {
    readingsMap.set(r.slot, r);
  });

  return (
    <div>
      <Navbar user={user} onLogout={handleLogout} />

      <main className="main-content">
        {banner && (
          <div
            className={`alert alert-${banner.type}`}
            role="alert"
            data-testid="app-banner"
          >
            <span>{banner.type === 'success' ? '✅' : '⚠️'}</span>
            <span>{banner.message}</span>
          </div>
        )}

        {/* Date Selector & Action Bar */}
        <DateSelector
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onAddReadingClick={() => handleOpenAddModal('Morning (fasting)')}
        />

        {/* Slots Grid */}
        <section className="slots-container" aria-labelledby="slots-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
            <h2 id="slots-heading" className="section-title">
              <span>🩸</span> Readings for {formatFriendlyDate(selectedDate)}
            </h2>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              {loadingData ? 'Refreshing...' : `${readings.length} of 4 slots logged`}
            </span>
          </div>
          <p className="section-desc">
            Record up to 4 daily blood glucose readings across morning fasting, breakfast, lunch, and dinner.
          </p>

          <div className="slots-grid">
            {SLOTS.map((slot) => (
              <SlotCard
                key={slot}
                slot={slot}
                reading={readingsMap.get(slot)}
                onAdd={handleOpenAddModal}
                onEdit={handleOpenEditModal}
                onDelete={handleDeleteReading}
              />
            ))}
          </div>
        </section>

        {/* Reports Section */}
        <ReportsSection reports={reports} selectedDate={selectedDate} loading={loadingData} />

        {/* Monthly Trend Line Chart */}
        {reports && (
          <MonthlyChart
            series={reports.monthlySeries || []}
            selectedDate={selectedDate}
          />
        )}

        {/* Paginated Readings History */}
        <ReadingsHistory
          readings={historyReadings}
          pagination={historyPagination}
          onPageChange={(newPage) => setHistoryPage(newPage)}
          onEdit={handleOpenEditModal}
          onDelete={handleDeleteReading}
          loading={loadingHistory}
        />

        {/* Patient Consent Panel for Doctor Access */}
        <DoctorAccessPanel
          doctors={doctorAccessList}
          onRespond={handleRespondDoctorRequest}
          onRevoke={handleRevokeDoctorAccess}
        />
      </main>

      {/* Add / Edit Reading Modal */}
      <ReadingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveReading}
        initialData={editingReading}
        initialSlot={modalSlot}
        selectedDate={selectedDate}
        existingReadings={
          editingReading && editingReading.reading_date !== selectedDate
            ? historyReadings
            : readings
        }
      />
    </div>
  );
}
