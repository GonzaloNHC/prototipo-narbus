import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const getEncomiendas = async (skip = 0, limit = 100) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/custodia/`, {
      params: { skip, limit },
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching encomiendas:', error);
    throw error;
  }
};

export const getEncomiendasByDate = async (fechaInicio, fechaFin = null) => {
  try {
    const params = { fecha_inicio: fechaInicio };
    if (fechaFin) params.fecha_fin = fechaFin;

    const response = await axios.get(`${API_URL}/api/v1/custodia/fecha`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching encomiendas by date:', error);
    throw error;
  }
};

export const getEncargos = async ({ skip = 0, limit = 100, search } = {}) => {
  try {
    const params = { skip, limit };
    if (search) params.search = search;

    const response = await axios.get(`${API_URL}/api/v1/custodia/encargos`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching encargos:', error);
    throw error;
  }
};

export const getEncargosByDate = async (fechaInicio, fechaFin = null) => {
  try {
    const params = { fecha_inicio: fechaInicio, limit: 5000 };
    if (fechaFin) params.fecha_fin = fechaFin;

    const response = await axios.get(`${API_URL}/api/v1/custodia/encargos/fecha`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching encargos by date:', error);
    throw error;
  }
};
