import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, Calendar, CreditCard, Activity, MapPin, Bus, Upload, Loader2, FileSpreadsheet
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Legend, Cell, LabelList
} from 'recharts';
import { useTheme } from '../../../context/ThemeContext';
import { getPeajesStats, uploadTagPeajes, getPeajesRegistros } from '../services/peajesService';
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
  
  // Concesionaria States
  const [concesionarias, setConcesionarias] = useState([]);
  const [selectedConcesionaria, setSelectedConcesionaria] = useState('');

  // Detailed Transits States
  const [registros, setRegistros] = useState([]);
  const [registrosLoading, setRegistrosLoading] = useState(false);
  const [registrosPage, setRegistrosPage] = useState(1);
  const registrosLimit = 15;

  // Upload States
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
        setSelectedFile(file);
        setUploadError('');
        setUploadResult(null);
      } else {
        setSelectedFile(null);
        setUploadError('Por favor selecciona un archivo Excel (.xlsx, .xls) o CSV (.csv)');
      }
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadError('');
    setUploadResult(null);
    try {
      const result = await uploadTagPeajes(selectedFile);
      setUploadResult(result);
      
      // Reload stats to reflect the new data
      const params = {
        anio: selectedYear || undefined,
        mes: selectedMonth || undefined,
        empresa_id: selectedEmpresa || undefined
      };
      const res = await getPeajesStats(params);
      setStats(res);
    } catch (err) {
      console.error(err);
      setUploadError(err.response?.data?.detail || 'Error al subir y procesar el archivo.');
    } finally {
      setUploading(false);
    }
  };

  const handleCloseModal = () => {
    setIsUploadModalOpen(false);
    setSelectedFile(null);
    setUploadResult(null);
    setUploadError('');
  };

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
    // When time or company filters change, reset concessionaire selection and clear list
    setSelectedConcesionaria('');
    setConcesionarias([]);
  }, [selectedYear, selectedMonth, selectedEmpresa]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const params = {
          anio: selectedYear || undefined,
          mes: selectedMonth || undefined,
          empresa_id: selectedEmpresa || undefined,
          concesionaria: selectedConcesionaria || undefined
        };
        const res = await getPeajesStats(params);
        setStats(res);

        // Dynamically extract concessionaires with data when no concession filter is active
        if (!selectedConcesionaria && res?.gasto_por_concesionaria) {
          const list = res.gasto_por_concesionaria
            .map(item => item.concesionaria)
            .filter(Boolean);
          setConcesionarias(list);
        }
      } catch (error) {
        console.error('Error fetching peajes stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedEmpresa, selectedYear, selectedMonth, selectedConcesionaria]);

  useEffect(() => {
    setRegistrosPage(1);
  }, [selectedEmpresa, selectedYear, selectedMonth, selectedConcesionaria]);

  useEffect(() => {
    const fetchRegistros = async () => {
      setRegistrosLoading(true);
      try {
        const params = {
          anio: selectedYear || undefined,
          mes: selectedMonth || undefined,
          empresa_id: selectedEmpresa || undefined,
          concesionaria: selectedConcesionaria || undefined,
          skip: (registrosPage - 1) * registrosLimit,
          limit: registrosLimit
        };
        const data = await getPeajesRegistros(params);
        setRegistros(data || []);
      } catch (error) {
        console.error('Error fetching peajes registros:', error);
        setRegistros([]);
      } finally {
        setRegistrosLoading(false);
      }
    };
    fetchRegistros();
  }, [selectedEmpresa, selectedYear, selectedMonth, selectedConcesionaria, registrosPage]);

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem', flexWrap: 'wrap', gap: '1rem' }}>
        <PageTitle icon={CreditCard} title="Gastos en Peajes" subtitle="Análisis de costos operativos por peajes y concesionarias." color="#3b82f6" />
        
        <button
          onClick={() => setIsUploadModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.5rem',
            background: '#3b82f6',
            color: '#ffffff',
            borderRadius: '1rem',
            border: 'none',
            fontSize: '0.85rem',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)',
            transition: 'all 0.2s ease-in-out'
          }}
          onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
          onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
        >
          <Upload size={16} />
          Subir Detalle Tag
        </button>
      </div>

      <PeajesFilter 
        empresas={empresas}
        selectedEmpresa={selectedEmpresa}
        onEmpresaChange={setSelectedEmpresa}
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        concesionarias={concesionarias}
        selectedConcesionaria={selectedConcesionaria}
        onConcesionariaChange={setSelectedConcesionaria}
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

        {/* Gasto por Concesionaria */}
        <div className="premium-card" style={{ gridColumn: 'span 12', padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building2 size={18} style={{ color: '#10b981' }} />
              Distribución de gastos por Concesionaria / Autopista
            </h3>
          </div>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.gasto_por_concesionaria} layout="vertical" margin={{ left: 50, right: 80 }}>
                <defs>
                  <linearGradient id="colorConcesionarias" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="concesionaria" 
                  type="category" 
                  axisLine={{ stroke: '#475569', strokeWidth: 1 }} 
                  tickLine={false} 
                  tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 700}}
                  width={150}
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
                <Bar dataKey="monto" fill="url(#colorConcesionarias)" stroke="#10b981" strokeWidth={1} radius={[0, 6, 6, 0]} barSize={25}>
                  <LabelList 
                    dataKey="monto" 
                    position="right" 
                    formatter={(val) => formatCurrency(val)} 
                    style={{ fontSize: 11, fill: isDarkMode ? '#cbd5e1' : '#475569', fontWeight: 700 }} 
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Transits Table */}
      <div className="premium-card animate-slide-up" style={{ marginTop: '2.5rem', padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={20} style={{ color: '#3b82f6' }} />
              Detalle de pasadas y tránsitos cargados
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>
              Listado detallado de transacciones de TAG y peajes según filtros aplicados.
            </p>
          </div>
        </div>

        {registrosLoading ? (
          <div style={{ padding: '4rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '2rem', height: '2rem', border: '3px solid rgba(59, 130, 246, 0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>Cargando registros...</span>
          </div>
        ) : registros.length === 0 ? (
          <div style={{ padding: '5rem', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: '1rem' }}>
            <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>🔍</span>
            <h4 style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.25rem' }}>No se encontraron transacciones</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: 0 }}>Intenta ajustar los filtros superiores para visualizar datos.</p>
          </div>
        ) : (
          <div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                    <th style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Fecha</th>
                    <th style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Hora</th>
                    <th style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Bus / Patente</th>
                    <th style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Concesionaria</th>
                    <th style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Punto de Cobro / Peaje</th>
                    <th style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700, textAlign: 'right' }}>Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {registros.map((reg) => (
                    <tr key={reg.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.2s' }} className="table-row-hover">
                      <td style={{ padding: '1rem 0.75rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                        {new Date(reg.fecha + 'T00:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                      <td style={{ padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{reg.hora}</td>
                      <td style={{ padding: '1rem 0.75rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                            {reg.tsc_info?.id_bus ? `Bus ${reg.tsc_info?.id_bus}` : 'Sin Bus'}
                          </span>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', fontWeight: 600 }}>{reg.patente || reg.tsc_info?.patente || 'N/A'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '1rem 0.75rem' }}>
                        <span style={{ 
                          padding: '0.25rem 0.6rem', 
                          borderRadius: '0.5rem', 
                          fontSize: '0.72rem', 
                          fontWeight: 800,
                          background: reg.peaje_info?.Concesion?.toUpperCase() === 'RUTA MAIPO' ? 'rgba(59, 130, 246, 0.15)' : 
                                      reg.peaje_info?.Concesion?.toUpperCase() === 'SURVIAS' ? 'rgba(16, 185, 129, 0.15)' :
                                      'rgba(148, 163, 184, 0.15)',
                          color: reg.peaje_info?.Concesion?.toUpperCase() === 'RUTA MAIPO' ? '#3b82f6' : 
                                 reg.peaje_info?.Concesion?.toUpperCase() === 'SURVIAS' ? '#10b981' :
                                 'var(--text-secondary)'
                        }}>
                          {reg.peaje_info?.Concesion || 'Sin Concesión'}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 0.75rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                        {reg.punto_cobro || reg.peaje_info?.nombre_peaje || 'N/A'}
                      </td>
                      <td style={{ padding: '1rem 0.75rem', color: 'var(--text-primary)', fontWeight: 800, textAlign: 'right', fontSize: '0.9rem' }}>
                        {formatCurrency(reg.monto_total || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600 }}>
                Mostrando {registros.length} transacciones (Pág. {registrosPage})
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  disabled={registrosPage === 1}
                  onClick={() => setRegistrosPage(prev => Math.max(1, prev - 1))}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid var(--border-color)',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: registrosPage === 1 ? 'not-allowed' : 'pointer',
                    opacity: registrosPage === 1 ? 0.5 : 1
                  }}
                >
                  Anterior
                </button>
                <button
                  disabled={registros.length < registrosLimit}
                  onClick={() => setRegistrosPage(prev => prev + 1)}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid var(--border-color)',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: registros.length < registrosLimit ? 'not-allowed' : 'pointer',
                    opacity: registros.length < registrosLimit ? 0.5 : 1
                  }}
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1.5rem'
        }}>
          <div className="premium-card animate-slide-up" style={{
            width: '100%',
            maxWidth: '500px',
            background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : '#ffffff',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '2rem',
            borderRadius: '1.5rem',
            position: 'relative'
          }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <FileSpreadsheet size={22} style={{ color: '#3b82f6' }} />
              Importar Detalle Tag
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0 0 1.5rem' }}>
              Selecciona el archivo Excel (.xlsx/.xls) o CSV (.csv) del detalle de Autopase para cargarlo a la base de datos.
            </p>

            {/* Drag & Drop Area */}
            {!uploadResult && !uploading && (
              <div 
                style={{
                  border: '2px dashed var(--border-color)',
                  borderRadius: '1rem',
                  padding: '2.5rem 1.5rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                  background: isDarkMode ? 'rgba(0, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.02)',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                onClick={() => document.getElementById('tag-file-input').click()}
              >
                <input 
                  id="tag-file-input"
                  type="file" 
                  accept=".csv,.xlsx,.xls" 
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <Upload size={32} style={{ color: '#64748b', marginBottom: '1rem', opacity: 0.7 }} />
                <p style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 700, margin: '0 0 0.25rem' }}>
                  {selectedFile ? selectedFile.name : 'Haz clic para seleccionar archivo'}
                </p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', margin: 0 }}>
                  Formatos aceptados: .csv (Autopase), .xlsx, .xls
                </p>
              </div>
            )}

            {/* Loading State */}
            {uploading && (
              <div style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
                <div style={{ display: 'inline-block', width: '2.5rem', height: '2.5rem', border: '3px solid rgba(59, 130, 246, 0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1.25rem' }} />
                <p style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 700, margin: '0 0 0.25rem' }}>
                  Procesando archivo...
                </p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', margin: 0 }}>
                  Esto puede tardar unos segundos según el tamaño del documento.
                </p>
              </div>
            )}

            {/* Success State */}
            {uploadResult && (
              <div style={{ padding: '1.5rem 1rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '1rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>🎉</span>
                <h4 style={{ color: '#10b981', fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.5rem' }}>
                  ¡Carga exitosa!
                </h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0 0 1rem' }}>
                  El archivo <strong>{uploadResult.filename}</strong> se importó correctamente.
                </p>
                <div style={{ display: 'inline-block', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.4rem 1rem', borderRadius: '0.75rem', fontSize: '0.72rem', fontWeight: 800 }}>
                  Filas procesadas: {uploadResult.processed}
                </div>
              </div>
            )}

            {/* Error Message */}
            {uploadError && (
              <div style={{ padding: '0.75rem 1rem', background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.2)', borderRadius: '0.75rem', color: '#f43f5e', fontSize: '0.75rem', fontWeight: 600, margin: '1rem 0 0', lineHeight: 1.4 }}>
                ⚠️ {uploadError}
              </div>
            )}

            {/* Footer Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '2rem' }}>
              <button
                onClick={handleCloseModal}
                disabled={uploading}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '0.75rem',
                  border: '1px solid var(--border-color)',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  opacity: uploading ? 0.5 : 1
                }}
              >
                {uploadResult ? 'Cerrar' : 'Cancelar'}
              </button>

              {selectedFile && !uploading && !uploadResult && (
                <button
                  onClick={handleUploadSubmit}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: '0.75rem',
                    border: 'none',
                    background: '#3b82f6',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                  }}
                >
                  Confirmar Carga
                </button>
              )}
            </div>
          </div>
        </div>
      )}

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
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .table-row-hover:hover {
          background: ${isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.015)'};
        }
      `}</style>
    </div>
  );
};

export default PeajesDashboard;
