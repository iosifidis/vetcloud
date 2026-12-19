import api from './client';

/**
 * Auth API calls.
 * Centralized — used by AuthContext.
 */
export const authAPI = {
  login: (credentials) => api.post('/api/auth/login', credentials),
  register: (userData) => api.post('/api/auth/register', userData),
  refresh: () => api.post('/api/auth/refresh'),
  logout: () => api.post('/api/auth/logout'),
};

/**
 * Client (Pet Owner) API calls.
 */
export const clientsAPI = {
  list: () => api.get('/api/clients'),
  getById: (id) => api.get(`/api/clients/${id}`),
  search: (term) => api.get('/api/clients', { params: { search: term } }),
  create: (data) => api.post('/api/clients', data),
  update: (id, data) => api.put(`/api/clients/${id}`, data),
  delete: (id) => api.delete(`/api/clients/${id}`),
};

/**
 * Patient (Animal) API calls.
 */
export const patientsAPI = {
  listByOwner: (clientId) => api.get(`/api/patients/owner/${clientId}`),
  listAll: () => api.get('/api/patients'),
  getById: (id) => api.get(`/api/patients/${id}`),
  create: (clientId, data) => api.post(`/api/clients/${clientId}/patients`, data),
  update: (id, data) => api.put(`/api/patients/${id}`, data),
  delete: (id) => api.delete(`/api/patients/${id}`),
  transfer: (patientId, newOwnerId) => api.put(`/api/patients/${patientId}/owner/${newOwnerId}`),
  markDeceased: (id) => api.put(`/api/patients/${id}/status`, { isDeceased: true }),
};

/**
 * Appointment API calls.
 */
export const appointmentsAPI = {
  list: () => api.get('/api/appointments'),
  getById: (id) => api.get(`/api/appointments/${id}`),
  search: (term) => api.get('/api/appointments/search', { params: { q: term } }),
  getNext: () => api.get('/api/appointments/next'),
  create: (data) => api.post('/api/appointments', data),
  update: (id, data) => api.put(`/api/appointments/${id}`, data),
  delete: (id) => api.delete(`/api/appointments/${id}`),
};

/**
 * Medical Record API calls.
 */
export const medicalRecordsAPI = {
  getByAppointment: (appointmentId) => api.get(`/api/medical-records/appointment/${appointmentId}`),
  listByPatient: (patientId) => api.get(`/api/medical-records/patient/${patientId}`),
  listByClient: (clientId) => api.get(`/api/medical-records/client/${clientId}`),
  create: (data) => api.post('/api/medical-records', data),
  update: (id, data) => api.put(`/api/medical-records/${id}`, data),
};

/**
 * User API calls.
 */
export const usersAPI = {
  list: () => api.get('/api/users'),
  listVets: () => api.get('/api/users/vets'),
  getById: (id) => api.get(`/api/users/${id}`),
  create: (data) => api.post('/api/users', data),
  update: (id, data) => api.put(`/api/users/${id}`, data),
  deactivate: (id) => api.put(`/api/users/${id}`, { isActive: false }),
  activate: (id) => api.put(`/api/users/${id}`, { isActive: true }),
  changePassword: (data) => api.post('/api/users/me/password', data),
  delete: (id) => api.delete(`/api/users/${id}`),
};

/**
 * Dashboard API calls.
 */
export const dashboardAPI = {
  getStats: () => api.get('/api/dashboard/stats'),
};

/**
 * Patient Alerts API calls.
 */
export const alertsAPI = {
  listActive: () => api.get('/api/alerts/active'),
  listByPatient: (patientId) => api.get(`/api/patients/${patientId}/alerts`),
  create: (patientId, data) => api.post(`/api/patients/${patientId}/alerts`, data),
  update: (alertId, data) => api.put(`/api/patients/alerts/${alertId}`, data),
  delete: (alertId) => api.delete(`/api/patients/alerts/${alertId}`),
};

/**
 * Global Search & Resources API calls.
 */
export const searchAPI = {
  global: (q) => api.get('/api/search', { params: { q } }),
};

export const resourcesAPI = {
  list: () => api.get('/api/resources'),
};

/**
 * Vaccinations & Preventive Care API calls.
 */
export const vaccinationsAPI = {
  list: (params) => api.get('/api/vaccinations', { params }),
  listByPatient: (patientId) => api.get(`/api/vaccinations/patient/${patientId}`),
  create: (data) => api.post('/api/vaccinations', data),
  update: (id, data) => api.put(`/api/vaccinations/${id}`, data),
  delete: (id) => api.delete(`/api/vaccinations/${id}`),
  sendReminder: (id) => api.post(`/api/vaccinations/${id}/send-reminder`),
};

/**
 * Inventory & Medications API calls.
 */
export const inventoryAPI = {
  list: (params) => api.get('/api/inventory', { params }),
  create: (data) => api.post('/api/inventory', data),
  update: (id, data) => api.put(`/api/inventory/${id}`, data),
  remove: (id) => api.delete(`/api/inventory/${id}`),
  addMovement: (id, data) => api.post(`/api/inventory/${id}/movements`, data),
  listMovements: (id) => api.get(`/api/inventory/${id}/movements`),
};

/**
 * Billing, Receipts & myDATA Readiness API calls.
 */
export const billingAPI = {
  list: (params) => api.get('/api/invoices', { params }),
  get: (id) => api.get(`/api/invoices/${id}`),
  create: (data) => api.post('/api/invoices', data),
  addPayment: (id, data) => api.post(`/api/invoices/${id}/payments`, data),
  cancel: (id) => api.put(`/api/invoices/${id}/cancel`),
  markMyDataReady: (id) => api.put(`/api/invoices/${id}/mydata-ready`),
};

/**
 * SMTP Email Settings API calls (ADMIN).
 */
export const smtpAPI = {
  get: () => api.get('/api/settings/smtp'),
  update: (data) => api.put('/api/settings/smtp', data),
  sendTest: (to) => api.post('/api/settings/smtp/test', { to }),
};

/**
 * In-App & Web Push Notifications API calls.
 */
export const notificationsAPI = {
  list: () => api.get('/api/notifications'),
  markRead: (id) => api.put(`/api/notifications/${id}/read`),
  markAllRead: () => api.put('/api/notifications/read-all'),
  subscribePush: (data) => api.post('/api/notifications/push/subscribe', data),
  unsubscribePush: (endpoint) => api.delete('/api/notifications/push/unsubscribe', { data: { endpoint } }),
};

export const exportAPI = {
  downloadJson: () => api.get('/api/admin/export', { responseType: 'blob' }),
};
