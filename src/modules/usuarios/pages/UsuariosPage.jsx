import { useEffect, useMemo, useState } from 'react'
import { Activity, RefreshCw, Search, ShieldCheck, UserCheck, UserPlus, Users, UserX } from 'lucide-react'
import { getUsuarios, deleteUsuario } from '../services/usuariosService'
import { useAuth } from '../../../components/auth/useAuth'
import UsuariosTable from '../components/UsuariosTable'
import UsuarioForm from '../components/UsuarioForm'
import PageTitle from '../../../components/ui/PageTitle'

const ConfirmModal = ({ show, onConfirm, onCancel, title, message, confirmText, isWarning }) => {
    if (!show) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-[var(--card-bg)] w-full max-w-[420px] rounded-2xl p-7 shadow-2xl border border-[var(--border-color)]">
                <div className={`flex items-center justify-center w-14 h-14 rounded-2xl mb-5 mx-auto border ${isWarning ? 'bg-red-50/80 text-red-500 border-red-100 dark:bg-red-950/30 dark:border-red-900/60' : 'bg-emerald-50/80 text-emerald-500 border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900/60'}`}>
                    {isWarning ? <UserX size={28} /> : <UserCheck size={28} />}
                </div>
                <h3 className="text-[20px] font-bold text-center text-[var(--text-primary)] mb-2">{title}</h3>
                <p className="text-[14px] leading-6 text-center text-[var(--text-secondary)] mb-7">{message}</p>
                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-1 px-4 py-3 rounded-xl font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={`flex-1 px-4 py-3 rounded-xl font-bold text-white shadow-lg transition-all active:scale-95 ${isWarning ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20' : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20'}`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    )
}

