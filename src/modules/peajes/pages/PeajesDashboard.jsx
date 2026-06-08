import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, Calendar, CreditCard, Activity, MapPin, Bus
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Legend, Cell, LabelList
} from 'recharts';
import { useTheme } from '../../../context/ThemeContext';
import { getPeajesStats } from '../services/peajesService';
import PeajesFilter from '../components/PeajesFilter';
import PageTitle from '../../../components/ui/PageTitle';

const StatCard = ({ icon: Icon, label, value, color, loading, subText }) => (
  <div className="premium-card animate-slide-up" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ 
        width: 48, 
        height: 48, 
        borderRadius: '1rem', 
        background: `${color}15`, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        border: `1px solid ${color}30`
      }}>
        <Icon size={24} style={{ color }} />
      </div>
    </div>
    <div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>{label}</p>
      {loading ? (
        <div style={{ height: 36, width: '60%', borderRadius: 8, background: 'var(--border-color)', animation: 'pulse-soft 2s infinite ease-in-out', marginTop: '0.5rem' }} />
      ) : (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.25rem' }}>
          <span style={{ color: 'var(--text-primary)', fontSize: '1.75rem', fontWeight: 800 }}>{value}</span>
        </div>
      )}
    </div>
    {subText && (
      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
        {subText}
      </div>
    )}
  </div>
);

