import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const getPeajesStats = async (params) => {
    try {
        const response = await axios.get(`${API_URL}/api/v1/peajes/stats`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching peajes stats:', error);
        throw error;
    }
};

export const getPeajesEmpresas = async (params = {}) => {
    try {
        const response = await axios.get(`${API_URL}/api/v1/peajes/empresas`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching peajes empresas:', error);
        throw error;
    }
};

export const getPeajesRegistros = async (params) => {
    try {
        const response = await axios.get(`${API_URL}/api/v1/peajes/registros`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching peajes registros:', error);
        throw error;
    }
};

export const uploadTagPeajes = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);
        const token = localStorage.getItem('token');
        const response = await axios.post(`${API_URL}/api/v1/peajes/upload-tag`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error uploading tag file:', error);
        throw error;
    }
};
