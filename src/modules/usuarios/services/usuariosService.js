import { normalizeUser } from '../../../components/auth/authService'
 
const API_URL = import.meta.env.VITE_API_URL || ''


function getAuthHeaders() {
    const token = localStorage.getItem('token')

    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    }
}

export async function getUsuarios() {
    const res = await fetch(`${API_URL}/usuarios/`, {
        headers: getAuthHeaders(),
    })

    if (!res.ok) throw new Error('Error al obtener usuarios')

    const data = await res.json()
    return (data || []).map(normalizeUser)
}

export async function createUsuario(data) {
    const roleMapping = {
        'Administrador': '1',
        'Analista de Flota': '2',
        'Servicio al Cliente': '3',
        'Conductor': '4'
    };

    const res = await fetch(`${API_URL}/usuarios/`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
            nombre: data.nombre,
            correo: data.correo,
            password: data.password,
            rol: roleMapping[data.rol] || data.rol,
            edad: data.edad || null
        }),
    })

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Error al crear usuario');
    }

    return res.json()
}

export async function updateUsuario(id, data) {
    const roleMapping = {
        'Administrador': '1',
        'Analista de Flota': '2',
        'Servicio al Cliente': '3',
        'Conductor': '4'
    };

    const updateData = {
        nombre: data.nombre,
        correo: data.correo,
        rol: roleMapping[data.rol] || data.rol,
        edad: data.edad
    };

    // Solo enviar el password si se proporcionó uno nuevo
    if (data.password && data.password.trim() !== '') {
        updateData.password = data.password;
    }

    const res = await fetch(`${API_URL}/usuarios/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updateData),
    })

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Error al actualizar usuario');
    }

    return res.json()
}

export async function deleteUsuario(id) {
    const res = await fetch(`${API_URL}/usuarios/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
    })

    if (!res.ok) throw new Error('Error al eliminar usuario')
}