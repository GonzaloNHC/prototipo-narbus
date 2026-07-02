import React from 'react';
import { Filter, Building2, Calendar } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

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

const MONTHS = [
  { value: '1', label: 'Enero' },
  { value: '2', label: 'Febrero' },
  { value: '3', label: 'Marzo' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Mayo' },
  { value: '6', label: 'Junio' },
  { value: '7', label: 'Julio' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];

const YEARS = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString());

const PeajesFilter = ({ 
  empresas, selectedEmpresa, onEmpresaChange, 
  selectedYear, onYearChange,
  selectedMonth, onMonthChange,
  concesionarias = [], selectedConcesionaria, onConcesionariaChange
}) => {
  const { isDarkMode } = useTheme();

  return (
    <div className="glass-card animate-in" style={{ 
      display: 'flex', 
      gap: '1.5rem', 
      padding: '1.5rem',
      alignItems: 'flex-end',
      boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)',
      marginBottom: '2rem',
      flexWrap: 'wrap'
    }}>
      {/* Year Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '120px' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Año</span>
        <div style={{ position: 'relative' }}>
          <select 
            value={selectedYear || ''} 
            onChange={(e) => onYearChange(e.target.value)} 
            style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem', appearance: 'none' }} 
          >
            <option value="">Todos</option>
            {YEARS.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          <Calendar size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
        </div>
      </div>

      {/* Month Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '150px' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Mes</span>
        <div style={{ position: 'relative' }}>
          <select 
            value={selectedMonth || ''} 
            onChange={(e) => onMonthChange(e.target.value)} 
            style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem', appearance: 'none' }} 
          >
            <option value="">Todos</option>
            {MONTHS.map(month => (
              <option key={month.value} value={month.value}>{month.label}</option>
            ))}
          </select>
          <Filter size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
        </div>
      </div>

      {/* Concesionaria Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '180px' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Concesionaria</span>
        <div style={{ position: 'relative' }}>
          <select 
            value={selectedConcesionaria || ''} 
            onChange={(e) => onConcesionariaChange(e.target.value)} 
            style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem', appearance: 'none' }} 
          >
            <option value="">Todas</option>
            {concesionarias.map(concesion => (
              <option key={concesion} value={concesion}>{concesion}</option>
            ))}
          </select>
          <Filter size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#10b981' }} />
        </div>
      </div>

      {/* Empresa Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '200px', flex: 1 }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Empresa</span>
        <div style={{ position: 'relative' }}>
          <select 
            value={selectedEmpresa || ''} 
            onChange={(e) => onEmpresaChange(e.target.value)} 
            style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem', appearance: 'none' }} 
          >
            <option value="">Todas</option>
            {empresas?.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.nombre}</option>
            ))}
          </select>
          <Building2 size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
        </div>
      </div>
    </div>
  );
};

export default PeajesFilter;
