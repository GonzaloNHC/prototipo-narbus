import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const getBanos = async (skip = 0, limit = 100) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/banos/`, {
      params: { skip, limit },
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching banos:', error);
    throw error;
  }
};

export const getBanosByDate = async (fechaInicio, fechaFin = null) => {
  try {
    const params = { fecha_inicio: fechaInicio };
    if (fechaFin) params.fecha_fin = fechaFin;
    
    const response = await axios.get(`${API_URL}/api/v1/banos/fecha`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching banos by date:', error);
    throw error;
  }
};
