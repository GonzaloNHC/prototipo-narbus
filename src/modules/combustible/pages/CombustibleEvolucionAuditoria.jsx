import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, Loader2, Activity, Fuel, Route, Table2 } from 'lucide-react';
import { getGeneralReport } from '../services/combustibleService';
import { formatDateInput, getLastWeekDateRange, parseDateInput } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
import './Combustible.css';

const CARD = {
  background: 'var(--card-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  padding: '1.25rem',
};

const INPUT = {
  background: 'var(--bg-primary)',
  border: '1px solid var(--border-color)',
  borderRadius: '0.625rem',
  padding: '0.6rem 1rem',
  color: 'var(--text-primary)',
  fontSize: '0.875rem',
  outline: 'none',
};

const getDefaultDates = () => {
  const { start, end } = getLastWeekDateRange();
  return { start, end };
};

const getComparisonRanges = (endDate) => {
  const anchorDate = parseDateInput(endDate);
  const currentEnd = new Date(anchorDate);
  const currentStart = new Date(anchorDate);
  currentStart.setDate(currentStart.getDate() - 6);

  const previousEnd = new Date(currentStart);
  previousEnd.setDate(previousEnd.getDate() - 1);
  const previousStart = new Date(previousEnd);
  previousStart.setDate(previousStart.getDate() - 6);

  return {
    currentStart: formatDateInput(currentStart),
    currentEnd: formatDateInput(currentEnd),
    previousStart: formatDateInput(previousStart),
    previousEnd: formatDateInput(previousEnd),
  };
};

const toDateOnly = (value) => String(value || '').split('T')[0];

