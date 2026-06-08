import axios from 'axios'; // Axios imported for API calls

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const getGeneralReport = async (startDate, endDate, limit = null, skip = 0) => {
  try {
    const params = { skip };
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    if (limit) params.limit = limit;
    const response = await axios.get(`${API_URL}/api/v1/petroleo/general`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching general report:', error);
    throw error;
  }
};


export const getBusReport = async (nBus, startDate, endDate) => {
  try {
    const cleanBus = nBus.toString().trim();
    const params = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    const response = await axios.get(`${API_URL}/api/v1/petroleo/bus/${cleanBus}`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      console.warn(`No se encontraron datos para el bus ${nBus} en el rango especificado (Status 404)`);
      return null;
    }
    console.error(`Error fetching bus report for ${nBus}:`, error);
    throw error;
  }
};

export const getReportByClasificacion = async (clasificacion, startDate = null, endDate = null) => {
  try {
    const params = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    const response = await axios.get(`${API_URL}/api/v1/petroleo/clasificacion/${clasificacion}`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching report by classification ${clasificacion}:`, error);
    throw error;
  }
};

// Note: getRutas was removed from backend. We can extract routes from general report if needed.

// Note: Versus and Weekly comparison were removed from backend.

export const getScaniaReport = async (vehiculo = null, startDate = null, endDate = null) => {
  try {
    const params = new URLSearchParams();
    if (vehiculo) params.append('vehiculo', vehiculo);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await axios.get(`${API_URL}/api/v1/petroleo/scania${queryString}`, { headers: getHeaders() });
    return response.data;
  } catch (error) {
    console.error('Error fetching Scania report:', error);
    return null;
  }
};
