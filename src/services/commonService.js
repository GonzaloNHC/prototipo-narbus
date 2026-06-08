import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const getConductores = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/common/conductores`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching conductores:', error);
    throw error;
  }
};

export const getBuses = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/common/buses`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching buses:', error);
    throw error;
  }
};

export const getTrayectos = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/common/trayectos`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching trayectos:', error);
    throw error;
  }
};

export const getClasificaciones = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/common/clasificaciones`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching clasificaciones:', error);
    throw error;
  }
};
