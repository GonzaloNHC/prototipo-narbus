import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : 'http://localhost:8000'

const getHeaders = () => {
  const token = localStorage.getItem('token')
  return {
    accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export const getTallerDashboard = async ({
  fechaInicio,
  fechaFin,
  nBus,
  clasificacion,
  ciudad,
  proveedor,
  tipoBus,
  sinMantencion = false,
  limit = 120,
} = {}) => {
  const params = { limit }

  if (fechaInicio) params.fecha_inicio = fechaInicio
  if (fechaFin) params.fecha_fin = fechaFin
  if (nBus) params.n_bus = nBus
  if (clasificacion) params.clasificacion = clasificacion
  if (ciudad) params.ciudad = ciudad
  if (proveedor) params.proveedor = proveedor
  if (tipoBus) params.tipo_bus = tipoBus
  if (sinMantencion) params.sin_mantencion = true

  const response = await axios.get(`${API_URL}/api/v1/taller/dashboard`, {
    params,
    headers: getHeaders(),
  })

  return response.data
}

export const uploadTallerExcel = async (file) => {
  const formData = new FormData()
  formData.append('file', file)

  const token = localStorage.getItem('token')
  const response = await axios.post(`${API_URL}/api/v1/taller/excel/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  return response.data
}

export const getTallerComparativaFlota = async ({ year, dia, clasificacion } = {}) => {
  const params = {}
  if (year !== undefined && year !== null) params.year = year
  if (dia !== undefined && dia !== null) params.dia = dia
  if (clasificacion) params.clasificacion = clasificacion

  const response = await axios.get(`${API_URL}/api/v1/taller/comparativa-flota`, {
    params,
    headers: getHeaders(),
  })
  return response.data
}

