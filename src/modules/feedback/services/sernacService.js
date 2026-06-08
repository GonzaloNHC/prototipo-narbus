import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';

const getHeaders = (isMultipart = false) => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(isMultipart ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

/**
 * Upload a SERNAC PDF file for processing and extraction.
 * @param {File} file - The PDF file to upload.
 */
export const uploadSernacPdf = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await axios.post(`${API_URL}/api/v1/sernac/upload`, formData, {
      headers: getHeaders(true)
    });
    return response.data;
  } catch (error) {
    console.error('Error uploading SERNAC PDF:', error);
    throw error;
  }
};

/**
 * Get the list of processed SERNAC claims.
 * @param {Object} params - Pagination params (skip, limit).
 */
export const getSernacClaims = async (params = { skip: 0, limit: 100 }) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/sernac/`, {
      params,
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching SERNAC claims:', error);
    throw error;
  }
};

/**
 * Create a new SERNAC claim manually.
 * @param {Object} data - The claim data.
 */
export const createSernacClaim = async (data) => {
  try {
    const response = await axios.post(`${API_URL}/api/v1/sernac/`, data, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error creating manual SERNAC claim:', error);
    throw error;
  }
};

/**
 * Get a single SERNAC claim by ID.
 * @param {number} id - The ID of the claim.
 */
export const getSernacClaimById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/sernac/${id}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching SERNAC claim by ID:', error);
    throw error;
  }
};

/**
 * Update a SERNAC claim.
 * @param {number} id - The ID of the claim.
 * @param {Object} data - The data to update.
 */
export const updateSernacClaim = async (id, data) => {
  try {
    const response = await axios.patch(`${API_URL}/api/v1/sernac/${id}`, data, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error updating SERNAC claim:', error);
    throw error;
  }
};

/**
 * Delete a SERNAC claim.
 * @param {number} id - The ID of the claim.
 */
export const deleteSernacClaim = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/api/v1/sernac/${id}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting SERNAC claim:', error);
    throw error;
  }
};

/**
 * Upload an evidence file for a specific claim.
 * @param {number} reclamoId 
 * @param {File} file 
 */
export const uploadSernacEvidencia = async (reclamoId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  try {
    const response = await axios.post(`${API_URL}/api/v1/sernac/${reclamoId}/evidencias`, formData, {
      headers: getHeaders(true)
    });
    return response.data;
  } catch (error) {
    console.error('Error uploading evidence:', error);
    throw error;
  }
};

/**
 * Delete an evidence record.
 * @param {number} evidenciaId 
 */
export const deleteSernacEvidencia = async (evidenciaId) => {
  try {
    const response = await axios.delete(`${API_URL}/api/v1/sernac/evidencias/${evidenciaId}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting evidence:', error);
    throw error;
  }
};

/**
 * Upload an evidence file for the COMPANY RESPONSE (Resolución).
 * @param {number} reclamoId 
 * @param {File} file 
 */
export const uploadSernacRespuestaEvidencia = async (reclamoId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  try {
    const response = await axios.post(`${API_URL}/api/v1/sernac/${reclamoId}/respuesta-evidencias`, formData, {
      headers: getHeaders(true)
    });
    return response.data;
  } catch (error) {
    console.error('Error uploading response evidence:', error);
    throw error;
  }
};

/**
 * Delete a response evidence record.
 * @param {number} evidenciaId 
 */
export const deleteSernacRespuestaEvidencia = async (evidenciaId) => {
  try {
    const response = await axios.delete(`${API_URL}/api/v1/sernac/respuesta-evidencias/${evidenciaId}`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting response evidence:', error);
    throw error;
  }
};
