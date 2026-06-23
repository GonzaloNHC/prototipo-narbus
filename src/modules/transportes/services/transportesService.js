import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

// ==========================================
//   DASHBOARD SERVICES
// ==========================================
export const getDashboardStats = async () => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/dashboard/stats`, {
    headers: getHeaders()
  });
  return response.data;
};

export const getDashboardRows = async (params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/dashboard/rows`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};

// ==========================================
//   VIAJES SERVICES
// ==========================================
export const getViajes = async (params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/viajes`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};

export const getViajeById = async (viajeId) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/viajes/${viajeId}`, {
    headers: getHeaders()
  });
  return response.data;
};

export const createViaje = async (data) => {
  const response = await axios.post(`${API_URL}/api/v1/transportes/viajes`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const updateViaje = async (viajeId, data) => {
  const response = await axios.put(`${API_URL}/api/v1/transportes/viajes/${viajeId}`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const deleteViaje = async (viajeId) => {
  const response = await axios.delete(`${API_URL}/api/v1/transportes/viajes/${viajeId}`, {
    headers: getHeaders()
  });
  return response.data;
};

// ==========================================
//   COTIZACIONES SERVICES
// ==========================================
export const getCotizaciones = async (params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/cotizaciones`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};

export const createCotizacion = async (data) => {
  const response = await axios.post(`${API_URL}/api/v1/transportes/cotizaciones`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const updateCotizacion = async (cotizacionId, data) => {
  const response = await axios.put(`${API_URL}/api/v1/transportes/cotizaciones/${cotizacionId}`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const deleteCotizacion = async (cotizacionId) => {
  const response = await axios.delete(`${API_URL}/api/v1/transportes/cotizaciones/${cotizacionId}`, {
    headers: getHeaders()
  });
  return response.data;
};

// ==========================================
//   INSTITUCIONES SERVICES
// ==========================================
export const getInstituciones = async (params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/instituciones`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};

export const createInstitucion = async (data) => {
  const response = await axios.post(`${API_URL}/api/v1/transportes/instituciones`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const updateInstitucion = async (instId, data) => {
  const response = await axios.put(`${API_URL}/api/v1/transportes/instituciones/${instId}`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const deleteInstitucion = async (instId) => {
  const response = await axios.delete(`${API_URL}/api/v1/transportes/instituciones/${instId}`, {
    headers: getHeaders()
  });
  return response.data;
};

// ==========================================
//   FACTURACION Y ABONOS
// ==========================================
export const getFacturacion = async (params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/facturacion`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};

export const getViajePagos = async (viajeId) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/viajes/${viajeId}/pagos`, {
    headers: getHeaders()
  });
  return response.data;
};

export const addViajePago = async (viajeId, data) => {
  const response = await axios.post(`${API_URL}/api/v1/transportes/viajes/${viajeId}/pagos`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const deletePago = async (pagoId) => {
  const response = await axios.delete(`${API_URL}/api/v1/transportes/pagos/${pagoId}`, {
    headers: getHeaders()
  });
  return response.data;
};

export const updateViajeFactura = async (viajeId, data) => {
  const response = await axios.put(`${API_URL}/api/v1/transportes/viajes/${viajeId}/factura`, data, {
    headers: getHeaders()
  });
  return response.data;
};

// ==========================================
//   REPORTES SERVICES
// ==========================================
export const getReporte = async (params = {}) => {
  const response = await axios.get(`${API_URL}/api/v1/transportes/reportes`, {
    headers: getHeaders(),
    params
  });
  return response.data;
};
