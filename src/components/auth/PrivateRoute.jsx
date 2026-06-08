// src/components/auth/PrivateRoute.jsx

import { Navigate } from "react-router-dom"
import { useAuth } from "./useAuth"

function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <p>Cargando...</p>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default PrivateRoute