function UsuariosPage() {
    const { user } = useAuth()
    const [usuarios, setUsuarios] = useState([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [usuarioEdit, setUsuarioEdit] = useState(null)
    const [confirmDelete, setConfirmDelete] = useState({ show: false, userId: null, userName: '', isActive: false })
    const [statusFilter, setStatusFilter] = useState('active')
    const [searchTerm, setSearchTerm] = useState('')

    const cargarUsuarios = async () => {
        try {
            setLoading(true)
            const data = await getUsuarios()
            setUsuarios(Array.isArray(data) ? data : [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        cargarUsuarios()
    }, [])

    const handleToggleStatus = (usuario) => {
        setConfirmDelete({
            show: true,
            userId: usuario.id_usuario,
            userName: usuario.nombre,
            isActive: usuario.activo,
        })
    }

    const confirmAction = async () => {
        if (!confirmDelete.userId) return

        await deleteUsuario(confirmDelete.userId)
        setConfirmDelete({ show: false, userId: null, userName: '', isActive: false })
        cargarUsuarios()
    }

    const usuariosVisibles = useMemo(
        () => usuarios.filter((u) => u.id_usuario !== user?.id_usuario),
        [usuarios, user]
    )

    const filteredUsuarios = useMemo(() => {
        const query = searchTerm.trim().toLowerCase()

        return usuariosVisibles.filter((u) => {
            const matchesStatus = statusFilter === 'active' ? u.activo : !u.activo
            const haystack = `${u.nombre || ''} ${u.correo || ''} ${u.rol || u.id_rol || ''}`.toLowerCase()

            return matchesStatus && (!query || haystack.includes(query))
        })
    }, [usuariosVisibles, statusFilter, searchTerm])

    const totalUsuarios = usuariosVisibles.length
    const usuariosActivos = usuariosVisibles.filter((u) => u.activo).length
    const usuariosInactivos = usuariosVisibles.filter((u) => !u.activo).length
    const pctActivos = totalUsuarios ? Math.round((usuariosActivos / totalUsuarios) * 100) : 0

    const stats = [
        { label: 'Total usuarios', value: totalUsuarios, icon: Users, color: '#2563eb', detail: 'Cuentas administrables' },
        { label: 'Activos', value: usuariosActivos, icon: UserCheck, color: '#10b981', detail: `${pctActivos}% con acceso habilitado` },
        { label: 'Inactivos', value: usuariosInactivos, icon: UserX, color: '#f97316', detail: 'Sin acceso operativo' },
        { label: 'Roles', value: new Set(usuariosVisibles.map((u) => u.rol || u.id_rol).filter(Boolean)).size, icon: ShieldCheck, color: '#6366f1', detail: 'Perfiles en uso' },
    ]

    return (
        <div className="w-full max-w-[1180px] mx-auto transition-colors duration-300 space-y-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <PageTitle
                    icon={Users}
                    title="Gestión de Usuarios"
                    subtitle="Administra accesos, roles y estado operativo del equipo."
                    color="#2563eb"
                />
                <button
                    type="button"
                    onClick={() => {
                        setUsuarioEdit(null)
                        setShowModal(true)
                    }}
                    className="h-11 bg-[#2563eb] hover:bg-[#1d4ed8] text-white px-5 rounded-xl font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-blue-600/20 active:scale-[0.98]"
                >
                    <UserPlus size={18} />
                    Nuevo Usuario
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <div key={stat.label} className="bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-black uppercase tracking-wider text-[var(--text-secondary)]">{stat.label}</p>
                                <p className="text-[30px] font-black text-[var(--text-primary)] leading-none mt-2">{stat.value.toLocaleString('es-CL')}</p>
                            </div>
                            <div
                                className="w-11 h-11 rounded-xl flex items-center justify-center border"
                                style={{ color: stat.color, backgroundColor: `${stat.color}12`, borderColor: `${stat.color}26` }}
                            >
                                <stat.icon size={22} />
                            </div>
                        </div>
                        <p className="text-[12px] font-semibold text-[var(--text-secondary)] mt-4">{stat.detail}</p>
                    </div>
                ))}
            </div>

            <div className="bg-[var(--card-bg)] rounded-2xl shadow-sm border border-[var(--border-color)] overflow-hidden transition-colors duration-300">
                <div className="p-5 border-b border-[var(--border-color)] flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--text-primary)]">
                            <Activity size={18} className="text-[#2563eb]" />
                            <h2 className="font-black text-[17px]">Directorio de accesos</h2>
                        </div>
                        <p className="text-[12.5px] text-[var(--text-secondary)] font-medium mt-1">
                            Mostrando {filteredUsuarios.length.toLocaleString('es-CL')} usuarios {statusFilter === 'active' ? 'activos' : 'inactivos'}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                        <div className="relative min-w-0 sm:w-[300px]">
                            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                            <input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar por nombre, correo o rol"
                                className="w-full h-10 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] pl-10 pr-3 text-[13px] font-semibold text-[var(--text-primary)] outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/10"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={cargarUsuarios}
                            className="h-10 w-10 rounded-xl border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[#2563eb] hover:border-[#2563eb] transition flex items-center justify-center"
                            title="Actualizar"
                        >
                            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                <div className="px-5 pt-5 flex bg-[var(--card-bg)]">
                    <div className="flex bg-[var(--bg-secondary)] p-1 rounded-xl w-fit">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('active')}
                            className={`px-4 py-2 rounded-lg text-[13px] font-bold transition-all flex items-center gap-2 ${statusFilter === 'active' ? 'bg-[var(--card-bg)] text-[#2563eb] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                        >
                            <UserCheck size={15} />
                            Activos
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-primary)]">{usuariosActivos}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('inactive')}
                            className={`px-4 py-2 rounded-lg text-[13px] font-bold transition-all flex items-center gap-2 ${statusFilter === 'inactive' ? 'bg-[var(--card-bg)] text-orange-500 shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                        >
                            <UserX size={15} />
                            Inactivos
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-primary)]">{usuariosInactivos}</span>
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="p-5">
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-8 text-center">
                            <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-[#2563eb]" />
                            <p className="text-[14px] font-bold text-[var(--text-primary)]">Cargando usuarios</p>
                            <p className="text-[12px] text-[var(--text-secondary)] mt-1">Actualizando el directorio de accesos.</p>
                        </div>
                    </div>
                ) : (
                    <UsuariosTable
                        usuarios={filteredUsuarios}
                        onEdit={(usuario) => {
                            setUsuarioEdit(usuario)
                            setShowModal(true)
                        }}
                        onDelete={handleToggleStatus}
                        statusFilter={statusFilter}
                        searchTerm={searchTerm}
                    />
                )}
            </div>

            {showModal && (
                <UsuarioForm
                    usuario={usuarioEdit}
                    onClose={() => setShowModal(false)}
                    onSuccess={cargarUsuarios}
                />
            )}

            <ConfirmModal
                show={confirmDelete.show}
                onConfirm={confirmAction}
                onCancel={() => setConfirmDelete({ show: false, userId: null, userName: '', isActive: false })}
                title={confirmDelete.isActive ? 'Confirmar desactivación' : 'Confirmar activación'}
                message={confirmDelete.isActive
                    ? `¿Deseas desactivar el acceso de ${confirmDelete.userName}? Podrás activarlo nuevamente desde esta misma vista.`
                    : `¿Deseas reactivar el acceso de ${confirmDelete.userName}? El usuario volverá a aparecer en la lista activa.`
                }
                confirmText={confirmDelete.isActive ? 'Desactivar' : 'Activar'}
                isWarning={confirmDelete.isActive}
            />
        </div>
    )
}

export default UsuariosPage
