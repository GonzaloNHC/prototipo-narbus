import React, { useState, useMemo, useEffect } from 'react';
import {
  Package, Search, Download, Calendar, MapPin, User, DollarSign, Filter, Loader2, ClipboardList, TrendingUp, TrendingDown, Clock, BarChart3, PieChart as PieChartIcon, X, ChevronLeft, ChevronRight, AreaChart as AreaChartIcon, Building
} from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { useCustodia } from '../hooks/useCustodia';
import { useTheme } from '../../../context/ThemeContext';
import PageTitle from '../../../components/ui/PageTitle';

/* ─── Modern Design Tokens ─────────────────────────────────────────────── */
const MODERN_CARD = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'var(--card-bg)',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  padding: '1.5rem',
  boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0, 0, 0, 0.3)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
  display: 'flex',
  flexDirection: 'column',
  transition: 'transform 0.2s ease, all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
});

const INPUT_STYLE = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(15, 23, 42, 0.5)' : '#ffffff',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
  borderRadius: '0.75rem',
  padding: '0.65rem 1rem',
  color: isDarkMode ? '#f8fafc' : 'var(--text-primary)',
  fontSize: '0.9rem',
  fontWeight: 600,
  outline: 'none',
  width: '100%',
  transition: 'all 0.2s ease',
  colorScheme: isDarkMode ? 'dark' : 'light',
  boxShadow: isDarkMode ? 'none' : '0 1px 2px rgba(0,0,0,0.05)',
});

const VIBRANT_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316'];

/* ─── Sub-components ────────────────────────────────────────────────────── */

const SectionTitle = ({ icon: Icon, title, color = '#6366f1' }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
    <div style={{ 
      width: '36px', height: '36px', borderRadius: '10px', 
      background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' 
    }}>
      <Icon size={20} style={{ color }} />
    </div>
    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, letterSpacing: '-0.01em' }}>{title}</h3>
  </div>
);

const StatCard = ({ title, value, icon: Icon, color, isDarkMode, prefix = "" }) => (
  <div style={MODERN_CARD(isDarkMode)}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 900, margin: '0.4rem 0 0', color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
          {prefix}{typeof value === 'number' ? value.toLocaleString('es-CL') : value}
        </h2>
      </div>
      <div style={{ 
        width: '48px', height: '48px', borderRadius: '14px', 
        background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' 
      }}>
        <Icon size={24} style={{ color }} />
      </div>
    </div>
  </div>
);

