import { Navigate } from 'react-router-dom'
import { useAuth } from '../components/auth/useAuth'

function PrivateRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, loading, user } = useAuth()

  if (loading) {
    return <p>Cargando...</p>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles.length > 0) {
    const rawUserRol = user?.rol || user?.id_rol || '';
    const userRolNormalized = String(rawUserRol).trim().toLowerCase();
    const isAllowed = allowedRoles.some(r => String(r).trim().toLowerCase() === userRolNormalized);

    if (!isAllowed) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return children
}

export default PrivateRoute