const API_BASE = '/api';

function getAuthHeader() {
  const token = localStorage.getItem('sweety_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getTimezoneHeader() {
  return { 'x-timezone-offset': String(new Date().getTimezoneOffset()) };
}

async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...getTimezoneHeader(),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMsg = data?.error || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.field = data?.field;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/auth/me'),

  // Readings
  getReadings: (date) => request(date ? `/readings?date=${encodeURIComponent(date)}` : '/readings'),
  getPaginatedReadings: (page = 1, limit = 20) =>
    request(`/readings?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`),
  createReading: (reading) => request('/readings', { method: 'POST', body: JSON.stringify(reading) }),
  updateReading: (id, reading) => request(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(reading) }),
  deleteReading: (id) => request(`/readings/${id}`, { method: 'DELETE' }),

  // Reports
  getReports: (date) => request(date ? `/reports?date=${encodeURIComponent(date)}` : '/reports'),

  // Doctor Portal
  getDoctorPatients: () => request('/doctor/patients'),
  assignPatient: (email) =>
    request('/doctor/patients', { method: 'POST', body: JSON.stringify({ email }) }),
  unassignPatient: (patientId) =>
    request(`/doctor/patients/${patientId}`, { method: 'DELETE' }),
  getPatientReports: (patientId, date) =>
    request(
      `/doctor/patients/${patientId}/reports${date ? `?date=${encodeURIComponent(date)}` : ''}`
    ),

  // Patient Doctor-Access Consent
  getPatientDoctors: () => request('/patient/doctors'),
  respondToDoctorRequest: (assignmentId, action) =>
    request(`/patient/doctors/${assignmentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    }),
  revokeDoctorAccess: (assignmentId) =>
    request(`/patient/doctors/${assignmentId}`, { method: 'DELETE' }),
};
