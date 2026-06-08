import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000';

// Helper to serialize params for FastAPI (foo=1&foo=2 instead of foo[]=1&foo[]=2)
const paramsSerializer = (params) => {
  const searchParams = new URLSearchParams();
  for (const key in params) {
    const value = params[key];
    if (Array.isArray(value)) {
      value.forEach(v => searchParams.append(key, v));
    } else {
      searchParams.append(key, value);
    }
  }
  return searchParams.toString();
};

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

/**
 * Get the master list of journeys with pagination and filters.
 */
export const getViajes = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes:', error);
    throw error;
  }
};

/**
 * Get statistical summary (KPI cards).
 */
export const getViajesStatsSummary = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/stats/summary`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes stats summary:', error);
    throw error;
  }
};

/**
 * Get all dashboard data in a single request.
 */
export const getViajesDashboardFull = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/dashboard/full`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching full dashboard data:', error);
    throw error;
  }
};

/**
 * Get route performance analytics.
 */
export const getViajesAnalyticsRoutes = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/analytics/routes`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes analytics routes:', error);
    throw error;
  }
};

/**
 * Get sales distribution analytics.
 */
export const getViajesSalesDistribution = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/sales/distribution`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes sales distribution:', error);
    throw error;
  }
};
/**
 * Get classification performance analytics.
 */
export const getViajesAnalyticsClassifications = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/analytics/classifications`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes analytics classifications:', error);
    throw error;
  }
};

/**
 * Get dynamic catalogs for filters.
 */
export const getViajesDynamicCatalogs = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/catalogs/dynamic`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching dynamic catalogs:', error);
    throw error;
  }
};

/**
 * Get raw passenger tickets filtered with the dashboard filters.
 */
export const getPasajesContactos = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/pasajes/contactos`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching pasajes contactos:', error);
    throw error;
  }
};

export const getPasajesContactosCount = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/pasajes/contactos/count`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching pasajes count:', error);
    throw error;
  }
};

/**
 * Get daily performance analytics.
 */
export const getViajesDailyPerformance = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/analytics/daily`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching daily performance:', error);
    throw error;
  }
};

/**
 * Get low occupancy alerts.
 */
export const getViajesLowOccupancy = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/alerts/low-occupancy`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching low occupancy viajes:', error);
    throw error;
  }
};

/**
 * Get statistical summary for Especiales and En Blanco voyages.
 */
export const getViajesEspecialesBlancoStatsSummary = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/stats/especiales-blanco`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes especiales blanco stats summary:', error);
    throw error;
  }
};

/**
 * Get list of Especiales and En Blanco voyages.
 */
export const getViajesEspecialesBlanco = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/viajes/especiales-blanco`, {
      params,
      paramsSerializer,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching viajes especiales blanco:', error);
    throw error;
  }
};
