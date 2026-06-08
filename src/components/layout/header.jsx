import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function Header() {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const goToConfig = () => {
    setOpen(false)
    navigate('/configuracion')
  }

  return (
    <header className="w-full bg-slate-900 border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Narbus</h1>

        <div className="flex items-center gap-6">
          {user?.id_rol === 1 && (
            <Link
              to="/usuarios"
              className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 hover:text-blue-300 font-semibold text-sm transition"
            >
              Gestión de Usuarios
            </Link>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
            >
              <span>{user?.nombre || 'Usuario'}</span>
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-slate-700 bg-slate-800 shadow-lg">
                <button
                  type="button"
                  onClick={goToConfig}
                  className="w-full px-4 py-3 text-left text-sm hover:bg-slate-700 transition"
                >
                  Configuración
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-4 py-3 text-left text-sm text-red-400 hover:bg-slate-700 transition"
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header