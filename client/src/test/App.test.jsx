import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.jsx';
import { api } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  api: {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
    getReadings: vi.fn(),
    getPaginatedReadings: vi.fn(),
    getReports: vi.fn(),
    getPatientDoctors: vi.fn(),
    getDoctorPatients: vi.fn(),
    getPatientReports: vi.fn(),
  },
}));

describe('App Role-Based Navigation, Refresh Persistence & Logout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();

    api.getReadings.mockResolvedValue({ readings: [], count: 0 });
    api.getPaginatedReadings.mockResolvedValue({
      readings: [],
      count: 0,
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
    api.getReports.mockResolvedValue({
      selectedDate: '2026-12-01',
      daily: { count: 0, highest: null, lowest: null, average: null, dateRange: '1 Dec 2026', readings: [] },
      monthToDate: { count: 0, highest: null, lowest: null, average: null, dateRange: '1 Dec 2026' },
      monthly: { count: 0, highest: null, lowest: null, average: null, dateRange: '1 Nov – 30 Nov 2026' },
      monthlySeries: [],
    });
    api.getPatientDoctors.mockResolvedValue({ doctors: [] });
    api.getDoctorPatients.mockResolvedValue({ patients: [] });
  });

  it('navigates to Patient Dashboard after Patient Login and supports logout', async () => {
    api.login.mockResolvedValue({
      token: 'patient-jwt',
      user: { id: 1, name: 'Alice Demo', email: 'patient@sweety.app', role: 'patient' },
    });

    render(<App />);

    await act(async () => {
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'patient@sweety.app' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'SweetyDemo123!' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('auth-submit-button'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('record-reading-btn')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('doctor-dashboard')).not.toBeInTheDocument();

    // Logout returns to AuthForm and clears token
    await act(async () => {
      fireEvent.click(screen.getByTestId('logout-button'));
    });

    expect(localStorage.getItem('sweety_token')).toBeNull();
    expect(screen.getByTestId('tab-patient-login')).toBeInTheDocument();
  });

  it('navigates to Doctor Dashboard after Doctor Login and supports logout', async () => {
    api.login.mockResolvedValue({
      token: 'doctor-jwt',
      user: { id: 2, name: 'Priya Nair', email: 'doctor@sweety.app', role: 'doctor' },
    });

    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('tab-doctor-login'));
    });

    await act(async () => {
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'doctor@sweety.app' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'SweetyDoctor123!' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('auth-submit-button'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('doctor-dashboard')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('record-reading-btn')).not.toBeInTheDocument();

    // Logout returns to AuthForm and clears token
    await act(async () => {
      fireEvent.click(screen.getByTestId('logout-button'));
    });

    expect(localStorage.getItem('sweety_token')).toBeNull();
    expect(screen.getByTestId('tab-doctor-login')).toBeInTheDocument();
  });

  it('preserves Patient Dashboard across page refresh using stored token', async () => {
    localStorage.setItem('sweety_token', 'stored-patient-jwt');
    api.me.mockResolvedValue({
      user: { id: 1, name: 'Alice Demo', email: 'patient@sweety.app', role: 'patient' },
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('record-reading-btn')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('doctor-dashboard')).not.toBeInTheDocument();
  });

  it('preserves Doctor Dashboard across page refresh using stored token', async () => {
    localStorage.setItem('sweety_token', 'stored-doctor-jwt');
    api.me.mockResolvedValue({
      user: { id: 2, name: 'Priya Nair', email: 'doctor@sweety.app', role: 'doctor' },
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('doctor-dashboard')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('record-reading-btn')).not.toBeInTheDocument();
  });
});
