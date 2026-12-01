import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthForm } from '../components/AuthForm.jsx';
import { api } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  api: {
    register: vi.fn(),
    login: vi.fn(),
  },
}));

describe('AuthForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders Patient Login, Doctor Login, and Patient Sign Up tabs without public Doctor Sign Up', () => {
    render(<AuthForm onLoginSuccess={vi.fn()} />);

    expect(screen.getByTestId('tab-patient-login')).toHaveTextContent('Patient Login');
    expect(screen.getByTestId('tab-doctor-login')).toHaveTextContent('Doctor Login');
    expect(screen.getByTestId('tab-patient-signup')).toHaveTextContent('Patient Sign Up');
    expect(screen.queryByTestId('register-role-select')).not.toBeInTheDocument();
  });

  it('allows a patient to log in through Patient Login', async () => {
    const onLoginSuccess = vi.fn();
    api.login.mockResolvedValue({
      token: 'patient-jwt',
      user: { id: 1, name: 'Alice Demo', email: 'patient@sweety.app', role: 'patient' },
    });

    render(<AuthForm onLoginSuccess={onLoginSuccess} />);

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

    expect(api.login).toHaveBeenCalledWith({
      email: 'patient@sweety.app',
      password: 'SweetyDemo123!',
      expectedRole: 'patient',
    });
    expect(localStorage.getItem('sweety_token')).toBe('patient-jwt');
    expect(onLoginSuccess).toHaveBeenCalledWith({
      id: 1,
      name: 'Alice Demo',
      email: 'patient@sweety.app',
      role: 'patient',
    });
  });

  it('allows a doctor to log in through Doctor Login', async () => {
    const onLoginSuccess = vi.fn();
    api.login.mockResolvedValue({
      token: 'doctor-jwt',
      user: { id: 2, name: 'Priya Nair', email: 'doctor@sweety.app', role: 'doctor' },
    });

    render(<AuthForm onLoginSuccess={onLoginSuccess} />);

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

    expect(api.login).toHaveBeenCalledWith({
      email: 'doctor@sweety.app',
      password: 'SweetyDoctor123!',
      expectedRole: 'doctor',
    });
    expect(localStorage.getItem('sweety_token')).toBe('doctor-jwt');
    expect(onLoginSuccess).toHaveBeenCalledWith({
      id: 2,
      name: 'Priya Nair',
      email: 'doctor@sweety.app',
      role: 'doctor',
    });
  });

  it('blocks a patient from logging in through Doctor Login without storing a token', async () => {
    const onLoginSuccess = vi.fn();
    api.login.mockResolvedValue({
      token: 'should-not-be-stored',
      user: { id: 1, name: 'Alice Demo', email: 'patient@sweety.app', role: 'patient' },
    });

    render(<AuthForm onLoginSuccess={onLoginSuccess} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('tab-doctor-login'));
    });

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

    expect(screen.getByTestId('auth-error')).toHaveTextContent(
      'This account is not registered as a doctor.'
    );
    expect(localStorage.getItem('sweety_token')).toBeNull();
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });

  it('blocks a doctor from logging in through Patient Login without storing a token', async () => {
    const onLoginSuccess = vi.fn();
    api.login.mockResolvedValue({
      token: 'should-not-be-stored',
      user: { id: 2, name: 'Priya Nair', email: 'doctor@sweety.app', role: 'doctor' },
    });

    render(<AuthForm onLoginSuccess={onLoginSuccess} />);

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

    expect(screen.getByTestId('auth-error')).toHaveTextContent(
      'This account is not registered as a patient.'
    );
    expect(localStorage.getItem('sweety_token')).toBeNull();
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });

  it('displays API error when invalid credentials are submitted', async () => {
    api.login.mockRejectedValue(new Error('Invalid email or password.'));

    render(<AuthForm onLoginSuccess={vi.fn()} />);

    await act(async () => {
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'jane@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'wrongpass' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('auth-submit-button'));
    });

    expect(screen.getByTestId('auth-error')).toHaveTextContent('Invalid email or password.');
    expect(localStorage.getItem('sweety_token')).toBeNull();
  });

  it('registers through Patient Sign Up as patient only', async () => {
    const onLoginSuccess = vi.fn();
    api.register.mockResolvedValue({
      token: 'jwt-token',
      user: { id: 1, name: 'Jane Doe', email: 'jane@example.com', role: 'patient' },
    });

    render(<AuthForm onLoginSuccess={onLoginSuccess} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('tab-patient-signup'));
    });

    expect(screen.getByText(/Public registration creates patient accounts only/i)).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('auth-submit-button'));
    });
    expect(screen.getByTestId('auth-error')).toHaveTextContent('Please enter your name.');

    await act(async () => {
      fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jane Doe' } });
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'jane@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret123' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('auth-submit-button'));
    });

    expect(api.register).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'secret123',
    });
    expect(localStorage.getItem('sweety_token')).toBe('jwt-token');
    expect(onLoginSuccess).toHaveBeenCalledWith({
      id: 1,
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'patient',
    });
  });
});
