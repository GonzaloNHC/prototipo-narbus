import { useState } from 'react'
import { Check, LockKeyhole, Mail, Save, Shield, User, X } from 'lucide-react'
import { createUsuario, updateUsuario } from '../services/usuariosService'

const controlClass = 'w-full h-12 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] pl-11 pr-4 text-[13.5px] font-bold text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)]/70 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/10'

function Field({ icon, label, children }) {
    return (
        <label className="block">
            <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                {icon}
                {label}
            </span>
            {children}
        </label>
    )
}

function InputShell({ icon, children }) {
    return (
        <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]">
                {icon}
            </span>
            {children}
        </div>
    )
}

function UsuarioForm({ usuario, onClose, onSuccess }) {
    const [saving, setSaving] = useState(false)
    const [form, setForm] = useState({
        nombre: usuario?.nombre || '',
        correo: usuario?.correo || '',
        password: '',
        rol: usuario?.rol || usuario?.id_rol || 'Administrador',
        activo: usuario?.activo ?? true,
    })

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target

        setForm((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setSaving(true)

        try {
            if (usuario) {
                await updateUsuario(usuario.id_usuario, form)
            } else {
                await createUsuario(form)
            }

            onSuccess()
            onClose()
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-md flex justify-center items-center p-4">
            <div className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] shadow-[0_28px_80px_rgba(2,6,23,0.45)]">
                <div className="h-1.5 bg-[#2563eb]" />

                <div className="px-7 pt-6 pb-5 border-b border-[var(--border-color)]">
                    <div className="flex items-start justify-between gap-5">
                        <div className="flex items-start gap-4">
                            <div className="mt-0.5 hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-[#2563eb] sm:flex">
                                <User size={24} />
                            </div>
                            <div>
                                <p className="text-[11px] font-black uppercase tracking-wider text-[#2563eb]">
                                    {usuario ? 'Edición de acceso' : 'Alta de acceso'}
                                </p>
                                <h2 className="mt-1 text-[24px] font-black leading-tight text-[var(--text-primary)]">
                                    {usuario ? 'Editar usuario' : 'Nuevo usuario'}
                                </h2>
                                <p className="mt-1 text-[13px] font-semibold leading-5 text-[var(--text-secondary)]">
                                    Define los datos principales y el perfil operativo.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border-color)] text-[var(--text-secondary)] transition hover:border-red-200 hover:bg-red-50 hover:text-red-500 dark:hover:border-red-900/60 dark:hover:bg-red-950/30"
                            title="Cerrar"
                        >
                            <X size={18} className="mx-auto" />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="px-7 py-6 space-y-4">
                    <Field icon={<User size={14} />} label="Nombre">
                        <InputShell icon={<User size={17} />}>
                            <input
                                name="nombre"
                                placeholder="Nombre completo"
                                value={form.nombre}
                                onChange={handleChange}
                                className={controlClass}
                                required
                            />
                        </InputShell>
                    </Field>

                    <Field icon={<Mail size={14} />} label="Correo">
                        <InputShell icon={<Mail size={17} />}>
                            <input
                                type="email"
                                name="correo"
                                placeholder="correo@empresa.cl"
                                value={form.correo}
                                onChange={handleChange}
                                className={controlClass}
                                required
                            />
                        </InputShell>
                    </Field>

                    <Field icon={<Shield size={14} />} label="Rol">
                        <InputShell icon={<Shield size={17} />}>
                            <select
                                name="rol"
                                value={form.rol}
                                onChange={handleChange}
                                className={`${controlClass} appearance-auto pr-10`}
                            >
                                <option value="Administrador">Administrador</option>
                                <option value="Analista de Flota">Analista de Flota</option>
                                <option value="Servicio al Cliente">Servicio al Cliente</option>
                            </select>
                        </InputShell>
                    </Field>

                    <Field icon={<LockKeyhole size={14} />} label={usuario ? 'Nueva contraseña' : 'Contraseña'}>
                        <InputShell icon={<LockKeyhole size={17} />}>
                            <input
                                type="password"
                                name="password"
                                placeholder={usuario ? 'Dejar vacío para conservar' : 'Crear contraseña'}
                                value={form.password}
                                onChange={handleChange}
                                className={controlClass}
                                required={!usuario}
                            />
                        </InputShell>
                    </Field>

                    {!usuario && (
                        <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3.5 transition hover:border-emerald-400/60">
                            <span className="flex items-center gap-3">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
                                    <Check size={17} />
                                </span>
                                <span>
                                    <span className="block text-[13.5px] font-black text-[var(--text-primary)]">Crear como activo</span>
                                    <span className="block text-[12px] font-semibold text-[var(--text-secondary)]">El acceso queda habilitado inmediatamente.</span>
                                </span>
                            </span>
                            <input
                                type="checkbox"
                                name="activo"
                                checked={form.activo}
                                onChange={handleChange}
                                className="peer sr-only"
                            />
                            <span className={`relative h-7 w-12 rounded-full transition ${form.activo ? 'bg-emerald-500' : 'bg-[var(--bg-secondary)]'}`}>
                                <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition ${form.activo ? 'translate-x-5' : ''}`} />
                            </span>
                        </label>
                    )}

                    <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-11 rounded-xl px-5 text-[13.5px] font-black text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)] sm:min-w-[112px]"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-5 text-[13.5px] font-black text-white shadow-lg shadow-blue-600/20 transition hover:bg-[#1d4ed8] active:scale-[0.98] disabled:opacity-70 sm:min-w-[132px]"
                        >
                            <Save size={17} />
                            {saving ? 'Guardando' : 'Guardar'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default UsuarioForm
