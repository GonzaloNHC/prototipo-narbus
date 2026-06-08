import React, { useState } from 'react'
import { useAuth } from '../../../components/auth/useAuth'
import { getToken } from '../../../components/auth/authService'
import { UserCog } from 'lucide-react'
import PageTitle from '../../../components/ui/PageTitle'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// ─── Pill de estado ──────────────────────────────────────────────────────────
function StatusPill({ type, message }) {
    if (!message) return null
    const styles = {
        success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
        error: 'bg-red-500/10 border-red-500/30 text-red-400',
        loading: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    }
    const icons = { success: 'check_circle', error: 'error', loading: 'hourglass_top' }
    return (
        <div className={`flex items-center gap-2 border rounded-xl px-4 py-3 text-[13px] font-medium ${styles[type]}`}>
            <span className={`material-symbols-outlined text-[18px] ${type === 'loading' ? 'animate-spin' : ''}`}>
                {icons[type]}
            </span>
            {message}
        </div>
    )
}

// ─── Componente principal ─────────────────────────────────────────────────────
function PerfilPage() {
    const { user } = useAuth()

    // ── Estado Información Personal ──
    const [nombre, setNombre] = useState(user?.nombre || '')
    const [email, setEmail] = useState(user?.correo || '')
    const [rol, setRol] = useState(user?.id_rol ?? null)
    const [perfilStatus, setPerfilStatus] = useState({ type: null, message: '' })
    const [savingPerfil, setSavingPerfil] = useState(false)

    // ── Estado Contraseña ──
    const [passActual, setPassActual] = useState('')
    const [passNueva, setPassNueva] = useState('')
    const [passConfirm, setPassConfirm] = useState('')
    const [passStatus, setPassStatus] = useState({ type: null, message: '' })
    const [savingPass, setSavingPass] = useState(false)

    const isAdmin = (user?.rol || user?.id_rol) === 'Administrador'
    const isAtencionCliente = (user?.rol || user?.id_rol) === 'Servicio al Cliente'
    const isManejoCombustible = (user?.rol || user?.id_rol) === 'Analista de Flota'
    const rolNombre = user?.rol || user?.id_rol || 'Usuario'
    const rolColor = isAdmin
        ? 'bg-[#f8fbff] border-[#e5f0ff] text-[#0066cc]'
        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
    const rolIcon = isAdmin ? 'verified_user' : 'badge'

    // ── Guardar datos personales (PUT) ──
    const handleGuardarPerfil = async () => {
        if (!nombre.trim() || !email.trim()) {
            setPerfilStatus({ type: 'error', message: 'El nombre y el correo son obligatorios.' })
            return
        }
        setSavingPerfil(true)
        setPerfilStatus({ type: 'loading', message: 'Guardando cambios...' })
        try {
            const token = getToken()
            const body = { nombre, email }
            if (isAdmin) body.rol = rol
            const res = await fetch(`${API_URL}/usuarios/${user.id_usuario}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(body),
            })
            if (!res.ok) {
                const err = await res.json().catch(() => ({}))
                throw new Error(err.detail || `Error ${res.status}`)
            }
            setPerfilStatus({ type: 'success', message: 'Datos actualizados correctamente.' })
        } catch (e) {
            setPerfilStatus({ type: 'error', message: e.message || 'No se pudieron guardar los cambios.' })
        } finally {
            setSavingPerfil(false)
        }
    }

    // ── Cambiar contraseña: verifica con login → PUT ──
    const handleCambiarPassword = async () => {
        setPassStatus({ type: null, message: '' })

        if (!passActual) {
            setPassStatus({ type: 'error', message: 'Ingresa tu contraseña actual.' })
            return
        }
        if (passNueva.length < 12) {
            setPassStatus({ type: 'error', message: 'La nueva contraseña debe tener al menos 12 caracteres.' })
            return
        }
        if (passNueva !== passConfirm) {
            setPassStatus({ type: 'error', message: 'La nueva contraseña y su confirmación no coinciden.' })
            return
        }
        if (!/[A-Z]/.test(passNueva) || !/[0-9]/.test(passNueva) || !/[^a-zA-Z0-9]/.test(passNueva)) {
            setPassStatus({ type: 'error', message: 'La contraseña debe tener al menos una mayúscula, un número y un carácter especial.' })
            return
        }

        setSavingPass(true)
        setPassStatus({ type: 'loading', message: 'Verificando contraseña actual...' })

        try {
            // 1️⃣ Verificar contraseña actual haciendo login
            const loginRes = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ correo: user.correo, password: passActual }),
            })
            if (!loginRes.ok) {
                setPassStatus({ type: 'error', message: 'La contraseña actual es incorrecta.' })
                setSavingPass(false)
                return
            }

            // 2️⃣ Obtener token fresco del login
            const loginData = await loginRes.json()
            const token = loginData.access_token || getToken()

            setPassStatus({ type: 'loading', message: 'Actualizando contraseña...' })

            // 3️⃣ PUT con nueva contraseña
            const putRes = await fetch(`${API_URL}/usuarios/${user.id_usuario}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ password: passNueva }),
            })
            if (!putRes.ok) {
                const err = await putRes.json().catch(() => ({}))
                throw new Error(err.detail || `Error ${putRes.status}`)
            }

            setPassStatus({ type: 'success', message: 'Contraseña actualizada correctamente.' })
            setPassActual('')
            setPassNueva('')
            setPassConfirm('')
        } catch (e) {
            setPassStatus({ type: 'error', message: e.message || 'No se pudo actualizar la contraseña.' })
        } finally {
            setSavingPass(false)
        }
    }

    return (
        <div className="max-w-[1100px] mx-auto pb-10">

            {/* Header */}
            <div className="mb-10 transition-colors duration-300">
                <PageTitle icon={UserCog} title="Gestión de Perfiles" subtitle="Administra la identidad digital y configuraciones de seguridad de tu cuenta corporativa ReclamoPro." color="#3b82f6" />
            </div>

            {/* Contenido centrado */}
            <div className="flex justify-center">
                <div className="w-full max-w-3xl space-y-8">

                    {/* ── Información Personal ─────────────────────────────── */}
                    <div className="bg-[var(--card-bg)] rounded-[24px] p-8 shadow-sm border border-[var(--border-color)] transition-colors duration-300">
                        <div className="flex items-center gap-3 mb-6">
                            <span className="material-symbols-outlined text-[#0066cc] text-[24px]">assignment_ind</span>
                            <h2 className="text-[20px] font-bold text-[var(--text-primary)]">Información Personal</h2>
                        </div>

                        <div className="grid grid-cols-2 gap-6 mb-6">
                            <div>
                                <label className="block text-[11px] font-bold text-[var(--text-secondary)] tracking-wider mb-2 uppercase">
                                    Nombre Completo
                                </label>
                                <input
                                    type="text"
                                    value={nombre}
                                    onChange={(e) => setNombre(e.target.value)}
                                    className="w-full bg-[var(--bg-secondary)] border border-transparent focus:bg-[var(--bg-primary)] focus:border-[#0066cc] outline-none rounded-xl px-4 py-3 text-[var(--text-primary)] text-[15px] transition"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-[var(--text-secondary)] tracking-wider mb-2 uppercase">
                                    Correo Electrónico
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-[var(--bg-secondary)] border border-transparent focus:bg-[var(--bg-primary)] focus:border-[#0066cc] outline-none rounded-xl px-4 py-3 text-[var(--text-primary)] text-[15px] transition"
                                />
                            </div>
                        </div>

                        <div className="mb-6">
                            <label className="block text-[11px] font-bold text-[var(--text-secondary)] tracking-wider mb-2 uppercase">
                                Rol del Sistema
                            </label>
                            {isAdmin ? (
                                // Admin: selector editable
                                <div className="relative">
                                    <span className={`material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] pointer-events-none text-[#0066cc]`}>{rolIcon}</span>
                                    <select
                                        value={rol}
                                        onChange={(e) => setRol(e.target.value)}
                                        className={`w-full ${rolColor} border font-medium text-[15px] rounded-xl pl-10 pr-10 py-3 outline-none focus:ring-2 focus:ring-[#0066cc] cursor-pointer appearance-none transition`}
                                    >
                                        <option value="Administrador">Administrador</option>
                                        <option value="Analista de Flota">Analista de Flota</option>
                                        <option value="Servicio al Cliente">Servicio al Cliente</option>
                                    </select>
                                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-[18px] pointer-events-none text-[#0066cc]">expand_more</span>
                                </div>
                            ) : (
                                // Trabajador: solo lectura con candado
                                <div className={`flex items-center gap-3 border rounded-xl px-4 py-3 ${rolColor} dark:bg-[var(--bg-secondary)] dark:border-[var(--border-color)] dark:text-[var(--text-primary)]`}>
                                    <span className="material-symbols-outlined text-[20px]">{rolIcon}</span>
                                    <span className="text-[15px] font-medium">{rolNombre}</span>
                                    <span className="ml-auto text-[12px] font-bold opacity-50">{rolNombre.toUpperCase()}</span>
                                    <span className="material-symbols-outlined text-[16px] opacity-40">lock</span>
                                </div>
                            )}
                        </div>

                        {perfilStatus.message && (
                            <div className="mb-6">
                                <StatusPill type={perfilStatus.type} message={perfilStatus.message} />
                            </div>
                        )}

                        <div className="flex justify-end">
                            <button
                                onClick={handleGuardarPerfil}
                                disabled={savingPerfil}
                                className="bg-[#0066cc] hover:bg-[#0052a3] disabled:opacity-60 text-white font-semibold text-[15px] px-8 py-3 rounded-xl transition shadow-sm flex items-center gap-2"
                            >
                                {savingPerfil && (
                                    <span className="material-symbols-outlined text-[18px] animate-spin">hourglass_top</span>
                                )}
                                Guardar Cambios
                            </button>
                        </div>
                    </div>

                    {/* ── Seguridad ─────────────────────────────────────────── */}
                    <div className="bg-[var(--card-bg)] rounded-[24px] p-8 shadow-sm border border-[var(--border-color)] transition-colors duration-300">
                        <div className="flex items-center gap-3 mb-6">
                            <span className="material-symbols-outlined text-amber-600 text-[24px]">lock</span>
                            <h2 className="text-[20px] font-bold text-[var(--text-primary)]">Seguridad</h2>
                        </div>

                        <div className="grid grid-cols-1 gap-6 mb-6">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 tracking-wider mb-2 uppercase">
                                    Contraseña Actual
                                </label>
                                <input
                                    type="password"
                                    value={passActual}
                                    onChange={(e) => setPassActual(e.target.value)}
                                    placeholder="Ingresa tu contraseña actual"
                                    className="w-full bg-slate-50 border border-transparent focus:bg-white focus:border-[#0066cc] outline-none rounded-xl px-4 py-3 text-slate-700 text-[15px] tracking-widest transition"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 tracking-wider mb-2 uppercase">
                                        Nueva Contraseña
                                    </label>
                                    <input
                                        type="password"
                                        value={passNueva}
                                        onChange={(e) => setPassNueva(e.target.value)}
                                        placeholder="Mín. 12 caracteres"
                                        className="w-full bg-slate-50 border border-transparent focus:bg-white focus:border-[#0066cc] outline-none rounded-xl px-4 py-3 text-slate-700 text-[15px] transition"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 tracking-wider mb-2 uppercase">
                                        Confirmar Contraseña
                                    </label>
                                    <input
                                        type="password"
                                        value={passConfirm}
                                        onChange={(e) => setPassConfirm(e.target.value)}
                                        placeholder="Repite la nueva contraseña"
                                        className="w-full bg-slate-50 border border-transparent focus:bg-white focus:border-[#0066cc] outline-none rounded-xl px-4 py-3 text-slate-700 text-[15px] transition"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-amber-500/10 rounded-xl p-4 flex items-start gap-3 mb-6 border border-amber-500/20">
                            <span className="material-symbols-outlined text-amber-600 mt-0.5 text-[20px]">info</span>
                            <p className="text-[13px] text-amber-600 leading-snug">
                                Se verificará tu contraseña actual antes de aplicar el cambio. La nueva contraseña debe tener al menos
                                <strong> 12 caracteres</strong>, una <strong>mayúscula</strong>, un <strong>número</strong> y un <strong>carácter especial</strong>.
                            </p>
                        </div>

                        {passStatus.message && (
                            <div className="mb-6">
                                <StatusPill type={passStatus.type} message={passStatus.message} />
                            </div>
                        )}

                        <div className="flex justify-end">
                            <button
                                onClick={handleCambiarPassword}
                                disabled={savingPass}
                                className="text-[#0066cc] hover:bg-[#0066cc]/10 disabled:opacity-60 border border-[#0066cc]/30 font-semibold text-[15px] px-8 py-3 rounded-xl transition flex items-center gap-2"
                            >
                                {savingPass && (
                                    <span className="material-symbols-outlined text-[18px] animate-spin">hourglass_top</span>
                                )}
                                Actualizar Contraseña
                            </button>
                        </div>
                    </div>

                </div>
            </div>

            <div className="mt-12 text-center text-[12px] text-slate-400">
                © 2024 ReclamoPro • v1.0.2
            </div>
        </div>
    )
}

export default PerfilPage