const fmt = (value, digits = 1) => Number(value || 0).toLocaleString('es-CL', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

const aggregateByBus = (rows) => {
  const map = {};
  for (const row of rows) {
    const bus = row.n_bus?.toString().trim() || 'SIN_BUS';
    if (!map[bus]) {
      map[bus] = { bus, litros: 0, km: 0, gasto: 0, cargas: 0 };
    }
    map[bus].litros += Number(row.litros_cargados) || 0;
    map[bus].km += Number(row.km_recorridos) || 0;
    map[bus].gasto += Number(row.total_precio) || 0;
    map[bus].cargas += 1;
  }

  return Object.values(map)
    .map(item => ({
      ...item,
      rendimiento: item.litros > 0 ? item.km / item.litros : 0,
    }))
    .sort((a, b) => b.litros - a.litros);
};

const emptyAggregate = (bus) => ({ bus, litros: 0, km: 0, gasto: 0, cargas: 0, rendimiento: 0 });

const aggregateMapByBus = (rows) => {
  const map = {};
  aggregateByBus(rows).forEach(item => {
    map[item.bus] = item;
  });
  return map;
};

const buildComparisonRows = (currentRows, previousRows) => {
  const currentMap = aggregateMapByBus(currentRows);
  const previousMap = aggregateMapByBus(previousRows);
  const buses = Array.from(new Set([...Object.keys(currentMap), ...Object.keys(previousMap)]));

  return buses
    .map(bus => {
      const current = currentMap[bus] || emptyAggregate(bus);
      const previous = previousMap[bus] || emptyAggregate(bus);
      return {
        bus,
        current,
        previous,
        diffLitros: current.litros - previous.litros,
        diffKm: current.km - previous.km,
        diffRendimiento: current.rendimiento - previous.rendimiento,
      };
    })
    .sort((a, b) => {
      const byCurrentLitros = b.current.litros - a.current.litros;
      if (byCurrentLitros !== 0) return byCurrentLitros;
      return Number(a.bus) - Number(b.bus);
    });
};

const diffColor = (value) => (Number(value) >= 0 ? '#059669' : '#f43f5e');

const SummaryCard = ({ icon: Icon, label, value, unit, color }) => (
  <div style={{ ...CARD, display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
    <div style={{
      width: 42,
      height: 42,
      borderRadius: '0.8rem',
      background: `${color}18`,
      color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}>
      <Icon size={20} />
    </div>
    <div>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase' }}>{label}</p>
      <p style={{ margin: '0.15rem 0 0', color: 'var(--text-primary)', fontSize: '1.35rem', fontWeight: 900 }}>
        {value} <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{unit}</span>
      </p>
    </div>
  </div>
);

const ComparisonTable = ({
  rows,
  totalRows,
  selectedBus,
  onSelectBus,
  onVerClick,
  busSearchTerm,
  setBusSearchTerm,
  currentPage,
  setCurrentPage,
}) => {
  const totalPages = Math.ceil(totalRows / 15);
  return (
    <div style={CARD}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 900 }}>Comparacion por bus</h3>
          <p style={{ margin: '0.2rem 0 0', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700 }}>Actual y anterior quedan en la misma fila.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              placeholder="Buscar bus..."
              value={busSearchTerm}
              onChange={(e) => {
                setBusSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '0.625rem',
                padding: '0.4rem 0.6rem 0.4rem 2.2rem',
                color: 'var(--text-primary)',
                fontSize: '0.875rem',
                outline: 'none',
                width: '160px',
                transition: 'border-color 0.2s',
              }}
              className="focus:border-blue-500"
            />
          </div>
          <span style={{ color: '#2563eb', fontSize: '0.8rem', fontWeight: 900 }}>{totalRows} buses</span>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1180 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
              {['Bus', 'Actual cargas', 'Actual litros', 'Actual km', 'Actual km/l', 'Anterior cargas', 'Anterior litros', 'Anterior km', 'Anterior km/l', 'Dif litros', 'Dif km', 'Dif km/l', 'Detalle'].map(header => (
                <th key={header} style={{ textAlign: header === 'Bus' ? 'left' : 'right', padding: '0.65rem', color: 'var(--text-secondary)', fontSize: '0.68rem', fontWeight: 900, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr
                key={row.bus}
                className="hover-row"
                onClick={() => onSelectBus(row.bus)}
                style={{
                  borderBottom: '1px solid var(--border-color)',
                  background: selectedBus === row.bus ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
                  cursor: 'pointer',
                }}
              >
                <td style={{ padding: '0.7rem', textAlign: 'left', color: 'var(--text-primary)', fontWeight: 900, whiteSpace: 'nowrap' }}>Bus {row.bus}</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-primary)' }}>{row.current.cargas}</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-primary)' }}>{fmt(row.current.litros)} L</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-primary)' }}>{fmt(row.current.km)} Km</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 900 }}>{fmt(row.current.rendimiento, 2)}</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-secondary)' }}>{row.previous.cargas}</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-secondary)' }}>{fmt(row.previous.litros)} L</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-secondary)' }}>{fmt(row.previous.km)} Km</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: 'var(--text-secondary)', fontWeight: 900 }}>{fmt(row.previous.rendimiento, 2)}</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: diffColor(row.diffLitros), fontWeight: 900 }}>{fmt(row.diffLitros)} L</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: diffColor(row.diffKm), fontWeight: 900 }}>{fmt(row.diffKm)} Km</td>
                <td style={{ padding: '0.7rem', textAlign: 'right', color: diffColor(row.diffRendimiento), fontWeight: 900 }}>{fmt(row.diffRendimiento, 2)}</td>
                <td style={{ padding: '0.7rem', textAlign: 'right' }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onVerClick(row.bus);
                    }}
                    style={{
                      border: '1px solid var(--border-color)',
                      background: '#fff',
                      color: '#2563eb',
                      borderRadius: '0.55rem',
                      padding: '0.4rem 0.75rem',
                      fontWeight: 900,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Ver
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan="13" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Sin buses para comparar.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            style={{
              background: currentPage === 1 ? 'transparent' : 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              color: currentPage === 1 ? 'var(--text-secondary)' : 'var(--text-primary)',
              borderRadius: '0.5rem',
              padding: '0.4rem 0.8rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              opacity: currentPage === 1 ? 0.5 : 1,
            }}
          >
            Anterior
          </button>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
            Página {currentPage} de {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            style={{
              background: currentPage === totalPages ? 'transparent' : 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              color: currentPage === totalPages ? 'var(--text-secondary)' : 'var(--text-primary)',
              borderRadius: '0.5rem',
              padding: '0.4rem 0.8rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
              opacity: currentPage === totalPages ? 0.5 : 1,
            }}
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
};

const MiniDetailTable = ({ title, range, rows, color }) => (
  <div style={{ minWidth: 0 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
      <div>
        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 900 }}>{title}</h4>
        <p style={{ margin: '0.15rem 0 0', color: 'var(--text-secondary)', fontSize: '0.72rem', fontWeight: 800 }}>{range}</p>
      </div>
      <span style={{ color, fontSize: '0.78rem', fontWeight: 900, whiteSpace: 'nowrap' }}>
        {rows.length} cargas / {fmt(rows.reduce((sum, row) => sum + (Number(row.km_recorridos) || 0), 0))} Km
      </span>
    </div>
    <div style={{ overflowX: 'auto', maxHeight: 430 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 820 }}>
        <thead style={{ position: 'sticky', top: 0, background: 'var(--card-bg)' }}>
          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
            {['ID', 'Fecha', 'Patente', 'Litros', 'Km', 'Odometro', 'Alerta', 'Rutas'].map(header => (
              <th key={header} style={{ textAlign: ['ID', 'Fecha', 'Patente', 'Alerta', 'Rutas'].includes(header) ? 'left' : 'right', padding: '0.6rem', color: 'var(--text-secondary)', fontSize: '0.66rem', fontWeight: 900, textTransform: 'uppercase' }}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const km = Number(row.km_recorridos) || 0;
            const isHighKm = km > 5000;
            return (
            <tr key={row.id_carga} className="hover-row" style={{ borderBottom: '1px solid var(--border-color)', background: isHighKm ? '#fef2f2' : 'transparent' }}>
              <td style={{ padding: '0.6rem', color: 'var(--text-primary)', fontWeight: 800, whiteSpace: 'nowrap' }}>{row.id_carga}</td>
              <td style={{ padding: '0.6rem', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{toDateOnly(row.fecha_hora_carga)}</td>
              <td style={{ padding: '0.6rem', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{row.patente || '-'}</td>
              <td style={{ padding: '0.6rem', color: 'var(--text-primary)', textAlign: 'right' }}>{fmt(row.litros_cargados)} L</td>
              <td style={{ padding: '0.6rem', color: isHighKm ? '#f43f5e' : 'var(--text-primary)', fontWeight: isHighKm ? 900 : 400, textAlign: 'right' }}>{fmt(km)} Km</td>
              <td style={{ padding: '0.6rem', color: 'var(--text-primary)', textAlign: 'right' }}>{fmt(row.odometro, 0)}</td>
              <td style={{ padding: '0.6rem', color: isHighKm ? '#f43f5e' : 'var(--text-secondary)', fontWeight: 900, whiteSpace: 'nowrap' }}>{isHighKm ? 'Km alto' : '-'}</td>
              <td style={{ padding: '0.6rem', color: 'var(--text-secondary)', maxWidth: 210, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.rutas_realizadas || '-'}</td>
            </tr>
            );
          })}
          {rows.length === 0 && (
            <tr><td colSpan="8" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Sin cargas para este bus.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

const BusDetailPanel = ({ bus, currentRows, previousRows, ranges }) => (
  <div style={CARD}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
      <Table2 size={18} color="#2563eb" />
      <div>
        <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 900 }}>Detalle bus {bus || '-'}</h3>
        <p style={{ margin: '0.2rem 0 0', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700 }}>Actual y anterior quedan lado a lado para revisar la comparacion.</p>
      </div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
      <MiniDetailTable title="Periodo actual" range={`${ranges.currentStart} al ${ranges.currentEnd}`} rows={currentRows} color="#2563eb" />
      <MiniDetailTable title="Periodo anterior" range={`${ranges.previousStart} al ${ranges.previousEnd}`} rows={previousRows} color="#64748b" />
    </div>
  </div>
);

const CombustibleEvolucionAuditoria = () => {
  const defaults = getDefaultDates();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [startDate, setStartDate] = useState(searchParams.get('start') || defaults.start);
  const [endDate, setEndDate] = useState(searchParams.get('end') || defaults.end);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedBus, setSelectedBus] = useState('');
  const [busSearchTerm, setBusSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const ranges = useMemo(() => getComparisonRanges(endDate), [endDate]);

  const fetchAudit = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getGeneralReport(ranges.previousStart, ranges.currentEnd, 10000);
      const cleanRows = (Array.isArray(response) ? response : []).filter(row => {
        const n = Number(row.n_bus);
        return !Number.isNaN(n) && n !== 1 && n < 1000;
      });
      setRows(cleanRows);
      setSearchParams({ start: startDate, end: endDate });
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar la auditoria de evolucion.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAudit();
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      try {
        localStorage.setItem('global_fecha_inicio', startDate);
        localStorage.setItem('global_fecha_fin', endDate);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [startDate, endDate]);

  const currentRows = rows.filter(row => {
    const d = toDateOnly(row.fecha_hora_carga);
    return d >= ranges.currentStart && d <= ranges.currentEnd;
  });

  const previousRows = rows.filter(row => {
    const d = toDateOnly(row.fecha_hora_carga);
    return d >= ranges.previousStart && d <= ranges.previousEnd;
  });

  const currentLitros = currentRows.reduce((sum, row) => sum + (Number(row.litros_cargados) || 0), 0);
  const currentKm = currentRows.reduce((sum, row) => sum + (Number(row.km_recorridos) || 0), 0);
  const previousLitros = previousRows.reduce((sum, row) => sum + (Number(row.litros_cargados) || 0), 0);
  const previousKm = previousRows.reduce((sum, row) => sum + (Number(row.km_recorridos) || 0), 0);

  const comparisonRows = useMemo(
    () => buildComparisonRows(currentRows, previousRows),
    [currentRows, previousRows]
  );

  const filteredComparisonRows = useMemo(() => {
    const term = busSearchTerm.trim().toLowerCase();
    if (!term) return comparisonRows;
    return comparisonRows.filter(row => row.bus.toString().toLowerCase().includes(term));
  }, [comparisonRows, busSearchTerm]);

  const paginatedComparisonRows = useMemo(() => {
    const startIdx = (currentPage - 1) * 15;
    return filteredComparisonRows.slice(startIdx, startIdx + 15);
  }, [filteredComparisonRows, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [comparisonRows]);

  useEffect(() => {
    if (filteredComparisonRows.length === 0) {
      if (selectedBus) setSelectedBus('');
      return;
    }

    if (!selectedBus || !filteredComparisonRows.some(row => row.bus === selectedBus)) {
      setSelectedBus(filteredComparisonRows[0].bus);
    }
  }, [filteredComparisonRows, selectedBus]);

  const selectedCurrentRows = currentRows
    .filter(row => (row.n_bus?.toString().trim() || 'SIN_BUS') === selectedBus)
    .sort((a, b) => String(b.fecha_hora_carga).localeCompare(String(a.fecha_hora_carga)));

  const selectedPreviousRows = previousRows
    .filter(row => (row.n_bus?.toString().trim() || 'SIN_BUS') === selectedBus)
    .sort((a, b) => String(b.fecha_hora_carga).localeCompare(String(a.fecha_hora_carga)));

  const handleVerClick = (bus) => {
    navigate(`/combustible/bus/${bus}?start=${startDate}&end=${endDate}`);
  };

  return (
    <div className="combustible-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <button
            onClick={() => navigate('/combustible')}
            style={{ border: 'none', background: 'transparent', color: '#2563eb', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', padding: 0, marginBottom: '0.5rem' }}
          >
            <ArrowLeft size={16} /> Volver a combustible
          </button>
          <PageTitle icon={Activity} title="Auditoría de Evolución" subtitle="Vista solo lectura de las cargas usadas para calcular la comparación." color="#3b82f6" />
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); fetchAudit(); }} style={{ ...CARD, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <label 
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', cursor: 'pointer' }}
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input && e.target !== input) { try { input.showPicker(); } catch (err) {} }
          }}
        >
          Inicio referencia
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ ...INPUT, cursor: 'pointer' }} />
        </label>
        <label 
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', cursor: 'pointer' }}
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input && e.target !== input) { try { input.showPicker(); } catch (err) {} }
          }}
        >
          Fin referencia
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ ...INPUT, cursor: 'pointer' }} />
        </label>
        <div style={{ display: 'flex', alignItems: 'end' }}>
          <button
            type="submit"
            disabled={loading}
            style={{ height: 42, border: 'none', background: '#2563eb', color: '#fff', borderRadius: '0.7rem', padding: '0 1.1rem', fontWeight: 900, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {loading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={16} />}
            Revisar
          </button>
        </div>
        <div style={{ alignSelf: 'end', color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 800 }}>
          Actual: {ranges.currentStart} al {ranges.currentEnd}<br />
          Anterior: {ranges.previousStart} al {ranges.previousEnd}
        </div>
      </form>

      {error && <div style={{ ...CARD, color: '#f43f5e', fontWeight: 900, marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <SummaryCard icon={Fuel} label="Litros actuales" value={fmt(currentLitros)} unit="L" color="#2563eb" />
        <SummaryCard icon={Route} label="Km actuales" value={fmt(currentKm)} unit="Km" color="#10b981" />
        <SummaryCard icon={Activity} label="Km/L actual" value={fmt(currentLitros > 0 ? currentKm / currentLitros : 0, 2)} unit="Km/L" color="#f59e0b" />
        <SummaryCard icon={Activity} label="Diferencia Km" value={fmt(currentKm - previousKm)} unit="Km" color={(currentKm - previousKm) >= 0 ? '#10b981' : '#f43f5e'} />
      </div>

      <div style={{ marginBottom: '1.25rem' }}>
        <ComparisonTable
          rows={paginatedComparisonRows}
          totalRows={filteredComparisonRows.length}
          selectedBus={selectedBus}
          onSelectBus={setSelectedBus}
          onVerClick={handleVerClick}
          busSearchTerm={busSearchTerm}
          setBusSearchTerm={setBusSearchTerm}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
      </div>

      <BusDetailPanel bus={selectedBus} currentRows={selectedCurrentRows} previousRows={selectedPreviousRows} ranges={ranges} />
    </div>
  );
};

export default CombustibleEvolucionAuditoria;
