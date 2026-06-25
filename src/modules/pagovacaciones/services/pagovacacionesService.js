import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const getPagovacacionesHealth = async () => {
  const response = await axios.get(`${API_URL}/api/v1/pagovacaciones/health`, {
    headers: getHeaders()
  });
  return response.data;
};

export const getPagovacacionesTables = async () => {
  const response = await axios.get(`${API_URL}/api/v1/pagovacaciones/tables`, {
    headers: getHeaders()
  });
  return response.data;
};

export const getPagovacacionesColumns = async (tableName) => {
  const response = await axios.get(`${API_URL}/api/v1/pagovacaciones/tables/${tableName}/columns`, {
    headers: getHeaders()
  });
  return response.data;
};

export const getPagovacacionesRows = async (tableName, params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/pagovacaciones/tables/${tableName}/rows`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};

export const createVacationPayment = async (data) => {
  const response = await axios.post(`${API_URL}/api/v1/pagovacaciones/vacation-payments`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const updateVacationPayment = async (paymentId, data) => {
  const response = await axios.patch(`${API_URL}/api/v1/pagovacaciones/vacation-payments/${paymentId}`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const deleteVacationPayment = async (paymentId) => {
  const response = await axios.delete(`${API_URL}/api/v1/pagovacaciones/vacation-payments/${paymentId}`, {
    headers: getHeaders()
  });
  return response.data;
};

export const importEmployeesFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await axios.post(`${API_URL}/api/v1/pagovacaciones/employees/import`, formData, {
    headers: {
      ...getHeaders(),
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};