const PeajesDashboard = () => {
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [empresas, setEmpresas] = useState([]);
  const [selectedEmpresa, setSelectedEmpresa] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState('');
  const [stats, setStats] = useState(null);
  const empresaIdsPorNombre = {
    'transportes sta.andrea': 1,
    'igi s.a.': 2,
    'nar bus .s.a.': 3,
    'transportes san alfredo ltda.': 4
  };

  const buildEmpresasFromStats = (statsData) => {
    if (!statsData?.gasto_por_empresa) return [];

    return statsData.gasto_por_empresa
      .map(item => ({
        id: empresaIdsPorNombre[String(item.empresa || '').trim().toLowerCase()],
        nombre: item.empresa
      }))
      .filter(empresa => empresa.id && empresa.nombre);
  };

  useEffect(() => {
    const fetchEmpresasConDatos = async () => {
      try {
        const params = {
          anio: selectedYear || undefined,
          mes: selectedMonth || undefined
        };
        const statsSinEmpresa = await getPeajesStats(params);
        const empresasConDatos = buildEmpresasFromStats(statsSinEmpresa);
        setEmpresas(empresasConDatos);

        if (selectedEmpresa && !empresasConDatos.some(empresa => String(empresa.id) === String(selectedEmpresa))) {
          setSelectedEmpresa('');
        }
      } catch (error) {
        console.error('Error fetching peajes empresas desde stats:', error);
        setEmpresas([]);
      }
    };

    fetchEmpresasConDatos();
  }, [selectedYear, selectedMonth, selectedEmpresa]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const params = {
          anio: selectedYear || undefined,
          mes: selectedMonth || undefined,
          empresa_id: selectedEmpresa || undefined
        };
        const res = await getPeajesStats(params);
        setStats(res);
      } catch (error) {
        console.error('Error fetching peajes stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedEmpresa, selectedYear, selectedMonth]);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(val);
  };

  const getMonthName = (monthNum) => {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return months[monthNum - 1];
  };

  const monthlyData = useMemo(() => {
    if (!stats?.gasto_por_mes) return [];
    return stats.gasto_por_mes.map(item => ({
      name: getMonthName(item.mes),
      monto: item.monto,
      fullMonth: `${getMonthName(item.mes)} ${item.anio}`
    }));
  }, [stats]);

  const monthlyCompanyData = useMemo(() => {
    if (!stats?.gasto_por_mes_empresa) return { data: [], empresas: [] };
    
    // Group by month
    const groups = {};
    const empresaNames = new Set();
    
    stats.gasto_por_mes_empresa.forEach(item => {
      const key = `${getMonthName(item.mes)} ${item.anio}`;
      if (!groups[key]) groups[key] = { name: key };
      groups[key][item.empresa] = item.monto;
      empresaNames.add(item.empresa);
    });
    
    return {
      data: Object.values(groups),
      empresas: Array.from(empresaNames)
    };
  }, [stats]);

  const COMPANY_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

  return (
    <div style={{ 
      padding: '2.5rem', 
      minHeight: '100vh', 
      background: isDarkMode 
        ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' 
        : 'var(--bg-secondary)', 
      transition: 'all 0.5s ease' 
    }}>
      <div style={{ marginBottom: '3rem' }}>
        <PageTitle icon={CreditCard} title="Gastos en Peajes" subtitle="Análisis de costos operativos por peajes y concesionarias." color="#3b82f6" />
      </div>

      <PeajesFilter 
        empresas={empresas}
        selectedEmpresa={selectedEmpresa}
        onEmpresaChange={setSelectedEmpresa}
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
      />

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <StatCard 
          icon={CreditCard} 
          label="Gastos Totales" 
          value={formatCurrency(stats?.total_gastos || 0)} 
          color="#3b82f6" 
          loading={loading} 
        />
        <StatCard 
          icon={Activity} 
          label="Promedio Gasto Mensual" 
          value={formatCurrency(stats?.promedio_mensual || 0)} 
          color="#10b981" 
          loading={loading} 
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        {/* Monthly Bar Chart */}
        <div className="premium-card" style={{ gridColumn: 'span 6', padding: '2rem' }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={18} style={{ color: '#3b82f6' }} />
            Gasto mensual en peajes
          </h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <defs>
                  <linearGradient id="activeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.15} />
                  </linearGradient>
                  <linearGradient id="inactiveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.08} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} />
                <XAxis dataKey="name" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 700}} />
                <YAxis axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 700}} />
                <Tooltip 
                  contentStyle={{
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    borderRadius: 12,
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                    fontSize: '0.85rem'
                  }}
                  itemStyle={{ color: isDarkMode ? '#f8fafc' : '#1e293b' }}
                  labelStyle={{ color: isDarkMode ? '#94a3b8' : '#475569', fontWeight: 'bold' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Bar dataKey="monto" radius={[8, 8, 0, 0]} barSize={50}>
                    {monthlyData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={index === monthlyData.length - 1 ? 'url(#activeGrad)' : 'url(#inactiveGrad)'} 
                          stroke="#3b82f6"
                          strokeWidth={1}
                        />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grouped Bar Chart by Company */}
        <div className="premium-card" style={{ gridColumn: 'span 6', padding: '2rem' }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building2 size={18} style={{ color: '#10b981' }} />
            Gasto mensual por empresa
          </h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCompanyData.data}>
                <defs>
                  <linearGradient id="colorCompany_0" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.15} />
                  </linearGradient>
                  <linearGradient id="colorCompany_1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.15} />
                  </linearGradient>
                  <linearGradient id="colorCompany_2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.15} />
                  </linearGradient>
                  <linearGradient id="colorCompany_3" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.15} />
                  </linearGradient>
                  <linearGradient id="colorCompany_4" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.15} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} />
                <XAxis dataKey="name" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 700}} />
                <YAxis axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 700}} />
                <Tooltip 
                  contentStyle={{
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    borderRadius: 12,
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                    fontSize: '0.85rem'
                  }}
                  itemStyle={{ color: isDarkMode ? '#f8fafc' : '#1e293b' }}
                  labelStyle={{ color: isDarkMode ? '#94a3b8' : '#475569', fontWeight: 'bold' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend iconType="circle" />
                {monthlyCompanyData.empresas.map((emp, idx) => (
                  <Bar 
                    key={emp} 
                    dataKey={emp} 
                    fill={`url(#colorCompany_${idx % COMPANY_COLORS.length})`} 
                    stroke={COMPANY_COLORS[idx % COMPANY_COLORS.length]}
                    strokeWidth={1}
                    radius={[8, 8, 0, 0]} 
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 10 Peajes */}
        <div className="premium-card" style={{ gridColumn: 'span 6', padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={18} style={{ color: '#f59e0b' }} />
              Top 10 Peajes con mayor gasto
            </h3>
          </div>
          <div style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.top_peajes} layout="vertical" margin={{ left: 30, right: 50 }}>
                <defs>
                  <linearGradient id="colorTopPeajes" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="peaje" 
                  type="category" 
                  axisLine={{ stroke: '#475569', strokeWidth: 1 }} 
                  tickLine={false} 
                  tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10, fontWeight: 700}}
                  width={120}
                />
                <Tooltip 
                  contentStyle={{
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    borderRadius: 12,
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                    fontSize: '0.85rem'
                  }}
                  itemStyle={{ color: isDarkMode ? '#f8fafc' : '#1e293b' }}
                  labelStyle={{ color: isDarkMode ? '#94a3b8' : '#475569', fontWeight: 'bold' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Bar dataKey="monto" fill="url(#colorTopPeajes)" stroke="#f59e0b" strokeWidth={1} radius={[0, 6, 6, 0]} barSize={20}>
                  <LabelList 
                    dataKey="monto" 
                    position="right" 
                    formatter={(val) => formatCurrency(val)} 
                    style={{ fontSize: 10, fill: isDarkMode ? '#cbd5e1' : '#475569', fontWeight: 700 }} 
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 10 Buses */}
        <div className="premium-card" style={{ gridColumn: 'span 6', padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bus size={18} style={{ color: '#8b5cf6' }} />
              Top 10 Unidades (Gastos en Peaje)
            </h3>
          </div>
          <div style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.top_buses} layout="vertical" margin={{ left: 30, right: 50 }}>
                <defs>
                  <linearGradient id="colorTopBuses" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="n_bus" 
                  type="category" 
                  axisLine={{ stroke: '#475569', strokeWidth: 1 }} 
                  tickLine={false} 
                  tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 700}}
                  width={60}
                  tickFormatter={(val) => `Bus ${val}`}
                />
                <Tooltip 
                  contentStyle={{
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    borderRadius: 12,
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                    fontSize: '0.85rem'
                  }}
                  itemStyle={{ color: isDarkMode ? '#f8fafc' : '#1e293b' }}
                  labelStyle={{ color: isDarkMode ? '#94a3b8' : '#475569', fontWeight: 'bold' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Bar dataKey="monto" fill="url(#colorTopBuses)" stroke="#8b5cf6" strokeWidth={1} radius={[0, 6, 6, 0]} barSize={20}>
                  <LabelList 
                    dataKey="monto" 
                    position="right" 
                    formatter={(val) => formatCurrency(val)} 
                    style={{ fontSize: 10, fill: isDarkMode ? '#cbd5e1' : '#475569', fontWeight: 700 }} 
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      <style>{`
        .premium-card {
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.5)' : '#ffffff'};
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'var(--border-color)'};
          border-radius: 1.5rem;
          backdrop-filter: blur(20px);
          box-shadow: ${isDarkMode ? '0 10px 30px rgba(0,0,0,0.2)' : '0 10px 30px rgba(0,0,0,0.03)'};
          transition: all 0.3s ease;
        }
        .premium-card:hover {
          transform: translateY(-5px);
          border-color: ${isDarkMode ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.2)'};
        }
        .glass-card {
          background: ${isDarkMode ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)'};
          backdrop-filter: blur(10px);
          border-radius: 1.25rem;
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'var(--border-color)'};
        }
        @keyframes pulse-soft {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .animate-slide-up {
          animation: slideUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default PeajesDashboard;
