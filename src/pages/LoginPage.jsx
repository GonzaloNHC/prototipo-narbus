import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../components/auth/useAuth'
import bg from '../assets/Fondo-Bus.jpg'

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)

  // 🔥 NUEVO
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <div className="min-h-screen flex">

      <div className="w-full max-w-[480px] flex items-center justify-center px-12 bg-slate-950">

        <div className="w-full">

          <div className="bg-slate-900 rounded-2xl p-10 shadow-2xl flex flex-col">

            <div className="mb-10">
              <h1 className="text-4xl font-extrabold text-white">
                NarBus
              </h1>

              <p className="text-slate-400 mt-2 text-sm">
                Bienvenido al Portal de Gestión
              </p>
            </div>

            {/* FORM */}
            <form className="space-y-6" onSubmit={handleSubmit}>

              {/* EMAIL */}
              <div className="space-y-2">
                <label className="text-xs text-slate-400 uppercase">
                  Correo Electrónico
                </label>

                <div className="relative rounded-lg bg-slate-800 border border-slate-700">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    mail
                  </span>

                  <input
                    className="w-full bg-transparent py-4 pl-12 pr-4 text-white placeholder:text-slate-500 focus:outline-none"
                    placeholder="nombre@empresa.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-xs text-slate-400 uppercase">
                    Contraseña
                  </label>

                  <a className="text-xs text-blue-400 hover:text-blue-300">
                    ¿Olvidó?
                  </a>
                </div>

                <div className="relative rounded-lg bg-slate-800 border border-slate-700">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    lock
                  </span>

                  <input
                    className="w-full bg-transparent py-4 pl-12 pr-12 text-white placeholder:text-slate-500 focus:outline-none"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />

                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* ERROR */}
              {error && (
                <p className="text-red-400 text-sm">
                  {error}
                </p>
              )}

              {/* BOTÓN */}
              <button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-lg font-bold shadow-lg transition"
                type="submit"
              >
                Iniciar Sesión →
              </button>
            </form>

            {/* FOOT */}
            <p className="text-slate-400 text-sm mt-8">
              ¿No tiene cuenta?{' '}
              <span className="text-blue-400 hover:underline cursor-pointer">
                Contacte a su Administrador
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* LADO DERECHO (IMAGEN) */}
      <div
        className="hidden md:block flex-1"
        style={{
          backgroundImage: `url(${bg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      ></div>
    </div>
  )
}

export default LoginPage