import React from 'react';

export function Navbar({ user, onLogout }) {
  return (
    <header className="app-header">
      <div className="header-container">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            🩸
          </div>
          <div>
            <div className="brand-title">Sweety</div>
            <div className="brand-subtitle">Blood Glucose Tracker</div>
          </div>
        </div>

        {user && (
          <div className="user-profile">
            <div className="user-badge">
              <span className="user-name" data-testid="user-name">
                {user.name}{' '}
                {user.role === 'doctor' && (
                  <span className="role-badge role-doctor">Doctor</span>
                )}
              </span>
              <span className="user-email">{user.email}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="btn btn-secondary btn-sm"
              data-testid="logout-button"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
