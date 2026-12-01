import React, { useState } from 'react';
import { api } from '../services/api.js';

const AUTH_MODES = {
  PATIENT_LOGIN: 'patient_login',
  DOCTOR_LOGIN: 'doctor_login',
  PATIENT_SIGNUP: 'patient_signup',
};

export function AuthForm({ onLoginSuccess }) {
  const [mode, setMode] = useState(AUTH_MODES.PATIENT_LOGIN);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isSignUp = mode === AUTH_MODES.PATIENT_SIGNUP;
  const isDoctorLogin = mode === AUTH_MODES.DOCTOR_LOGIN;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignUp && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (isSignUp && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const res = await api.register({
          name: name.trim(),
          email: email.trim(),
          password,
        });

        if (!res?.token || res?.user?.role !== 'patient') {
          setError('Only patient accounts can be created through public registration.');
          return;
        }

        localStorage.setItem('sweety_token', res.token);
        onLoginSuccess(res.user);
        return;
      }

      const expectedRole = isDoctorLogin ? 'doctor' : 'patient';
      const res = await api.login({
        email: email.trim(),
        password,
        expectedRole,
      });

      const actualRole = res?.user?.role;
      if (expectedRole === 'doctor' && actualRole !== 'doctor') {
        setError('This account is not registered as a doctor.');
        return;
      }
      if (expectedRole === 'patient' && actualRole !== 'patient') {
        setError('This account is not registered as a patient.');
        return;
      }
      if (!res?.token) {
        setError('Authentication failed. No session token was issued.');
        return;
      }

      localStorage.setItem('sweety_token', res.token);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const heading = isSignUp
    ? 'Create Patient Account'
    : isDoctorLogin
    ? 'Doctor Portal Sign In'
    : 'Patient Sign In';

  const subtitle = isSignUp
    ? 'Start tracking your blood glucose daily'
    : isDoctorLogin
    ? 'Sign in with your doctor credentials to view approved patient reports'
    : 'Sign in to access your glucose readings & reports';

  const submitLabel = loading
    ? 'Please wait...'
    : isSignUp
    ? 'Create Patient Account'
    : isDoctorLogin
    ? 'Log In as Doctor'
    : 'Log In as Patient';

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-icon" style={{ margin: '0 auto' }} aria-hidden="true">
            {isDoctorLogin ? '🩺' : '🩸'}
          </div>
          <h1>{heading}</h1>
          <p>{subtitle}</p>
        </div>

        <div className="auth-tabs auth-tabs-three" role="tablist" aria-label="Authentication options">
          <button
            type="button"
            role="tab"
            aria-selected={mode === AUTH_MODES.PATIENT_LOGIN}
            className={`auth-tab-btn ${mode === AUTH_MODES.PATIENT_LOGIN ? 'active' : ''}`}
            onClick={() => switchMode(AUTH_MODES.PATIENT_LOGIN)}
            data-testid="tab-patient-login"
          >
            Patient Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === AUTH_MODES.DOCTOR_LOGIN}
            className={`auth-tab-btn ${mode === AUTH_MODES.DOCTOR_LOGIN ? 'active' : ''}`}
            onClick={() => switchMode(AUTH_MODES.DOCTOR_LOGIN)}
            data-testid="tab-doctor-login"
          >
            Doctor Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === AUTH_MODES.PATIENT_SIGNUP}
            className={`auth-tab-btn ${mode === AUTH_MODES.PATIENT_SIGNUP ? 'active' : ''}`}
            onClick={() => switchMode(AUTH_MODES.PATIENT_SIGNUP)}
            data-testid="tab-patient-signup"
          >
            Patient Sign Up
          </button>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert" data-testid="auth-error">
            <span aria-hidden="true">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {isSignUp && (
            <div className="form-group">
              <label className="form-label" htmlFor="register-name">
                Full Name
              </label>
              <input
                id="register-name"
                type="text"
                className="form-input"
                placeholder="e.g. Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder={isDoctorLogin ? 'doctor@sweety.app' : 'you@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={loading}
            data-testid="auth-submit-button"
            style={{ marginTop: '0.75rem' }}
          >
            {submitLabel}
          </button>

          <p className="form-help" style={{ textAlign: 'center', marginTop: '0.85rem' }}>
            {isSignUp
              ? 'Public registration creates patient accounts only. Doctor accounts are provisioned by an administrator.'
              : isDoctorLogin
              ? 'Doctor accounts are provisioned by an administrator.'
              : 'New to Sweety? Switch to Patient Sign Up to create an account.'}
          </p>
        </form>
      </div>
    </div>
  );
}
