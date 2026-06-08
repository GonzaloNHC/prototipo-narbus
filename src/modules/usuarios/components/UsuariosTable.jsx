import { CheckCircle2, Edit3, KeyRound, Mail, Power, Shield, UserRoundX } from 'lucide-react'

function getInitials(nombre = '') {
    return nombre
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('')
}

function getAvatarClasses(index) {
    const styles = [
        'bg-[#dbeafe] text-[#1e40af] border-blue-200',
        'bg-[#dcfce7] text-[#166534] border-emerald-200',
        'bg-[#fef3c7] text-[#92400e] border-amber-200',
        'bg-[#ede9fe] text-[#5b21b6] border-violet-200',
    ]

    return styles[index % styles.length]
}

function EmptyState({ statusFilter, searchTerm }) {
    const isSearch = Boolean(searchTerm.trim())

    return (
        <div className="p-5">
            <div className="rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-primary)] px-6 py-12 text-center">
                <div className="w-12 h-12 mx-auto rounded-xl bg-[var(--card-bg)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)]">
                    <UserRoundX size={22} />
                </div>
                <p className="text-[15px] font-black text-[var(--text-primary)] mt-4">
                    {isSearch ? 'No hay coincidencias' : `No hay usuarios ${statusFilter === 'active' ? 'activos' : 'inactivos'}`}
                </p>
                <p className="text-[12.5px] text-[var(--text-secondary)] font-medium mt-1">
                    {isSearch ? 'Prueba con otro nombre, correo o rol.' : 'Cuando existan registros para este estado aparecerán aquí.'}
                </p>
            </div>
        </div>
    )
}

function UsuariosTable({ usuarios, onEdit, onDelete, statusFilter, searchTerm }) {
    if (!usuarios.length) {
        return <EmptyState statusFilter={statusFilter} searchTerm={searchTerm} />
    }

    return (
        <div className="pt-4">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[860px]">
                    <thead>
                        <tr className="border-b border-[var(--border-color)]">
                            <th className="py-4 px-5 text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider">Usuario</th>
                            <th className="py-4 px-5 text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider">Correo</th>
                            <th className="py-4 px-5 text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider">Rol</th>
                            <th className="py-4 px-5 text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider">Seguridad</th>
                            <th className="py-4 px-5 text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider">Estado</th>
                            <th className="py-4 px-5 text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="text-[14px]">
                        {usuarios.map((u, index) => (
                            <tr key={u.id_usuario} className="border-b border-[var(--border-color)] last:border-b-0 hover:bg-[var(--bg-primary)]/70 transition">
                                <td className="py-4 px-5">
                                    <div className="flex items-center gap-3 min-w-[220px]">
                                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center text-[12px] font-black ${getAvatarClasses(index)}`}>
                                            {getInitials(u.nombre) || 'US'}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-black text-[var(--text-primary)] text-[13.5px] truncate">{u.nombre || 'Sin nombre'}</p>
                                            <p className="text-[11.5px] text-[var(--text-secondary)] font-bold mt-0.5">ID #{u.id_usuario || '0000'}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="py-4 px-5">
                                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                                        <Mail size={15} />
                                        <span className="text-[13px] font-semibold">{u.correo || 'Sin correo'}</span>
                                    </div>
                                </td>
                                <td className="py-4 px-5">
                                    <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-1.5 text-[12px] font-black text-[var(--text-primary)]">
                                        <Shield size={14} className="text-[#6366f1]" />
                                        {u.rol || u.id_rol || 'Sin rol'}
                                    </span>
                                </td>
                                <td className="py-4 px-5">
                                    <span className="inline-flex items-center gap-2 text-[12px] font-bold text-[var(--text-secondary)]">
                                        <KeyRound size={14} />
                                        Protegida
                                    </span>
                                </td>
                                <td className="py-4 px-5">
                                    {u.activo ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/60">
                                            <CheckCircle2 size={13} />
                                            Activo
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black bg-orange-50 text-orange-700 border border-orange-100 dark:bg-orange-950/30 dark:text-orange-300 dark:border-orange-900/60">
                                            <Power size={13} />
                                            Inactivo
                                        </span>
                                    )}
                                </td>
                                <td className="py-4 px-5">
                                    <div className="flex items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(u)}
                                            className="w-9 h-9 rounded-xl border border-blue-100 bg-blue-50/80 text-[#2563eb] hover:bg-[#2563eb] hover:text-white transition flex items-center justify-center dark:border-blue-900/50 dark:bg-blue-950/30"
                                            title="Editar"
                                        >
                                            <Edit3 size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDelete(u)}
                                            className={`w-9 h-9 rounded-xl border transition flex items-center justify-center ${u.activo ? 'border-orange-100 bg-orange-50/80 text-orange-600 hover:bg-orange-600 dark:border-orange-900/50 dark:bg-orange-950/30' : 'border-emerald-100 bg-emerald-50/80 text-emerald-600 hover:bg-emerald-600 dark:border-emerald-900/50 dark:bg-emerald-950/30'} hover:text-white`}
                                            title={u.activo ? 'Desactivar usuario' : 'Activar usuario'}
                                        >
                                            <Power size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between px-5 py-4 border-t border-[var(--border-color)] bg-[var(--bg-primary)]/45">
                <span className="text-[12.5px] text-[var(--text-secondary)] font-bold">
                    {usuarios.length.toLocaleString('es-CL')} registros visibles
                </span>
                <span className="text-[12px] text-[var(--text-secondary)] font-semibold">
                    Actualizado desde la API
                </span>
            </div>
        </div>
    )
}

export default UsuariosTable
