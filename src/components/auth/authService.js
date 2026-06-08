const API_URL = import.meta.env.VITE_API_URL || ''

 
export function normalizeUser(user) {
  if (!user) return null
  
  // Mapeo de seguridad para roles numéricos heredados
  const roleMapping = {
    '1': 'Administrador',
    '2': 'Analista de Flota',
    '3': 'Servicio al Cliente',
    'Admin': 'Administrador'
  }

  // Extraer rol de forma ultra-robusta (string, número o incluso objeto)
  let rawRol = user.rol || user.id_rol || ''
  if (typeof rawRol === 'object' && rawRol !== null) {
    rawRol = rawRol.nombre || rawRol.id || ''
  }
  
  let rolString = String(rawRol).trim()
  
  // Traducir si es un ID numérico
  if (roleMapping[rolString]) {
    rolString = roleMapping[rolString]
  }
  
  return {
    ...user,
    id_usuario: user.id_usuario || user.id,
    rol: rolString,
    id_rol: rolString,
    activo: user.estado ?? user.activo ?? true,
  }
}

export async function loginRequest(correo, password) {
  const loginResponse = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      correo,
      password,
    }),
  })

  if (!loginResponse.ok) {
    let errorMessage = 'Credenciales incorrectas'
    try {
      const errorData = await loginResponse.json()
      errorMessage = errorData.detail || errorMessage
    } catch (e) {
      errorMessage = `Error del servidor (${loginResponse.status}). Verifique la URL de la API.`
    }
    throw new Error(errorMessage)
  }

  const loginData = await loginResponse.json()
  const token = loginData.access_token

  const usersResponse = await fetch(`${API_URL}/usuarios/`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (!usersResponse.ok) {
    throw new Error(`No se pudo obtener la lista de usuarios (Error ${usersResponse.status})`)
  }

  const users = await usersResponse.json()

  const currentUser = users.find(
    (user) => user.correo?.toLowerCase() === correo.toLowerCase()
  )

  if (!currentUser) {
    throw new Error('No se encontró el usuario logueado')
  }

  return {
    access_token: loginData.access_token,
    token_type: loginData.token_type,
    user: normalizeUser(currentUser),
  }
}

export function saveToken(token) {
  if (!token) {
    localStorage.removeItem('token')
    return
  }

  localStorage.setItem('token', token)
}

export function getToken() {
  return localStorage.getItem('token')
}

export function removeToken() {
  localStorage.removeItem('token')
}

export function saveUser(user) {
  if (!user) {
    localStorage.removeItem('user')
    return
  }

  localStorage.setItem('user', JSON.stringify(user))
}

export function getUser() {
  const user = localStorage.getItem('user')

  if (!user || user === 'undefined' || user === 'null') {
    return null
  }

  try {
    return JSON.parse(user)
  } catch (error) {
    console.error('Error al parsear user desde localStorage:', error)
    localStorage.removeItem('user')
    return null
  }
}

export function removeUser() {
  localStorage.removeItem('user')
}