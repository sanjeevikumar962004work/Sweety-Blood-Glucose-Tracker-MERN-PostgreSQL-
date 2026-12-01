import React from 'react';

export function DoctorAccessPanel({ doctors = [], onRespond, onRevoke }) {
  if (!doctors || doctors.length === 0) {
    return null;
  }

  return (
    <section
      className="doctor-access-section"
      aria-labelledby="doctor-access-heading"
      data-testid="doctor-access-panel"
    >
      <div className="history-card">
        <div className="history-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 id="doctor-access-heading" className="section-title">
              <span>🩺</span> Doctor Access &amp; Privacy
            </h2>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              Approve or revoke doctor requests to view your glucose reports.
            </p>
          </div>
        </div>

        <div className="doctor-access-list">
          {doctors.map((item) => (
            <div key={item.id} className="doctor-access-row" data-testid={`doctor-access-${item.id}`}>
              <div>
                <div className="doctor-patient-name">
                  Dr. {item.doctor_name}{' '}
                  <span
                    className={`consent-pill ${item.status === 'accepted' ? 'approved' : 'pending'}`}
                  >
                    {item.status === 'accepted' ? 'Approved' : 'Pending request'}
                  </span>
                </div>
                <div className="doctor-patient-email">{item.doctor_email}</div>
              </div>

              <div className="history-actions-cell">
                {item.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onRespond(item.id, 'accept')}
                      data-testid={`approve-doctor-${item.id}`}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onRespond(item.id, 'decline')}
                      data-testid={`decline-doctor-${item.id}`}
                    >
                      Decline
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => onRevoke(item.id)}
                    data-testid={`revoke-doctor-${item.id}`}
                  >
                    Revoke Access
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
