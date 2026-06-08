import { Filter, Building2, Search, Calendar } from 'lucide-react';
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
  { value: '01', label: 'Enero' },
  { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' },
  { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];

const YEARS = Array.from({ length: 10 }, (_, i) => (new Date().getFullYear() - i).toString());

const FinanzasFilter = ({ 
  empresas, selectedEmpresa, onEmpresaChange, 
  searchTerm, onSearchChange,
  selectedYear, onYearChange,
  selectedMonth, onMonthChange,
  selectedCategoria, onCategoriaChange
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

      {/* Categoría Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '150px' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Categoría</span>
        <div style={{ position: 'relative' }}>
          <select 
            value={selectedCategoria || ''} 
            onChange={(e) => onCategoriaChange(e.target.value)} 
            style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem', appearance: 'none' }} 
          >
            <option value="">Todas</option>
            <option value="Caja">Caja</option>
            <option value="Banco">Banco</option>
            <option value="Fondo a Rendir">Fondo a Rendir</option>
            <option value="Otro">Otro</option>
          </select>
          <Filter size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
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

      {/* Global Search */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '250px', flex: 2 }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Búsqueda Global</span>
        <div style={{ position: 'relative' }}>
          <input 
            type="text" 
            placeholder="Buscar en descripción..." 
            value={searchTerm || ''}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ ...INPUT_STYLE(isDarkMode), paddingLeft: '2.5rem' }}
          />
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
        </div>
      </div>
    </div>
  );
};

export default FinanzasFilter;
