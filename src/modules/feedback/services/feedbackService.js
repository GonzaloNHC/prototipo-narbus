import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

/**
 * Get all feedback dashboard data in a single request.
 */
export const getFeedbackDashboardFull = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/dashboard/full`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching full feedback dashboard data:', error);
    throw error;
  }
};

/**
 * Get statistical summary for feedback.
 */
export const getFeedbackStatsSummary = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/stats/summary`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching feedback stats summary:', error);
    throw error;
  }
};

/**
 * Get list of feedback with pagination and filters.
 */
export const getFeedbackList = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/list`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching feedback list:', error);
    throw error;
  }
};

/**
 * Get route analytics for feedback.
 */
export const getFeedbackAnalyticsRoutes = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/analytics/routes`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching feedback analytics routes:', error);
    throw error;
  }
};

/**
 * Get conductor analytics for feedback.
 */
export const getFeedbackAnalyticsConductores = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/analytics/conductores`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching feedback analytics conductores:', error);
    throw error;
  }
};
/**
 * Search for ticket data by ID.
 * @param {string} idPasaje - The ID of the ticket.
 */
export const searchTicket = async (idPasaje) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/search-ticket/${idPasaje}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error searching ticket:', error);
    throw error;
  }
};

/**
 * Guarda una nueva encuesta de satisfacción en la base de datos Neon.
 */
export const createEncuesta = async (encuestaData) => {
  try {
    const response = await axios.post(`${API_URL}/api/v1/feedback/encuestas`, encuestaData, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error creating encuesta:', error);
    throw error;
  }
};

/**
 * Obtiene el historial de encuestas con paginación.
 */
export const getEncuestasList = async (page = 1, limit = 50) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/encuestas/list`, {
      params: { page, limit },
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching encuestas list:', error);
    throw error;
  }
};

/**
 * Obtiene el detalle de una encuesta de satisfacción por su ID.
 */
export const getEncuestaById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/feedback/encuestas/${id}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching encuesta by id:', error);
    throw error;
  }
};

/**
 * Actualiza los datos de una encuesta de satisfacción por su ID (PUT).
 */
export const updateEncuesta = async (id, encuestaData) => {
  try {
    const response = await axios.put(`${API_URL}/api/v1/feedback/encuestas/${id}`, encuestaData, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error updating encuesta:', error);
    throw error;
  }
};

/**
 * Elimina permanentemente una encuesta de satisfacción por su ID (DELETE).
 */
export const deleteEncuesta = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/api/v1/feedback/encuestas/${id}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting encuesta:', error);
    throw error;
  }
};