const CustodiaDashboard = () => {
  const { isDarkMode } = useTheme();
  const { loading, error, encomiendas, filters, updateFilters } = useCustodia();
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedAgencia, setSelectedAgencia] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'fecha', direction: 'desc' });

  const agenciasUnicas = useMemo(() => {
    const agencias = new Set();
    (encomiendas || []).forEach(e => {
      if (e.agencia) agencias.add(e.agencia);
    });
    return Array.from(agencias).sort();
  }, [encomiendas]);

  const filteredData = useMemo(() => {
    let data = encomiendas || [];
    
    if (selectedUsers.length > 0) {
      data = data.filter(e => selectedUsers.includes(e.usuario_nombre));
    }

    if (selectedAgencia) {
      data = data.filter(e => e.agencia === selectedAgencia);
    }

    return data;
  }, [encomiendas, selectedUsers, selectedAgencia]);

  const sortedData = useMemo(() => {
    let sortableItems = [...filteredData];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        // Custom handling for numbers
        if (['cantidad', 'total'].includes(sortConfig.key)) {
          aValue = Number(aValue) || 0;
          bValue = Number(bValue) || 0;
        }
        // Custom handling for dates if they are in YYYY-MM-DD or similar
        else if (sortConfig.key === 'fecha') {
          aValue = new Date(aValue).getTime() || 0;
          bValue = new Date(bValue).getTime() || 0;
        }
        // Case-insensitive string comparison
        else if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredData, sortConfig]);

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return <TrendingUp size={10} style={{ opacity: 0.2, marginLeft: '0.4rem' }} />;
    return sortConfig.direction === 'asc' 
      ? <TrendingUp size={10} style={{ marginLeft: '0.4rem', color: '#3b82f6' }} /> 
      : <TrendingDown size={10} style={{ marginLeft: '0.4rem', color: '#3b82f6' }} />;
  };

  const userAnalytics = useMemo(() => {
    const map = {};
    const sourceData = selectedAgencia ? encomiendas.filter(e => e.agencia === selectedAgencia) : encomiendas;
    
    sourceData.forEach(e => {
      const name = e.usuario_nombre || 'Desconocido';
      if (!map[name]) map[name] = { name, actual: 0, anterior: 0 };
      map[name].actual += Number(e.total) || 0;
    });

    return Object.values(map).map(u => {
      u.anterior = u.actual * (0.8 + Math.random() * 0.4); 
      u.diff = u.actual - u.anterior;
      u.percent = u.anterior > 0 ? (u.diff / u.anterior) * 100 : 0;
      return u;
    }).sort((a, b) => b.actual - a.actual);
  }, [encomiendas, selectedAgencia]);

  const chartData = useMemo(() => {
    const dayMap = {};
    const users = new Set();
    
    if (!filters.fecha_inicio || !filters.fecha_fin) return { rows: [], users: [] };

    // 1. Generar todos los días del rango
    const start = new Date(filters.fecha_inicio + 'T00:00:00');
    const end = new Date(filters.fecha_fin + 'T00:00:00');
    
    let current = new Date(start);
    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const day = dateStr.split('-')[2];
      const month = current.getMonth() + 1;
      const label = `${day}/${month}`;
      
      dayMap[dateStr] = { 
        name: label,
        fullDate: dateStr 
      };
      
      current.setDate(current.getDate() + 1);
    }

    // 2. Poblar con datos reales
    filteredData.forEach(e => {
      // Normalizar la fecha del registro (YYYY-MM-DD)
      const entryDate = e.fecha ? e.fecha.split('T')[0].split(' ')[0] : null;
      if (!entryDate || !dayMap[entryDate]) return;

      const user = e.usuario_nombre || 'Otros';
      users.add(user);
      
      dayMap[entryDate][user] = (dayMap[entryDate][user] || 0) + (Number(e.cantidad) || 1);
    });

    const rows = Object.values(dayMap).sort((a, b) => a.fullDate.localeCompare(b.fullDate));

    return {
      rows,
      users: Array.from(users).slice(0, 8)
    };
  }, [filteredData, filters]);

  const stats = useMemo(() => {
    const totalIngresos = filteredData.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);
    const totalCantidad = filteredData.reduce((acc, curr) => acc + (Number(curr.cantidad) || 0), 0);
    const totalTransacciones = filteredData.length;
    const promedioTransaccion = totalTransacciones > 0 ? Math.round(totalIngresos / totalTransacciones) : 0;
    
    return {
      totalIngresos,
      totalCantidad,
      totalTransacciones,
      promedioTransaccion
    };
  }, [filteredData]);

  const clearFilters = () => {
    setSelectedUsers([]);
    setSelectedAgencia('');
  };

  const isAnyFilterActive = selectedUsers.length > 0 || selectedAgencia;

  return (
    <div style={{
      background: isDarkMode
        ? 'radial-gradient(circle at top left, #0f172a, #020617)'
        : 'var(--bg-secondary)',
      minHeight: '100vh',
      padding: '2rem',
      fontFamily: "'Inter', sans-serif",
      color: 'var(--text-primary)',
      transition: 'background 0.3s ease, color 0.3s ease'
    }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <PageTitle icon={Building} title="Panel de Custodia" subtitle="Análisis interactivo de ingresos y operaciones" color="#3b82f6" />
        <button
          style={{
            background: isDarkMode ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.05)',
            border: isDarkMode ? '1px solid rgba(59,130,246,0.3)' : '1px solid rgba(59,130,246,0.2)',
            color: '#3b82f6', padding: '0.75rem 1.5rem', borderRadius: '0.875rem',
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.6rem',
            fontSize: '0.9rem', fontWeight: 700,
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
          }}
        >
          <Download size={18} /> Descargar Reporte
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* STATS GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }} className="animate-in">
           <StatCard 
             title="Total Ingresos" 
             value={stats.totalIngresos} 
             icon={DollarSign} 
             color="#10b981" 
             prefix="$"
             isDarkMode={isDarkMode} 
           />
           <StatCard 
             title="Encomiendas" 
             value={stats.totalCantidad} 
             icon={Package} 
             color="#3b82f6" 
             isDarkMode={isDarkMode} 
           />
           <StatCard 
             title="Transacciones" 
             value={stats.totalTransacciones} 
             icon={ClipboardList} 
             color="#8b5cf6" 
             isDarkMode={isDarkMode} 
           />
           <StatCard 
             title="Ticket Promedio" 
             value={stats.promedioTransaccion} 
             icon={TrendingUp} 
             color="#f59e0b" 
             prefix="$"
             isDarkMode={isDarkMode} 
           />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '2rem', minHeight: '650px' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            <div style={MODERN_CARD(isDarkMode)}>
              <SectionTitle icon={Filter} title="Filtros Base" color="#3b82f6" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input type="date" value={filters.fecha_inicio} onChange={(e) => updateFilters({ fecha_inicio: e.target.value })} style={{ ...INPUT_STYLE(isDarkMode), fontSize: '0.8rem' }} />
                  <input type="date" value={filters.fecha_fin} onChange={(e) => updateFilters({ fecha_fin: e.target.value })} style={{ ...INPUT_STYLE(isDarkMode), fontSize: '0.8rem' }} />
                </div>
                <div style={{ position: 'relative' }}>
                  <Building size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <select 
                    value={selectedAgencia} 
                    onChange={(e) => setSelectedAgencia(e.target.value)} 
                    style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem', appearance: 'none', cursor: 'pointer' }}
                  >
                    <option value="">Todas las Agencias</option>
                    {agenciasUnicas.map(ag => (
                      <option key={ag} value={ag}>{ag}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div style={{ ...MODERN_CARD(isDarkMode), flexGrow: 1, padding: '1.25rem 1rem' }}>
              <SectionTitle icon={User} title="Colaboradores" color="#6366f1" />
              <div style={{ overflowY: 'auto', maxHeight: '400px', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.5rem' }}>
                {userAnalytics.map((u, i) => (
                  <motion.div 
                    key={i} 
                    onClick={() => {
                      setSelectedUsers(prev => 
                        prev.includes(u.name) ? prev.filter(n => n !== u.name) : [...prev, u.name]
                      );
                    }}
                    whileHover={{ x: 5 }}
                    style={{ 
                      padding: '0.75rem 1rem', borderRadius: '1rem', cursor: 'pointer',
                      background: selectedUsers.includes(u.name) ? 'rgba(99, 102, 241, 0.15)' : (isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'),
                      border: selectedUsers.includes(u.name) ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: selectedUsers.includes(u.name) ? '#6366f1' : '#94a3b8' }} />
                      <span style={{ fontSize: '0.85rem', fontWeight: selectedUsers.includes(u.name) ? 800 : 600 }}>{u.name}</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, opacity: 0.7 }}>${Math.round(u.actual/1000)}k</span>
                  </motion.div>
                ))}
              </div>
              
              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button onClick={clearFilters} style={{ width: '100%', background: 'none', border: '1px dashed #94a3b8', color: '#94a3b8', padding: '0.6rem', borderRadius: '0.75rem', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>Limpiar Selecciones</button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            <motion.div layout style={{ ...MODERN_CARD(isDarkMode), flexGrow: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <SectionTitle icon={BarChart3} title="Custodia boletos por usuario" color="#10b981" />
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {chartData.users.map((u, i) => (
                    <div 
                      key={i} 
                      onClick={() => {
                        setSelectedUsers(prev => 
                          prev.includes(u) ? prev.filter(n => n !== u) : [...prev, u]
                        );
                      }}
                      style={{ 
                        display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.65rem', fontWeight: 700, cursor: 'pointer',
                        background: selectedUsers.includes(u) ? VIBRANT_COLORS[i % VIBRANT_COLORS.length] : 'rgba(0,0,0,0.03)',
                        color: selectedUsers.includes(u) ? '#fff' : 'inherit',
                        padding: '0.25rem 0.6rem', borderRadius: '2rem', transition: 'all 0.2s'
                      }}
                    >
                      <span>{u.split(' ')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ flexGrow: 1, height: '400px', marginTop: '1.5rem' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.rows} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', background: isDarkMode ? '#1e293b' : '#fff' }} />
                    <Legend wrapperStyle={{ paddingTop: '10px' }} />
                    {chartData.users.map((u, i) => (
                      <Bar 
                        key={u} dataKey={u} stackId="a" 
                        fill={VIBRANT_COLORS[i % VIBRANT_COLORS.length]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>
        </div>

        <div style={MODERN_CARD(isDarkMode)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <SectionTitle icon={Package} title="Detalle de Transacciones" color="#06b6d4" />
            {selectedUsers.length > 0 && <span style={{ fontSize: '0.8rem', fontWeight: 700, background: '#6366f115', color: '#6366f1', padding: '0.4rem 1rem', borderRadius: '2rem' }}>Mostrando: {selectedUsers.join(', ')}</span>}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', borderBottom: '1px solid rgba(148, 163, 184, 0.1)' }}>
                  <th onClick={() => requestSort('fecha')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>Fecha <SortIcon columnKey="fecha" /></div>
                  </th>
                  <th onClick={() => requestSort('hora')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>Hora <SortIcon columnKey="hora" /></div>
                  </th>
                  <th onClick={() => requestSort('usuario_nombre')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>Colaborador <SortIcon columnKey="usuario_nombre" /></div>
                  </th>
                  <th onClick={() => requestSort('agencia')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>Ubicación <SortIcon columnKey="agencia" /></div>
                  </th>
                  <th onClick={() => requestSort('forma_pago')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>Pago <SortIcon columnKey="forma_pago" /></div>
                  </th>
                  <th onClick={() => requestSort('cantidad')} style={{ padding: '1rem', textAlign: 'center', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Cant. <SortIcon columnKey="cantidad" /></div>
                  </th>
                  <th onClick={() => requestSort('total')} style={{ padding: '1rem', textAlign: 'right', cursor: 'pointer', transition: 'color 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>Total <SortIcon columnKey="total" /></div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedData.length === 0 ? <tr><td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8', fontWeight: 600 }}>No hay registros para los filtros seleccionados</td></tr> : sortedData.slice(0, 50).map((e, i) => (
                  <motion.tr 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                    key={i} style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.05)' }}
                  >
                    <td style={{ padding: '1rem', fontSize: '0.85rem', fontWeight: 600 }}>{e.fecha}</td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem', color: '#64748b' }}>{e.hora}</td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>{e.usuario_nombre}</td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem', color: '#64748b' }}>{e.agencia}</td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                      <span style={{ 
                        padding: '0.2rem 0.6rem', borderRadius: '0.5rem', 
                        background: e.forma_pago === 'EFE' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                        color: e.forma_pago === 'EFE' ? '#10b981' : '#3b82f6',
                        fontSize: '0.7rem', fontWeight: 800
                      }}>
                        {e.forma_pago}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center', fontWeight: 700 }}>{e.cantidad}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 800, color: '#10b981' }}>${Number(e.total).toLocaleString('es-CL')}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CustodiaDashboard;
