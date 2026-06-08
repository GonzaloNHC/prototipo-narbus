import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Download, Filter, Star, Eye, MessageSquare, Smartphone, Globe, Plus, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, User, Calendar, MapPin, X, LayoutGrid, List
} from 'lucide-react';
import { useFeedback } from '../hooks/useFeedback';
import { useTheme } from '../../../context/ThemeContext';
import PageTitle from '../../../components/ui/PageTitle';

const INPUT_STYLE = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
  borderRadius: '0.75rem',
  padding: '0.65rem 1rem',
  color: 'var(--text-primary)',
  fontSize: '0.85rem',
  fontWeight: 600,
  outline: 'none',
  width: '100%',
  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
});

const FeedbackListado = () => {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const { feedbacks, loading, catalogs, filters, updateFilters, totalCount } = useFeedback();
  const [showFilters, setShowFilters] = useState(true);
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    updateFilters({ [name]: value, page: 1 });
  };

  const handlePageChange = (newPage) => {
    updateFilters({ page: newPage });
  };

  const handleLimitChange = (e) => {
    updateFilters({ limit: parseInt(e.target.value), page: 1 });
  };

  const platformIcon = (platform) => {
    if (platform?.toLowerCase().includes('whatsapp')) return <MessageSquare size={14} style={{ color: '#22c55e' }} />;
    if (platform?.toLowerCase().includes('app')) return <Smartphone size={14} style={{ color: '#3b82f6' }} />;
    return <Globe size={14} style={{ color: '#94a3b8' }} />;
  };

  const totalPages = Math.ceil(totalCount / filters.limit);

  return (
    <div style={{
      padding: '2.5rem',
      minHeight: '100vh',
      background: isDarkMode
        ? 'radial-gradient(circle at top left, #111827 0%, #020617 100%)'
        : 'var(--bg-secondary)',
      transition: 'background 0.5s ease'
    }}>

      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <PageTitle icon={MessageSquare} title="Listado Calificaciones" subtitle="Visualiza y filtra todas las opiniones recolectadas." color="#3b82f6" />
      </div>

      {/* Advanced Filters Section */}
      <div className="premium-card animate-slide-up" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showFilters ? '1.5rem' : '0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Filter size={18} style={{ color: 'var(--brand-secondary)' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Filtros de Búsqueda</h3>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.85rem' }}
          >
            {showFilters ? 'Ocultar Filtros' : 'Mostrar Filtros'}
            {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {showFilters && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em' }}>Buscar por Boleto</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  name="pasaje" 
                  placeholder="Ej: 12345" 
                  value={filters.pasaje || ''} 
                  onChange={handleFilterChange} 
                  style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.25rem' }} 
                />
                <Search size={14} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em' }}>Estado del Caso</label>
              <select name="contactado" value={filters.contactado} onChange={handleFilterChange} style={INPUT_STYLE(isDarkMode)}>
                <option value="">Todos los estados</option>
                <option value="true">Gestionado</option>
                <option value="false">Pendiente de Gestión</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em' }}>Recorrido / Ruta</label>
              <select name="ruta" value={filters.ruta} onChange={handleFilterChange} style={INPUT_STYLE(isDarkMode)}>
                <option value="">Cualquier ruta</option>
                {catalogs.trayectos.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div 
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) {
                  try { input.showPicker(); } catch (err) {}
                }
              }}
            >
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em', cursor: 'pointer' }}>Fecha Inicial</label>
              <input type="date" name="fecha_inicio" value={filters.fecha_inicio} onChange={handleFilterChange} style={{ ...INPUT_STYLE(isDarkMode), cursor: 'pointer' }} />
            </div>
            <div 
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) {
                  try { input.showPicker(); } catch (err) {}
                }
              }}
            >
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em', cursor: 'pointer' }}>Fecha Final</label>
              <input type="date" name="fecha_fin" value={filters.fecha_fin} onChange={handleFilterChange} style={{ ...INPUT_STYLE(isDarkMode), cursor: 'pointer' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em' }}>Conductor Asignado</label>
              <select name="conductor" value={filters.conductor} onChange={handleFilterChange} style={INPUT_STYLE(isDarkMode)}>
                <option value="">Todos los conductores</option>
                {catalogs.conductores.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em' }}>Clasificación</label>
              <select name="clasificacion" value={filters.clasificacion} onChange={handleFilterChange} style={INPUT_STYLE(isDarkMode)}>
                <option value="">Todas las clasificaciones</option>
                {catalogs.clasificaciones.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.6rem', letterSpacing: '0.05em' }}>Origen / Web</label>
              <select name="origen_web" value={filters.origen_web} onChange={handleFilterChange} style={INPUT_STYLE(isDarkMode)}>
                <option value="">Todos los orígenes</option>
                {catalogs.origenes.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => updateFilters({ ruta: '', fecha_inicio: '', fecha_fin: '', conductor: '', contactado: '', origen_web: '', clasificacion: '', pasaje: '', page: 1 })}
                style={{
                  flex: 1,
                  background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  height: '42px',
                  padding: '0 1rem',
                  borderRadius: '0.75rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <X size={16} /> Limpiar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Table Container */}
      <div className="premium-card animate-slide-up" style={{ overflow: 'visible' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Mostrar</span>
              <select
                value={filters.limit}
                onChange={handleLimitChange}
                style={{ ...INPUT_STYLE(isDarkMode), width: 'auto', padding: '0.4rem 2.5rem 0.4rem 1rem' }}
              >
                {[10, 20, 50, 100].map(l => <option key={l} value={l}>{l} filas</option>)}
              </select>
            </div>
            <div style={{ height: 24, width: 1, background: 'var(--border-color)' }}></div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Total: <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{totalCount}</span> entradas
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={() => handlePageChange(filters.page - 1)}
              disabled={filters.page === 1}
              style={{
                background: filters.page === 1 ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff'),
                border: '1px solid var(--border-color)',
                color: filters.page === 1 ? '#94a3b8' : 'var(--text-primary)',
                width: 38, height: 38, borderRadius: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: filters.page === 1 ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <span style={{
                fontSize: '0.9rem',
                fontWeight: 800,
                background: 'var(--brand-primary)',
                color: 'white',
                width: 38, height: 38, borderRadius: '0.6rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0, 94, 164, 0.2)'
              }}>{filters.page}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', margin: '0 0.5rem' }}>de {totalPages || 1}</span>
            </div>
            <button
              onClick={() => handlePageChange(filters.page + 1)}
              disabled={filters.page >= totalPages}
              style={{
                background: filters.page >= totalPages ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff'),
                border: '1px solid var(--border-color)',
                color: filters.page >= totalPages ? '#94a3b8' : 'var(--text-primary)',
                width: 38, height: 38, borderRadius: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: filters.page >= totalPages ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr style={{ background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#fcfcfd' }}>
                <th style={{ width: 60 }}></th>
                <th style={{ width: 80, textAlign: 'center', padding: '1.25rem 1rem', fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Acción</th>
                {['Fecha', 'Puntualidad', 'Servicio', 'Calidad', 'Limpieza', 'Score Total', 'Ruta', 'Bus', 'Conductor', 'Clasificación', 'Canal', 'Plataforma'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '1.25rem 1rem', fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan="10" style={{ padding: '1.5rem' }}>
                      <div className="animate-pulse" style={{ height: 40, background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9', borderRadius: 10 }} />
                    </td>
                  </tr>
                ))
              ) : feedbacks.length === 0 ? (
                <tr><td colSpan="10" style={{ padding: '5rem', textAlign: 'center', color: 'var(--text-secondary)', fontWeight: 600 }}>No se encontraron valoraciones para los filtros seleccionados.</td></tr>
              ) : feedbacks.map((f, i) => (
                <React.Fragment key={f.pasajes || i}>
                  <tr
                    className="hover-row"
                    style={{
                      borderBottom: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`,
                      transition: 'all 0.2s',
                    }}
                  >
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'center' }}>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>
                        #{((filters.page || 1) - 1) * (filters.limit || 50) + (i + 1)}
                      </div>
                    </td>
                    <td style={{ padding: '1.25rem 1rem' }}>
                      <div
                        onClick={(e) => { e.stopPropagation(); navigate(`/feedback/detalle/${f.pasajes}`); }}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '0.75rem',
                          background: isDarkMode ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#3b82f6',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          border: '1px solid rgba(59, 130, 246, 0.1)'
                        }}
                        className="hover:scale-110"
                        title="Ver detalles completos"
                      >
                        <Eye size={18} />
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{f.fecha_salida ? new Date(f.fecha_salida).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Ticket: {f.pasajes}</span>
                      </div>
                    </td>
                    {[f.puntualidad, f.servicio, f.calidad || 0, f.limpieza || 0].map((val, idx) => (
                      <td key={idx} style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, color: 'var(--text-primary)', fontSize: '1rem' }}>
                          {val} <Star size={14} fill={val > 0 ? "#f59e0b" : "none"} stroke={val > 0 ? "none" : "#cbd5e1"} />
                        </div>
                      </td>
                    ))}
                    <td style={{ padding: '1rem' }}>
                      <div style={{
                        width: 48,
                        height: 28,
                        borderRadius: '0.6rem',
                        background: f.total_punt_web >= 4 ? '#10b981' : (f.total_punt_web >= 3 ? '#f59e0b' : '#f43f5e'),
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.9rem',
                        fontWeight: 900,
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}>
                        {f.total_punt_web}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {f.clasificacion === 'Agencia' ? '-' : (f.ruta || '-')}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--brand-primary)' }}>
                        {f.clasificacion === 'Agencia' ? '-' : (f.bus || '-')}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {(f.clasificacion === 'Agencia' || f.clasificacion === 'Bus') ? '-' : (f.conductor1 || '-')}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                        padding: '0.3rem 0.6rem',
                        borderRadius: '0.5rem',
                        width: 'fit-content'
                      }}>
                        {f.clasificacion || 'No asignado'}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>

                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                        padding: '0.4rem 0.75rem',
                        borderRadius: '2rem',
                        width: 'fit-content',
                        border: '1px solid var(--border-color)'
                      }}>
                        {platformIcon(f.origen || 'Web')}
                        {f.origen || 'Web'}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{
                        fontSize: '0.85rem',
                        fontWeight: 800,
                        color: isDarkMode ? '#94a3b8' : '#64748b',
                        textTransform: 'uppercase',
                        letterSpacing: '0.02em'
                      }}>
                        {f.origen_web || '-'}
                      </div>
                    </td>
                  </tr>

                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination summary */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}` }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Mostrando <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{((filters.page || 1) - 1) * (filters.limit || 20) + 1}</span> a <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{Math.min((filters.page || 1) * (filters.limit || 20), totalCount || 0)}</span> de <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{totalCount || 0}</span> registros
          </p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={() => handlePageChange(filters.page - 1)}
              disabled={filters.page === 1}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '0.75rem',
                background: filters.page === 1 ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9'),
                color: filters.page === 1 ? 'var(--text-secondary)' : 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.85rem',
                transition: 'all 0.2s'
              }}
            >
              Anterior
            </button>
            <button
              onClick={() => handlePageChange(filters.page + 1)}
              disabled={filters.page >= totalPages}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '0.75rem',
                background: filters.page >= totalPages ? 'transparent' : 'var(--brand-primary)',
                color: filters.page >= totalPages ? 'var(--text-secondary)' : 'white',
                border: 'none',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.85rem',
                boxShadow: filters.page >= totalPages ? 'none' : '0 4px 10px rgba(0, 94, 164, 0.2)',
                transition: 'all 0.2s'
              }}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeedbackListado;
