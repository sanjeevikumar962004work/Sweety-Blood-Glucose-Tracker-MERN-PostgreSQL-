import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DoctorAccessPanel } from '../components/DoctorAccessPanel.jsx';

describe('DoctorAccessPanel Component', () => {
  it('renders nothing when there are no pending or approved doctors', () => {
    const { container } = render(
      <DoctorAccessPanel doctors={[]} onRespond={vi.fn()} onRevoke={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders pending requests and approved doctors with consent actions', () => {
    const onRespond = vi.fn();
    const onRevoke = vi.fn();
    const doctors = [
      {
        id: 10,
        doctor_name: 'Priya Nair',
        doctor_email: 'priya@sweety.app',
        status: 'pending',
      },
      {
        id: 11,
        doctor_name: 'Arun Mehta',
        doctor_email: 'arun@sweety.app',
        status: 'accepted',
      },
    ];

    render(
      <DoctorAccessPanel doctors={doctors} onRespond={onRespond} onRevoke={onRevoke} />
    );

    expect(screen.getByText(/Dr\. Priya Nair/i)).toBeInTheDocument();
    expect(screen.getByText(/Pending request/i)).toBeInTheDocument();
    expect(screen.getByText(/Dr\. Arun Mehta/i)).toBeInTheDocument();
    expect(screen.getByText(/Approved/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('approve-doctor-10'));
    expect(onRespond).toHaveBeenCalledWith(10, 'accept');

    fireEvent.click(screen.getByTestId('decline-doctor-10'));
    expect(onRespond).toHaveBeenCalledWith(10, 'decline');

    fireEvent.click(screen.getByTestId('revoke-doctor-11'));
    expect(onRevoke).toHaveBeenCalledWith(11);
  });
});
