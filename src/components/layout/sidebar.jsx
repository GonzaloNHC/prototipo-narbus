import { useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useTheme } from '../../context/ThemeContext'

const Sidebar = ({ isSidebarCollapsed, setIsSidebarCollapsed, openMenu, setOpenMenu, handleLogout, handleConfig }) => {
    const { user } = useAuth()
    const { isDarkMode, toggleTheme } = useTheme()
    const location = useLocation()
    const [isOperacionesOpen, setIsOperacionesOpen] = useState(false)
    const [isViajesOpen, setIsViajesOpen] = useState(false)
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)
    const [isCustodiaOpen, setIsCustodiaOpen] = useState(false)
    const [isFinanzasOpen, setIsFinanzasOpen] = useState(false)
    const [isTallerOpen, setIsTallerOpen] = useState(false)
    const [isPagoVacacionesOpen, setIsPagoVacacionesOpen] = useState(false)
    const [isTransportesOpen, setIsTransportesOpen] = useState(false)

    // Si la ruta actual es de operaciones o combustible, mantener abierto por defecto
    useEffect(() => {
        if (location.pathname.startsWith('/combustible') || location.pathname.startsWith('/operaciones')) {
            setIsOperacionesOpen(true)
        }
        if (location.pathname.startsWith('/viajes')) {
            setIsViajesOpen(true)
        }
        if (location.pathname.startsWith('/feedback')) {
            setIsFeedbackOpen(true)
        }
        if (location.pathname.startsWith('/custodia')) {
            setIsCustodiaOpen(true)
        }
        if (location.pathname.startsWith('/finanzas')) {
            setIsFinanzasOpen(true)
        }
        if (location.pathname.startsWith('/taller')) {
            setIsTallerOpen(true)
        }
        if (location.pathname.startsWith('/pagovacaciones')) {
            setIsPagoVacacionesOpen(true)
        }
        if (location.pathname.startsWith('/transportes')) {
            setIsTransportesOpen(true)
        }

    }, [location.pathname])


    // Configuración centralizada del menú
    const menuItems = [
        { to: '/dashboard', label: 'Resumen', icon: 'widgets' },
        { to: '/usuarios', label: 'Gestión de Usuarios', icon: 'group', role: 'Administrador' },
        { to: '/peajes', label: 'Gastos en Peajes', icon: 'toll', role: ['Administrador', 'Analista de Flota'] },
    ]

    const pagoVacacionesItems = [
        { to: '/pagovacaciones/monitor', label: 'Monitor gráfico', icon: 'monitoring', role: ['Administrador', 'Analista de Flota'] },
        { to: '/pagovacaciones/empleados', label: 'Empleados', icon: 'badge', role: ['Administrador', 'Analista de Flota'] },
        { to: '/pagovacaciones/pagos', label: 'Pagos de vacaciones', icon: 'payments', role: ['Administrador', 'Analista de Flota'] },
        { to: '/pagovacaciones/auditoria', label: 'Auditoría', icon: 'fact_check', role: ['Administrador', 'Analista de Flota'] },
    ]

    const tallerItems = [
        { to: '/taller', label: 'Dashboard', icon: 'dashboard', role: ['Administrador', 'Analista de Flota'] },
        { to: '/taller/import', label: 'Importar Excel', icon: 'upload_file', role: ['Administrador', 'Analista de Flota'] },
        { to: '/taller/comparativa', label: 'Comparativa de Flota', icon: 'compare', role: ['Administrador', 'Analista de Flota'] },
    ]

    const operacionesItems = [
        { to: '/operaciones/flota', label: 'Flota de Buses', icon: 'directions_bus', role: ['Administrador', 'Analista de Flota'] },
        { to: '/combustible', label: 'Dashboard Combustible', icon: 'local_gas_station', role: ['Administrador', 'Analista de Flota'] },
        { to: '/combustible/historial', label: 'Historial de Cargas', icon: 'history', role: ['Administrador', 'Analista de Flota'] },
        { to: '/combustible/comparativa', label: 'Comparativa de Flota', icon: 'compare_arrows', role: ['Administrador', 'Analista de Flota'] },
        { to: '/combustible/evolucion-auditoria', label: 'Auditoria Evolucion', icon: 'fact_check', role: ['Administrador', 'Analista de Flota'] },
        { to: '/combustible/scania', label: 'Telemetría Scania', icon: 'monitoring', role: ['Administrador', 'Analista de Flota'] },
        { to: '/combustible/comparativa-scania', label: 'Comparativa Scania', icon: 'query_stats', role: ['Administrador', 'Analista de Flota'] },
    ]

    const viajesItems = [
        { to: '/viajes', label: 'Boletos', icon: 'confirmation_number', role: ['Administrador', 'Analista de Flota'] },
        { to: '/viajes/ocupacion', label: 'Análisis de Ocupación', icon: 'analytics', role: ['Administrador', 'Analista de Flota'] },
        { to: '/viajes/operaciones-rural', label: 'Operaciones Rurales', icon: 'map', role: ['Administrador', 'Analista de Flota'] },
        { to: '/viajes/analizador-ventas', label: 'Analizador de Ventas', icon: 'query_stats', role: ['Administrador', 'Analista de Flota'] },
    ]

    const transportesItems = [
        { to: '/transportes/dashboard', label: 'Resumen', icon: 'dashboard', role: ['Administrador', 'Analista de Flota'] },
        { to: '/transportes/viajes', label: 'Viajes Especiales', icon: 'explore', role: ['Administrador', 'Analista de Flota'] },
        { to: '/transportes/instituciones', label: 'Instituciones', icon: 'apartment', role: ['Administrador', 'Analista de Flota'] },
        { to: '/transportes/cotizaciones', label: 'Cotizaciones', icon: 'description', role: ['Administrador', 'Analista de Flota'] },
        { to: '/transportes/facturacion', label: 'Facturación y Pagos', icon: 'payments', role: ['Administrador', 'Analista de Flota'] },
        { to: '/transportes/reportes', label: 'Reportes Financieros', icon: 'monitoring', role: ['Administrador', 'Analista de Flota'] },
    ]

    const feedbackItems = [
        { to: '/feedback/resumen', label: 'Resumen', icon: 'dashboard', role: ['Administrador', 'Servicio al Cliente'] },
        { to: '/feedback/listado', label: 'Calificaciones', icon: 'assignment', role: ['Administrador', 'Servicio al Cliente'] },
        { to: '/feedback/conductores', label: 'Conductores', icon: 'person_search', role: ['Administrador', 'Servicio al Cliente'] },
        { to: '/feedback/sernac', label: 'Reclamos', icon: 'description', role: ['Administrador', 'Servicio al Cliente'] },
        { to: '/feedback/encuestas', label: 'Encuestas', icon: 'rate_review', role: ['Administrador', 'Servicio al Cliente'] },
    ]

    const custodiaItems = [
        { to: '/custodia', label: 'Gestión Custodia', icon: 'inventory_2', role: ['Administrador', 'Analista de Flota'] },
        { to: '/custodia/banos', label: 'Gestión Baños', icon: 'wc', role: ['Administrador', 'Analista de Flota'] },
        { to: '/custodia/encargos', label: 'Gestión Encargos', icon: 'local_post_office', role: ['Administrador', 'Analista de Flota'] },
    ]

    const finanzasItems = [
        { to: '/finanzas/balance', label: 'Balance General', icon: 'scale', role: 'Administrador' },
        { to: '/finanzas/gastos-sibus', label: 'Gastos', icon: 'point_of_sale', role: 'Administrador' },
        { to: '/finanzas/ingresos', label: 'Ingresos', icon: 'payments', role: 'Administrador' },
    ]


    const filterItems = (items) => items.filter(item => {
        if (!item.role) return true;
        
        const rawUserRol = user?.rol || user?.id_rol || '';
        const userRolNormalized = String(rawUserRol).trim().toLowerCase();

        // Si el rol es Administrador, siempre mostramos todo como fallback de seguridad
        if (userRolNormalized === 'administrador') return true;

        if (Array.isArray(item.role)) {
            return item.role.some(r => String(r).trim().toLowerCase() === userRolNormalized);
        }
        
        return String(item.role).trim().toLowerCase() === userRolNormalized;
    });

    const filteredMain = filterItems(menuItems);
    const filteredTaller = filterItems(tallerItems);
    const filteredOps = filterItems(operacionesItems);
    const filteredViajes = filterItems(viajesItems);
    const filteredFeedback = filterItems(feedbackItems);
    const filteredCustodia = filterItems(custodiaItems);
    const filteredFinanzas = filterItems(finanzasItems);
    const filteredPagoVacaciones = filterItems(pagoVacacionesItems);
    const filteredTransportes = filterItems(transportesItems);


    const isOpsActive = location.pathname.startsWith('/combustible') || location.pathname.startsWith('/operaciones');
    const isViajesActive = location.pathname.startsWith('/viajes');
    const isFeedbackActive = location.pathname.startsWith('/feedback');
    const isCustodiaActive = location.pathname.startsWith('/custodia');
    const isFinanzasActive = location.pathname.startsWith('/finanzas');
    const isTallerActive = location.pathname.startsWith('/taller');
    const isPagoVacacionesActive = location.pathname.startsWith('/pagovacaciones');
    const isTransportesActive = location.pathname.startsWith('/transportes');



    return (
        <aside
            onClick={() => isSidebarCollapsed && setIsSidebarCollapsed(false)}
            className={`${isSidebarCollapsed ? 'w-20 cursor-pointer' : 'w-72'} h-full bg-[var(--bg-secondary)] flex flex-col justify-between px-4 py-8 border-r border-[var(--border-color)] shadow-[1px_0_10px_rgba(0,0,0,0.05)] overflow-y-auto overflow-x-hidden transition-all duration-300 relative group z-[100]`}
        >
            {/* Toggle Button - Floating & Premium */}
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    setIsSidebarCollapsed(!isSidebarCollapsed);
                }}
                className={`absolute -right-4 top-14 w-9 h-9 bg-white border-2 border-blue-500/20 text-blue-600 rounded-2xl flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(59,130,246,0.3)] hover:shadow-[0_12px_24px_-8px_rgba(59,130,246,0.5)] hover:scale-110 active:scale-95 transition-all duration-300 z-50 group-hover:opacity-100 ${isSidebarCollapsed ? 'opacity-100' : 'opacity-0'}`}
            >
                <span className="material-symbols-outlined text-[22px] font-bold">
                    {isSidebarCollapsed ? 'last_page' : 'first_page'}
                </span>
            </button>

            <div>
                <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-2 pl-2'} mb-8`}>
                    <div className="w-8 h-8 rounded-lg bg-[#005ea4] text-white flex items-center justify-center shadow-sm flex-shrink-0">
                        <span className="material-symbols-outlined text-[18px]">security</span>
                    </div>
                    {!isSidebarCollapsed && (
                        <div className="truncate flex-1">
                            <h2 className="text-[13px] font-extrabold leading-none text-[var(--text-primary)] truncate">Narbus</h2>
                            <p className="text-[8px] uppercase tracking-[0.15em] text-[var(--text-secondary)] font-bold mt-1">
                                {user?.rol || user?.id_rol || 'Usuario'}
                            </p >
                        </div >
                    )}

                    {/* Botón de Tema */}
                    <button
                        onClick={toggleTheme}
                        className={`p-2 rounded-xl border border-white/5 bg-white/5 backdrop-blur-md text-[var(--text-secondary)] hover:text-blue-500 transition-all shadow-sm flex items-center justify-center ${isSidebarCollapsed ? 'mt-2' : ''}`}
                        title="Cambiar Modo"
                    >
                        <span className="material-symbols-outlined text-[18px]">
                            {isDarkMode ? 'light_mode' : 'dark_mode'}
                        </span>
                    </button>
                </div >

                <nav className="space-y-0.5">
                    {filteredMain.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) =>
                                `w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 px-4'} py-3 rounded-xl transition-all duration-200 ${isActive
                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                }`
                            }
                            title={isSidebarCollapsed ? item.label : ''}
                        >
                            <span className="material-symbols-outlined text-[20px] flex-shrink-0">{item.icon}</span>
                            {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">{item.label}</span>}
                        </NavLink>
                    ))}

                    {/* SECCION PAGO VACACIONES DESPLEGABLE */}
                    {filteredPagoVacaciones.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsPagoVacacionesOpen(!isPagoVacacionesOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isPagoVacacionesActive && !isPagoVacacionesOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">beach_access</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Pago Vacaciones</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isPagoVacacionesOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isPagoVacacionesOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredPagoVacaciones.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {isSidebarCollapsed && isPagoVacacionesOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredPagoVacaciones.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN TALLER DESPLEGABLE */}
                    {filteredTaller.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsTallerOpen(!isTallerOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isTallerActive && !isTallerOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">build</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Taller</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isTallerOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isTallerOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredTaller.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            end={subItem.to === '/taller'}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {isSidebarCollapsed && isTallerOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredTaller.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN OPERACIONES DESPLEGABLE */}
                    {filteredOps.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsOperacionesOpen(!isOperacionesOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isOpsActive && !isOperacionesOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">analytics</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Operaciones</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isOperacionesOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isOperacionesOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredOps.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            end={subItem.to === '/combustible' || subItem.to === '/operaciones'}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {/* Tooltip o fallback si esta colapsado */}
                            {isSidebarCollapsed && isOperacionesOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredOps.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    {/* SECCIÓN VIAJES DESPLEGABLE */}
                    {filteredViajes.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsViajesOpen(!isViajesOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isViajesActive && !isViajesOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">explore</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Viajes</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isViajesOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isViajesOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredViajes.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            end={subItem.to === '/viajes'}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {isSidebarCollapsed && isViajesOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredViajes.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN VIAJES ESPECIALES DESPLEGABLE */}
                    {filteredTransportes.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsTransportesOpen(!isTransportesOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isTransportesActive && !isTransportesOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">airport_shuttle</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Viajes Especiales</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isTransportesOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isTransportesOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredTransportes.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            end={subItem.to === '/transportes/dashboard'}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {isSidebarCollapsed && isTransportesOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredTransportes.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}


                    {/* SECCIÓN FEEDBACK DESPLEGABLE */}
                    {filteredFeedback.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsFeedbackOpen(!isFeedbackOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isFeedbackActive && !isFeedbackOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">forum</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Feedback</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isFeedbackOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isFeedbackOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredFeedback.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            end={subItem.to === '/feedback'}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {isSidebarCollapsed && isFeedbackOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredFeedback.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN CUSTODIA DESPLEGABLE */}
                    {filteredCustodia.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsCustodiaOpen(!isCustodiaOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isCustodiaActive && !isCustodiaOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">inventory_2</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Supervisión</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isCustodiaOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>

                            {isCustodiaOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredCustodia.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            end={subItem.to === '/custodia'}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}

                            {isSidebarCollapsed && isCustodiaOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredCustodia.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN FINANZAS DESPLEGABLE */}
                    {filteredFinanzas.length > 0 && (
                        <div className="pt-2">
                            <button
                                onClick={() => setIsFinanzasOpen(!isFinanzasOpen)}
                                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-4'} py-3 rounded-xl transition-all duration-200 ${isFinanzasActive && !isFinanzasOpen
                                    ? 'bg-[var(--bg-primary)] text-[#005ea4] font-bold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] font-semibold'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">savings</span>
                                    {!isSidebarCollapsed && <span className="text-[13px] whitespace-nowrap">Finanzas</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                    <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isFinanzasOpen ? 'rotate-180' : ''}`}>
                                        expand_more
                                    </span>
                                )}
                            </button>
                            {isFinanzasOpen && !isSidebarCollapsed && (
                                <div className="mt-1 space-y-0.5 ml-3">
                                    {filteredFinanzas.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className={({ isActive }) =>
                                                `w-full flex items-center gap-3 px-5 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                    ? 'bg-[#005ea4] text-white font-bold shadow-lg shadow-blue-500/20'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] font-medium'
                                                }`
                                            }
                                        >
                                            <span className="material-symbols-outlined text-[18px] flex-shrink-0">{subItem.icon}</span>
                                            <span className="text-[12px] whitespace-nowrap">{subItem.label}</span>
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                            {isSidebarCollapsed && isFinanzasOpen && (
                                <div className="hidden group-hover:block absolute left-full top-0 ml-2 bg-[var(--card-bg)]/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-white/5 p-2 z-[100] min-w-[220px]">
                                    {filteredFinanzas.map((subItem) => (
                                        <NavLink
                                            key={subItem.to}
                                            to={subItem.to}
                                            className="flex items-center gap-2 px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 rounded-lg"
                                        >
                                            <span className="material-symbols-outlined text-[14px]">{subItem.icon}</span>
                                            {subItem.label}
                                        </NavLink>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                </nav>
            </div >

            <div className={`relative ${isSidebarCollapsed ? 'pt-6' : 'pl-2 pt-6'} border-t border-white/5 mt-6`}>
                <button
                    onClick={() => setOpenMenu(!openMenu)}
                    className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 p-2 -ml-2'} text-left hover:bg-black/5 rounded-xl transition overflow-hidden`}
                >
                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.nombre || 'Usuario')}&background=1e293b&color=fff`} className="w-8 h-8 rounded-lg object-cover flex-shrink-0" alt="Avatar" />
                    {!isSidebarCollapsed && (
                        <div className="flex-1 min-w-0">
                            <p className="text-[11.5px] font-bold text-[var(--text-primary)] leading-none mb-1 truncate">{user?.nombre || 'Usuario'}</p>
                            <p className="text-[9px] text-[var(--text-secondary)] leading-none truncate">{user?.correo || 'usuario@sistema.com'}</p>
                        </div>
                    )}
                    {!isSidebarCollapsed && <span className="material-symbols-outlined text-slate-400 text-[16px]">expand_less</span>}
                </button>

                {openMenu && (
                    <div className="absolute bottom-full left-0 mb-2 w-full overflow-hidden rounded-2xl border border-white/5 bg-[var(--card-bg)]/95 backdrop-blur-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] z-50">
                        <button
                            onClick={handleConfig}
                            className="w-full px-4 py-2.5 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:bg-black/5 flex items-center gap-2 transition"
                        >
                            <span className="material-symbols-outlined text-[16px]">person</span>
                            Configuraciones
                        </button>
                        <button
                            onClick={handleLogout}
                            className="w-full px-4 py-2.5 text-left text-[12px] font-bold text-red-500 hover:bg-red-500/10 flex items-center gap-2 transition"
                        >
                            <span className="material-symbols-outlined text-[16px]">logout</span>
                            Cerrar sesión
                        </button>
                    </div>
                )}
            </div>
        </aside >
    )
}

export default Sidebar
