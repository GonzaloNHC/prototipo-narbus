import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import {
  Star, TrendingUp, Users, Medal, AlertCircle, Award, Trophy, User, Search, ChevronRight, ArrowUpRight, Calendar, Filter
} from 'lucide-react';
import { useFeedback } from '../hooks/useFeedback';
import { useTheme } from '../../../context/ThemeContext';
import { getFeedbackList } from '../services/feedbackService';

const Skeleton = ({ h = 28, w = '100%' }) => (
  <div style={{ height: h, width: w, borderRadius: 12, background: 'var(--border-color)', opacity: 0.1, animation: 'pulse-soft 2s infinite ease-in-out' }} />
);

import { useNavigate } from 'react-router-dom';

const ConductorOpinions = ({ conductor, isDarkMode, dateFilters }) => {
  const [opinions, setOpinions] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const navigate = useNavigate();

  React.useEffect(() => {
    const fetchOpinions = async () => {
      setLoading(true);
      try {
        const rawParams = { 
          conductor, 
          fecha_inicio: dateFilters.fecha_inicio,
          fecha_fin: dateFilters.fecha_fin,
          clasificacion: dateFilters.clasificacion,
          limit: 100 
        };
        
        const params = Object.fromEntries(
          Object.entries(rawParams).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
        );

        const data = await getFeedbackList(params);
        setOpinions(data.data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (conductor) fetchOpinions();
  }, [conductor, dateFilters]);

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Cargando opiniones...</div>;
  if (opinions.length === 0) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No hay opiniones detalladas registradas en el periodo actual.</div>;

  return (
    <div style={{ padding: '1.5rem 2.5rem', background: isDarkMode ? 'rgba(0,0,0,0.2)' : '#f8fafc', borderBottom: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}` }}>
      <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 800 }}>Desglose de Opiniones</h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        {opinions.map((op, idx) => (
          <div key={idx} 
            onClick={() => navigate(`/feedback/detalle/${op.pasajes}`)}
            className="hover-card"
            style={{ 
            background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff', 
            padding: '1rem', 
            borderRadius: '0.75rem', 
            border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`, 
            display: 'flex', gap: '1rem', alignItems: 'flex-start',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}>
            <div style={{ 
              background: op.total_punt_web >= 4 ? '#10b981' : (op.total_punt_web >= 3 ? '#f59e0b' : '#f43f5e'), 
              color: '#fff', padding: '0.4rem 0.6rem', borderRadius: '0.5rem', fontWeight: 900, fontSize: '0.9rem' 
            }}>
              {op.total_punt_web}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                   {op.fecha_salida ? new Date(op.fecha_salida).toLocaleDateString('es-ES') : '-'}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Ticket: <span style={{ color: '#3b82f6', textDecoration: 'underline' }}>{op.pasajes}</span></div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                 {[
                   { label: 'Puntualidad', val: op.puntualidad },
                   { label: 'Servicio', val: op.servicio },
                   { label: 'Limpieza', val: op.limpieza },
                   { label: 'Calidad', val: op.calidad }
                 ].map(s => (
                    <div key={s.label} style={{ fontSize: '0.65rem', background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                      {s.label[0]}: {s.val}
                    </div>
                 ))}
              </div>
              {op.opinion && op.opinion.trim() !== '' ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontStyle: 'italic', fontWeight: 500, lineHeight: 1.4 }}>
                  "{op.opinion}"
                </div>
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', opacity: 0.7 }}>Sin comentario escrito</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const FeedbackConductores = () => {
  const { isDarkMode } = useTheme();
  const { 
    conductorAnalytics, loading, filters, updateFilters, catalogs 
  } = useFeedback();

  const [expandedConductor, setExpandedConductor] = React.useState(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 10;

  const toggleExpand = (label) => {
    setExpandedConductor(prev => prev === label ? null : label);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    updateFilters({ [name]: value });
  };

  const sortedAnalytics = useMemo(() => {
    if (!conductorAnalytics) return [];
    return [...conductorAnalytics].sort((a, b) => {
      // Primary: Score
      if (b.promedio !== a.promedio) {
        return b.promedio - a.promedio;
      }
      // Secondary: Samples (Reliability)
      return b.cantidad - a.cantidad;
    });
  }, [conductorAnalytics]);

  const top3 = sortedAnalytics.slice(0, 3);
  const ranking = sortedAnalytics.slice(3);

  // Filter ranking by search term
  const filteredRanking = useMemo(() => {
    return ranking.filter(cond => 
      cond.label.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [ranking, searchTerm]);

  // Paginate filtered ranking
  const paginatedRanking = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredRanking.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredRanking, currentPage]);

  const totalPages = Math.ceil(filteredRanking.length / itemsPerPage);

  // Reset page when search or date filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filters]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, currentPage + 2);
      if (start === 1) {
        end = maxVisible;
      } else if (end === totalPages) {
        start = totalPages - maxVisible + 1;
      }
      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  };

  const getRankStyle = (index) => {
    if (index === 0) return { color: '#fbbf24', grad: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', label: 'Líder en Excelencia' };
    if (index === 1) return { color: '#94a3b8', grad: 'linear-gradient(135deg, #94a3b8 0%, #475569 100%)', label: 'Desempeño Superior' };
    if (index === 2) return { color: '#b45309', grad: 'linear-gradient(135deg, #b45309 0%, #78350f 100%)', label: 'Altamente Calificado' };
    return { color: 'var(--text-secondary)', grad: 'var(--bg-secondary)', label: 'Conductor Certificado' };
  };

  const INPUT_STYLE = (isDarkMode) => ({
    background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
    borderRadius: '0.75rem',
    padding: '0.65rem 1rem',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontWeight: 600,
    outline: 'none',
    width: '100%',
    transition: 'all 0.2s ease',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  });

  return (
    <div style={{ 
      padding: '2.5rem', 
      minHeight: '100vh', 
      background: isDarkMode 
        ? 'radial-gradient(circle at bottom right, #1e1b4b 0%, #020617 100%)' 
        : 'var(--bg-secondary)',
      transition: 'all 0.5s ease'
    }}>
      
      {/* Header Section */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '3rem',
        flexWrap: 'wrap',
        gap: '2rem'
      }}>
        <div className="animate-in" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <Trophy size={60} style={{ color: '#fbbf24', filter: 'drop-shadow(0 0 8px rgba(251,191,36,0.45))', marginTop: '-0.25rem' }} />
          <div>
            <h1 style={{ color: 'var(--text-primary)', fontSize: '2.25rem', fontWeight: 900, margin: 0, letterSpacing: '-0.02em' }}>
              Análisis de Desempeño
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', margin: '0.4rem 0 0', fontWeight: 500 }}>
              Distribución estadística y ranking de la tripulación Narbus.
            </p>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="glass-card animate-in" style={{ 
          display: 'flex', 
          gap: '1.5rem', 
          padding: '1rem 1.5rem',
          alignItems: 'center',
          boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)'
        }}>
          <div 
            style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', cursor: 'pointer' }}
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              if (input) {
                try { input.showPicker(); } catch (err) {}
              }
            }}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer' }}>Desde</span>
            <div style={{ position: 'relative' }}>
              <input 
                type="date" 
                name="fecha_inicio" 
                value={filters.fecha_inicio} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '150px', paddingLeft: '2.5rem', cursor: 'pointer' }} 
              />
              <Calendar size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6', pointerEvents: 'none' }} />
            </div>
          </div>
          <div style={{ width: 1, height: 30, background: 'var(--border-color)' }}></div>
          <div 
            style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', cursor: 'pointer' }}
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              if (input) {
                try { input.showPicker(); } catch (err) {}
              }
            }}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer' }}>Hasta</span>
            <div style={{ position: 'relative' }}>
              <input 
                type="date" 
                name="fecha_fin" 
                value={filters.fecha_fin} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '150px', paddingLeft: '2.5rem', cursor: 'pointer' }} 
              />
              <Calendar size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6', pointerEvents: 'none' }} />
            </div>
          </div>
          <div style={{ width: 1, height: 30, background: 'var(--border-color)' }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Clasificación</span>
            <div style={{ position: 'relative' }}>
              <select 
                name="clasificacion" 
                value={filters.clasificacion} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '160px', paddingLeft: '2.5rem', appearance: 'none' }} 
              >
                <option value="">Todas</option>
                {catalogs?.clasificaciones?.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <Filter size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
            </div>
          </div>
        </div>
      </div>

      {/* TOP CONDUCTORES - PREMIUM PODIUM SECTION */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '3rem' }}>
        {loading ? (
          [1, 2, 3].map(i => <div key={i} className="premium-card animate-pulse" style={{ height: 200 }} />)
        ) : top3.map((cond, idx) => {
          const style = getRankStyle(idx);
          return (
            <div key={cond.label} onClick={() => toggleExpand(cond.label)} className="premium-card animate-slide-up" style={{ 
              padding: '2rem', 
              border: idx === 0 ? `1px solid ${style.color}40` : '1px solid var(--border-color)',
              background: expandedConductor === cond.label 
                ? (isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc') 
                : (idx === 0 ? (isDarkMode ? 'rgba(251,191,36,0.03)' : 'rgba(251,191,36,0.02)') : 'var(--card-bg)'),
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}>
              {idx === 0 && (
                <div style={{ 
                  position: 'absolute', top: 0, right: 0, 
                  padding: '0.6rem 1.25rem', background: style.grad, 
                  color: '#fff', fontWeight: 900, fontSize: '0.75rem', 
                  borderRadius: '0 0 0 1.25rem', zIndex: 1,
                  boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)'
                }}>
                  TOP PERFORMER
                </div>
              )}
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div style={{ position: 'relative' }}>
                  <div style={{ 
                    width: 72, 
                    height: 72, 
                    borderRadius: '1.5rem', 
                    background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    border: `2px solid ${style.color}`,
                    boxShadow: `0 8px 16px ${style.color}20`
                  }}>
                     <User size={36} style={{ color: style.color }} />
                  </div>
                  <div style={{ 
                    position: 'absolute', bottom: -12, left: '50%', transform: 'translateX(-50%)', 
                    background: style.grad, color: '#fff', 
                    width: 28, height: 28, borderRadius: '50%', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center', 
                    fontSize: '0.85rem', fontWeight: 900, 
                    boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                    border: '2px solid var(--card-bg)'
                  }}>
                     {idx + 1}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                   <p style={{ color: style.color, fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', margin: 0, letterSpacing: '0.1em' }}>{style.label}</p>
                   <h2 style={{ color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 900, margin: '0.4rem 0' }}>{cond.label}</h2>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', gap: '2px' }}>
                         {[1,2,3,4,5].map(s => (
                           <Star key={s} size={14} fill={s <= Math.round(cond.promedio) ? '#f59e0b' : 'none'} stroke={s <= Math.round(cond.promedio) ? '#f59e0b' : '#cbd5e1'} />
                         ))}
                      </div>
                      <span style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-primary)' }}>{Number(cond.promedio).toFixed(2)}</span>
                   </div>
                </div>
              </div>

              <div style={{ 
                marginTop: '2rem', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                paddingTop: '1.25rem', 
                borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}` 
              }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                       <Users size={16} style={{ color: '#3b82f6' }} />
                    </div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}><span style={{color: 'var(--text-primary)', fontWeight: 800}}>{cond.cantidad}</span> Opiniones</span>
                 </div>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981', fontWeight: 800, fontSize: '0.8rem' }}>
                    <ArrowUpRight size={16} />
                    CONSISTENTE
                 </div>
              </div>

              {expandedConductor === cond.label && (
                 <div style={{ margin: '1.5rem -2rem -2rem -2rem', borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}` }}>
                    <ConductorOpinions conductor={cond.label} isDarkMode={isDarkMode} dateFilters={filters} />
                 </div>
              )}
            </div>
          );
        })}
      </div>



      {/* RANKING LIST TABLE - FULL WIDTH */}
      <div className="premium-card animate-slide-up" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2rem' }}>
           <div>
             <h3 style={{ color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Escalafón General</h3>
             <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0' }}>Detalle completo de evaluaciones por conductor</p>
           </div>
           <div style={{ position: 'relative' }}>
              <input 
                type="text" 
                placeholder="Buscar conductor..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: '1rem', 
                  padding: '0.65rem 1rem 0.65rem 2.75rem', 
                  fontSize: '0.85rem', 
                  color: 'var(--text-primary)', 
                  outline: 'none', 
                  width: 320,
                  fontWeight: 600,
                  transition: 'all 0.3s ease'
                }} 
                className="ghost-border"
              />
              <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
           </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr style={{ background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#fcfcfd' }}>
                 <th style={{ textAlign: 'left', padding: '1.25rem 2.5rem', fontSize: '0.7rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Rango</th>
                 <th style={{ textAlign: 'left', padding: '1.25rem 1rem', fontSize: '0.7rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Identificación</th>
                 <th style={{ textAlign: 'center', padding: '1.25rem 1rem', fontSize: '0.7rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Desempeño</th>
                 <th style={{ textAlign: 'center', padding: '1.25rem 1rem', fontSize: '0.7rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Confiabilidad (Muestras)</th>

              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1,2,3,4,5,6,7,8].map(i => <tr key={i}><td colSpan="4" style={{ padding: '1.5rem' }}><div className="animate-pulse" style={{ height: 40, background: 'rgba(255,255,255,0.05)', borderRadius: 10 }} /></td></tr>)
              ) : paginatedRanking.map((cond, i) => {
                const rankNumber = (currentPage - 1) * itemsPerPage + i + 4;
                return (
                  <React.Fragment key={cond.label}>
                  <tr onClick={() => toggleExpand(cond.label)} style={{ 
                    borderBottom: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`, 
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                    background: expandedConductor === cond.label ? (isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc') : 'transparent'
                  }} className="hover-row">
                    <td style={{ padding: '1.25rem 2.5rem', fontSize: '1rem', fontWeight: 900, color: 'var(--text-secondary)' }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ color: rankNumber <= 10 ? '#3b82f6' : 'var(--text-secondary)', opacity: 0.8 }}>#{rankNumber}</span>
                          {rankNumber <= 10 && <Medal size={14} color="#3b82f6" />}
                       </div>
                    </td>
                    <td style={{ padding: '1.25rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ 
                          width: 44, 
                          height: 44, 
                          borderRadius: '1rem', 
                          background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f1f5f9', 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          border: '1px solid var(--border-color)',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
                        }}>
                           <User size={22} style={{ color: 'var(--brand-secondary)' }} />
                        </div>
                        <div>
                          <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', display: 'block' }}>{cond.label}</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Tripulación Oficial</span>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'center' }}>
                      <div style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '0.6rem', 
                        background: cond.promedio > 4.5 ? 'rgba(16,185,129,0.1)' : cond.promedio > 4.0 ? 'rgba(59,130,246,0.1)' : 'rgba(245,158,11,0.1)', 
                        color: cond.promedio > 4.5 ? '#10b981' : cond.promedio > 4.0 ? '#3b82f6' : '#f59e0b', 
                        padding: '0.5rem 1.25rem', 
                        borderRadius: '2rem', 
                        fontSize: '1.1rem', 
                        fontWeight: 900,
                        border: `1px solid currentColor`,
                        borderOpacity: 0.2
                      }}>
                         {Number(cond.promedio).toFixed(2)}
                         <Star size={16} fill="currentColor" stroke="none" />
                      </div>
                    </td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
                        <span style={{ fontSize: '1rem', color: 'var(--text-primary)', fontWeight: 800 }}>{cond.cantidad}</span>
                        <div style={{ width: 80, height: 4, background: 'var(--border-color)', borderRadius: 10, overflow: 'hidden' }}>
                          <div style={{ 
                            width: `${Math.min((cond.cantidad / 50) * 100, 100)}%`, 
                            height: '100%', 
                            background: 'var(--brand-secondary)',
                            opacity: 0.6
                          }} />
                        </div>
                      </div>
                    </td>
                  </tr>
                  {expandedConductor === cond.label && (
                    <tr>
                      <td colSpan="4" style={{ padding: 0 }}>
                        <ConductorOpinions conductor={cond.label} isDarkMode={isDarkMode} dateFilters={filters} />
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                );
              })}
              {!loading && paginatedRanking.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    No se encontraron conductores con ese nombre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            padding: '1.5rem 2rem', 
            borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`,
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Mostrando <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{(currentPage - 1) * itemsPerPage + 1}</span> a{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>
                {Math.min(currentPage * itemsPerPage, filteredRanking.length)}
              </span>{' '}
              de <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{filteredRanking.length}</span> conductores
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button 
                disabled={currentPage === 1}
                onClick={(e) => { e.stopPropagation(); setCurrentPage(prev => Math.max(prev - 1, 1)); }}
                style={{
                  background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: currentPage === 1 ? 'var(--text-secondary)' : 'var(--text-primary)',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                }}
                className="hover-card"
              >
                Anterior
              </button>
              
              {getPageNumbers().map(pageNum => (
                <button
                  key={pageNum}
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(pageNum); }}
                  style={{
                    background: currentPage === pageNum 
                      ? '#3b82f6' 
                      : (isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff'),
                    border: currentPage === pageNum 
                      ? '1px solid #3b82f6' 
                      : '1px solid var(--border-color)',
                    borderRadius: '0.75rem',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    color: currentPage === pageNum ? '#fff' : 'var(--text-primary)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  className={currentPage !== pageNum ? "hover-card" : ""}
                >
                  {pageNum}
                </button>
              ))}

              <button 
                disabled={currentPage === totalPages}
                onClick={(e) => { e.stopPropagation(); setCurrentPage(prev => Math.min(prev + 1, totalPages)); }}
                style={{
                  background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: currentPage === totalPages ? 'var(--text-secondary)' : 'var(--text-primary)',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                }}
                className="hover-card"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackConductores;
