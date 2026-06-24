import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const getEmpresas = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/finanzas/empresas`, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getCaja = async (empresaId = null) => {
  try {
    const params = empresaId ? { empresa_id: empresaId } : {};
    const response = await axios.get(`${API_URL}/api/v1/finanzas/caja`, {
      headers: getHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getFondoRendir = async (empresaId = null) => {
  try {
    const params = empresaId ? { empresa_id: empresaId } : {};
    const response = await axios.get(`${API_URL}/api/v1/finanzas/fondo-rendir`, {
      headers: getHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBancos = async (empresaId = null) => {
  try {
    const params = empresaId ? { empresa_id: empresaId } : {};
    const response = await axios.get(`${API_URL}/api/v1/finanzas/bancos`, {
      headers: getHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getOtros = async (empresaId = null) => {
  try {
    const params = empresaId ? { empresa_id: empresaId } : {};
    const response = await axios.get(`${API_URL}/api/v1/finanzas/otros`, {
      headers: getHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getSibusGastosIngresos = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/finanzas/sibus-gastos-ingresos`, {
      headers: getHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const dispatchDefontanaWorkflow = async () => {
  try {
    const response = await axios.post(`${API_URL}/api/v1/workflows/dispatch`, { target: 'defontana' }, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getDefontanaWorkflowStatus = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/workflows/runs/latest`, {
      headers: getHeaders(),
      params: { target: 'defontana' }
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateOtros = async (otrosId, data) => {
  try {
    const response = await axios.patch(`${API_URL}/api/v1/finanzas/otros/${otrosId}`, data, {
      headers: getHeaders()
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getCajasRaw = async (fechaInicio, fechaFin) => {
  try {
    const response = await axios.get(`${API_URL}/api/v1/finanzas/cajas-raw`, {
      headers: getHeaders(),
      params: { fecha_inicio: fechaInicio, fecha_fin: fechaFin }
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};
