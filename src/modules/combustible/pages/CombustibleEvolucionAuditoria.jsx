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
  const currentStart = new Date(anchorDate);
  const currentEnd = new Date(anchorDate);
  currentEnd.setDate(currentEnd.getDate() + 6);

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

const pctChange = (current, previous) => {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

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

const ComparisonOverview = ({ ranges, rows }) => {
  const divisor = rows.length || 1;
  const current = rows.reduce((acc, row) => ({
    litros: acc.litros + row.current.litros,
    km: acc.km + row.current.km,
    rendimiento: acc.rendimiento + row.current.rendimiento,
    cargas: acc.cargas + row.current.cargas,
  }), { litros: 0, km: 0, rendimiento: 0, cargas: 0 });
  const previous = rows.reduce((acc, row) => ({
    litros: acc.litros + row.previous.litros,
    km: acc.km + row.previous.km,
    rendimiento: acc.rendimiento + row.previous.rendimiento,
    cargas: acc.cargas + row.previous.cargas,
  }), { litros: 0, km: 0, rendimiento: 0, cargas: 0 });
  const metrics = [
    { label: 'Promedio litros', current: current.litros / divisor, previous: previous.litros / divisor, unit: 'L', digits: 1 },
    { label: 'Promedio kilometros', current: current.km / divisor, previous: previous.km / divisor, unit: 'Km', digits: 1 },
    { label: 'Promedio rendimiento', current: current.rendimiento / divisor, previous: previous.rendimiento / divisor, unit: 'Km/L', digits: 2 },
    { label: 'Promedio cargas', current: current.cargas / divisor, previous: previous.cargas / divisor, unit: '', digits: 1 },
  ];

  return (
    <section style={{
      border: '1px solid rgba(37, 99, 235, 0.28)',
      background: 'linear-gradient(180deg, rgba(37, 99, 235, 0.08), rgba(16, 185, 129, 0.04))',
      borderRadius: '1rem',
      padding: '1.1rem',
      marginBottom: '1.25rem',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div>
          <p style={{ margin: 0, color: '#2563eb', fontSize: '0.76rem', fontWeight: 900, textTransform: 'uppercase' }}>Promedio general</p>
          <h3 style={{ margin: '0.2rem 0 0', color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 950 }}>Promedio por bus actual vs anterior</h3>
        </div>
        <div style={{ textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.86rem', fontWeight: 800 }}>
          <div>Actual: {ranges.currentStart} al {ranges.currentEnd}</div>
          <div>Anterior: {ranges.previousStart} al {ranges.previousEnd}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.8rem' }}>
        {metrics.map(metric => {
          const diff = metric.current - metric.previous;
          const pct = pctChange(metric.current, metric.previous);
          const color = diffColor(diff);
          const sign = diff >= 0 ? '+' : '';
          return (
            <div key={metric.label} style={{
              borderLeft: `4px solid ${color}`,
              background: 'var(--card-bg)',
              borderRadius: '0.75rem',
              padding: '0.85rem',
              boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
            }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 900, textTransform: 'uppercase' }}>{metric.label}</p>
              <p style={{ margin: '0.2rem 0 0', color, fontSize: '1.45rem', fontWeight: 950 }}>
                {sign}{fmt(diff, metric.digits)} <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{metric.unit}</span>
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.6rem', marginTop: '0.5rem', fontSize: '0.84rem', fontWeight: 850 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Actual {fmt(metric.current, metric.digits)}</span>
                <span style={{ color: 'var(--text-secondary)' }}>Anterior {fmt(metric.previous, metric.digits)} ({sign}{fmt(pct, 1)}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const ComparisonTable = ({
  rows,
  totalRows,
  selectedBus,
  onSelectBus,
  onVerClick,
  currentRows,
  previousRows,
  ranges,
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
          <p style={{ margin: '0.2rem 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 700 }}>Cada bus muestra su actual vs anterior con diferencias visibles.</p>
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
          <span style={{ color: '#2563eb', fontSize: '0.9rem', fontWeight: 900 }}>{totalRows} buses</span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '0.9rem' }}>
        {rows.map(row => {
          const metrics = [
            { label: 'Litros', current: row.current.litros, previous: row.previous.litros, diff: row.diffLitros, unit: 'L', digits: 1 },
            { label: 'Kilometros', current: row.current.km, previous: row.previous.km, diff: row.diffKm, unit: 'Km', digits: 1 },
            { label: 'Rendimiento', current: row.current.rendimiento, previous: row.previous.rendimiento, diff: row.diffRendimiento, unit: 'Km/L', digits: 2 },
            { label: 'Cargas', current: row.current.cargas, previous: row.previous.cargas, diff: row.current.cargas - row.previous.cargas, unit: '', digits: 0 },
          ];

          return (
            <section
              key={row.bus}
              onClick={() => onSelectBus(selectedBus === row.bus ? '' : row.bus)}
              style={{
                border: selectedBus === row.bus ? '1px solid rgba(37, 99, 235, 0.55)' : '1px solid var(--border-color)',
                background: selectedBus === row.bus
                  ? 'linear-gradient(180deg, rgba(37, 99, 235, 0.10), rgba(15, 23, 42, 0.02))'
                  : 'var(--bg-primary)',
                borderRadius: '1rem',
                padding: '1rem',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.8rem', flexWrap: 'wrap', marginBottom: '0.8rem' }}>
                <div>
                  <p style={{ margin: 0, color: '#2563eb', fontSize: '0.76rem', fontWeight: 950, textTransform: 'uppercase' }}>Comparativa de unidad</p>
                  <h4 style={{ margin: '0.15rem 0 0', color: 'var(--text-primary)', fontSize: '1.15rem', fontWeight: 950 }}>Bus {row.bus}</h4>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onVerClick(row.bus);
                  }}
                  style={{
                    border: '1px solid rgba(37, 99, 235, 0.35)',
                    background: 'rgba(37, 99, 235, 0.10)',
                    color: '#2563eb',
                    borderRadius: '0.6rem',
                    padding: '0.45rem 0.85rem',
                    fontWeight: 950,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Ver detalle
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                {metrics.map(metric => {
                  const color = diffColor(metric.diff);
                  const sign = metric.diff >= 0 ? '+' : '';
                  const pct = pctChange(metric.current, metric.previous);
                  return (
                    <div key={metric.label} style={{
                      borderLeft: `4px solid ${color}`,
                      background: 'var(--card-bg)',
                      borderRadius: '0.75rem',
                      padding: '0.8rem',
                    }}>
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 950, textTransform: 'uppercase' }}>Diferencia {metric.label}</p>
                      <p style={{ margin: '0.18rem 0 0', color, fontSize: '1.75rem', fontWeight: 950, lineHeight: 1.05 }}>
                        {sign}{fmt(metric.diff, metric.digits)} <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{metric.unit}</span>
                      </p>
                      <p style={{ margin: '0.2rem 0 0', color, fontSize: '0.86rem', fontWeight: 950 }}>{sign}{fmt(pct, 1)}%</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.65rem', fontSize: '0.82rem', fontWeight: 900 }}>
                        <div style={{ color: 'var(--text-secondary)' }}>
                          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase' }}>Actual</div>
                          <div style={{ color: 'var(--text-primary)' }}>{fmt(metric.current, metric.digits)} {metric.unit}</div>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', textAlign: 'right' }}>
                          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase' }}>Anterior</div>
                          <div>{fmt(metric.previous, metric.digits)} {metric.unit}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {selectedBus === row.bus && (
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <BusDetailPanel
                    bus={row.bus}
                    currentRows={currentRows
                      .filter(item => (item.n_bus?.toString().trim() || 'SIN_BUS') === row.bus)
                      .sort((a, b) => String(b.fecha_hora_carga).localeCompare(String(a.fecha_hora_carga)))}
                    previousRows={previousRows
                      .filter(item => (item.n_bus?.toString().trim() || 'SIN_BUS') === row.bus)
                      .sort((a, b) => String(b.fecha_hora_carga).localeCompare(String(a.fecha_hora_carga)))}
                    ranges={ranges}
                  />
                </div>
              )}
            </section>
          );
        })}
        {rows.length === 0 && (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '1rem' }}>Sin buses para comparar.</div>
        )}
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
  <div style={{ background: 'rgba(37, 99, 235, 0.04)', border: '1px solid rgba(37, 99, 235, 0.16)', borderRadius: '0.85rem', padding: '1rem' }}>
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
  const [referenceDate, setReferenceDate] = useState(searchParams.get('date') || searchParams.get('end') || defaults.end);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedBus, setSelectedBus] = useState('');
  const [busSearchTerm, setBusSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const ranges = useMemo(() => getComparisonRanges(referenceDate), [referenceDate]);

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
      setSearchParams({ date: referenceDate });
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar la auditoria de evolucion.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAudit();
  }, [referenceDate]);

  useEffect(() => {
    if (referenceDate) {
      try {
        localStorage.setItem('global_fecha_inicio', ranges.currentStart);
        localStorage.setItem('global_fecha_fin', ranges.currentEnd);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [referenceDate, ranges.currentStart, ranges.currentEnd]);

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
  }, [busSearchTerm, referenceDate]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredComparisonRows.length / 15));
    setCurrentPage(prev => Math.min(prev, totalPages));
  }, [filteredComparisonRows.length]);

  useEffect(() => {
    if (filteredComparisonRows.length === 0) {
      if (selectedBus) setSelectedBus('');
      return;
    }

    if (selectedBus && !filteredComparisonRows.some(row => row.bus === selectedBus)) {
      setSelectedBus('');
    }
  }, [filteredComparisonRows, selectedBus]);

  const handleVerClick = (bus) => {
    navigate(`/combustible/bus/${bus}?start=${ranges.currentStart}&end=${ranges.currentEnd}`);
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

      <form onSubmit={(e) => { e.preventDefault(); fetchAudit(); }} style={{ ...CARD, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.25rem', alignItems: 'end' }}>
        <label 
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 900, textTransform: 'uppercase', cursor: 'pointer' }}
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input && e.target !== input) { try { input.showPicker(); } catch (err) {} }
          }}
        >
          Fecha de referencia
          <input type="date" value={referenceDate} onChange={(e) => setReferenceDate(e.target.value)} style={{ ...INPUT, cursor: 'pointer' }} />
        </label>
        <div style={{
          border: '1px solid rgba(37, 99, 235, 0.25)',
          background: 'rgba(37, 99, 235, 0.08)',
          borderRadius: '0.9rem',
          padding: '0.9rem 1rem',
          color: 'var(--text-primary)',
          fontWeight: 950,
          minHeight: 72,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}>
          <span style={{ color: '#2563eb', fontSize: '0.86rem', textTransform: 'uppercase' }}>Comparacion desde la fecha seleccionada</span>
          <span style={{ fontSize: '1.22rem', lineHeight: 1.35 }}>
            Semana actual: {ranges.currentStart} al {ranges.currentEnd}
          </span>
          <span style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.35 }}>
            Semana pasada: {ranges.previousStart} al {ranges.previousEnd}
          </span>
        </div>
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
      </form>

      {error && <div style={{ ...CARD, color: '#f43f5e', fontWeight: 900, marginBottom: '1rem' }}>{error}</div>}

      <ComparisonOverview
        ranges={ranges}
        rows={comparisonRows}
      />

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
          currentRows={currentRows}
          previousRows={previousRows}
          ranges={ranges}
          busSearchTerm={busSearchTerm}
          setBusSearchTerm={setBusSearchTerm}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
      </div>
    </div>
  );
};

export default CombustibleEvolucionAuditoria;
