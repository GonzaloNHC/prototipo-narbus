import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  Fuel, Gauge, Route, Download, Search, Loader2, ChevronRight,
  Award, AlertTriangle, Activity, Eye,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { getGeneralReport, getScaniaReport } from '../services/combustibleService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
import './Combustible.css';

/* ─── Style tokens ─────────────────────────────────────────────────────── */
const CARD = {
  background: 'var(--card-bg)',
  backdropFilter: 'blur(20px)',
  border: '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  padding: '1.5rem',
};
const INPUT = {
  background: 'var(--bg-primary)',
  border: '1px solid var(--border-color)',
  borderRadius: '0.625rem',
  padding: '0.6rem 1rem',
  color: 'var(--text-primary)',
  fontSize: '0.875rem',
  outline: 'none',
  width: '100%',
};

const MAX_VALID_RENDIMIENTO = 8;
const MIN_VALID_RENDIMIENTO = 0.3;

const getRendimiento = (km, litros) => {
  const kmValue = Number(km) || 0;
  const litrosValue = Number(litros) || 0;
  return litrosValue > 0 ? kmValue / litrosValue : 0;
};

const isValidRendimiento = (item) => {
  const rendimiento = Number(item?.rendimiento) || 0;
  return rendimiento >= MIN_VALID_RENDIMIENTO && rendimiento <= MAX_VALID_RENDIMIENTO;
};

const formatRendimiento = (rendimiento) => {
  const value = Number(rendimiento) || 0;
  return isValidRendimiento({ rendimiento: value }) ? value.toFixed(2) : 'Revisar';
};

const normalizeTextKey = (value) => String(value || '').trim().toLowerCase();

const normalizeBusKey = (value) => {
  const normalized = normalizeTextKey(value);
  return normalized.match(/\d+/g)?.join('') || normalized;
};

const formatScaniaRendimiento = (value) => {
  const rendimiento = Number(value);
  return Number.isFinite(rendimiento) && rendimiento > 0 ? rendimiento.toFixed(2) : '-';
};

const buildScaniaRendimientoMap = (rows = []) => {
  const buckets = {};

  rows.forEach((row) => {
    const km = Number(row.distancia_km) || 0;
    const litros = Number(row.consumo_diesel_total_litros) || 0;
    const rendimiento = Number(row.consumo_medio_km_l) || 0;
    const keys = Array.from(new Set([
      normalizeBusKey(row.vehiculo),
      normalizeTextKey(row.vehiculo),
      normalizeBusKey(row.patente),
      normalizeTextKey(row.patente),
    ].filter(key => key && key !== 'todos')));

    keys.forEach((key) => {
      if (!buckets[key]) {
        buckets[key] = { km: 0, litros: 0, sumRendimiento: 0, countRendimiento: 0 };
      }

      buckets[key].km += km;
      buckets[key].litros += litros;

      if (rendimiento > 0) {
        buckets[key].sumRendimiento += rendimiento;
        buckets[key].countRendimiento += 1;
      }
    });
  });

  return Object.fromEntries(
    Object.entries(buckets).map(([key, bucket]) => {
      const rendimiento = bucket.litros > 0
        ? bucket.km / bucket.litros
        : bucket.sumRendimiento / (bucket.countRendimiento || 1);
      return [key, rendimiento];
    })
  );
};

const getScaniaRendimientoForBus = (bus, scaniaRendimientos) => {
  const busKey = normalizeBusKey(bus.n_bus);
  const patenteKey = normalizeTextKey(bus.patente);
  return scaniaRendimientos[busKey] ?? scaniaRendimientos[patenteKey] ?? null;
};

/* ─── Sub-components ────────────────────────────────────────────────────── */

const Skeleton = ({ h = 28, w = '100%', mt = 4 }) => (
  <div style={{
    height: h, width: w, borderRadius: 6, marginTop: mt,
    background: 'rgba(0,0,0,0.05)',
    animation: 'pulse 1.5s ease-in-out infinite',
  }} />
);

const ChevronIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#475569', pointerEvents: 'none' }}
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const StatCard = ({ icon: Icon, label, value, unit, color, loading }) => (
  <div style={{ ...CARD, display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem 1.25rem', flex: 1 }}>
    <div style={{
      width: 44, height: 44, borderRadius: '0.875rem', flexShrink: 0,
      background: `${color}1a`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon size={20} style={{ color }} />
    </div>
    <div>
      <p style={{ color: '#475569', fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
        {label}
      </p>
      {loading
        ? <Skeleton h={22} w={90} />
        : <p style={{ color: 'var(--text-primary)', fontSize: '1.3rem', fontWeight: 800, margin: '0.1rem 0 0', lineHeight: 1.2 }}>
            {value} <span style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', fontWeight: 500 }}>{unit}</span>
          </p>
      }
    </div>
  </div>
);

const EfficiencyTable = ({ title, subtitle, iconColor, Icon, buses, loading, navigate, colorFn, startDate, endDate, scaniaRendimientos }) => (
  <div style={CARD}>
    {/* header */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
      <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: `${iconColor}1a`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={16} style={{ color: iconColor }} />
      </div>
      <div>
        <h3 style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700, margin: 0 }}>{title}</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.7rem', margin: 0 }}>{subtitle}</p>
      </div>
    </div>

    {/* table */}
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
          {['#', 'Conductor', 'Bus', 'Km/L', 'Scania Km/L', ''].map((h, i) => (
            <th key={i} style={{
              textAlign: i >= 3 ? 'right' : 'left',
              color: '#1e293b', fontSize: '0.63rem', fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.09em', paddingBottom: '0.7rem',
            }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan="6" style={{ paddingTop: '0.55rem' }}>
                <Skeleton h={30} />
              </td></tr>
            ))
          : buses.length === 0
            ? <tr><td colSpan="6" style={{ textAlign: 'center', color: '#1e293b', padding: '2rem 0', fontSize: '0.85rem' }}>
                Sin datos para esta ruta
              </td></tr>
            : buses.map((bus, i) => {
                const scaniaRendimiento = getScaniaRendimientoForBus(bus, scaniaRendimientos);
                return (
                <tr key={bus.n_bus} className="hover-row" style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '0.6rem 0', color: '#1e3a5f', fontSize: '0.78rem', fontWeight: 800, width: 20 }}>{i + 1}</td>
                  <td style={{ padding: '0.6rem 0.25rem', color: '#64748b', fontSize: '0.78rem', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {bus.conductor || '—'}
                  </td>
                  <td style={{ padding: '0.6rem 0.25rem', color: '#94a3b8', fontSize: '0.83rem', fontWeight: 600 }}>
                    Bus {bus.n_bus}
                  </td>
                  <td style={{ padding: '0.6rem 0.25rem', textAlign: 'right' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: isValidRendimiento(bus) ? colorFn(bus.rendimiento) : '#f43f5e' }}>
                      {formatRendimiento(bus.rendimiento)}
                    </span>
                  </td>
                  <td style={{ padding: '0.6rem 0.25rem', textAlign: 'right' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: scaniaRendimiento ? '#0f766e' : '#94a3b8' }}>
                      {formatScaniaRendimiento(scaniaRendimiento)}
                    </span>
                  </td>
                                    <td style={{ padding: '0.6rem 0', width: 68 }}>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => navigate(`/combustible/bus/${bus.n_bus}?start=${startDate}&end=${endDate}`, { state: { from: window.location.pathname } })}
                        title="Ver Detalle"
                        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '0.375rem', padding: '0.25rem 0.35rem', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center' }}
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })
        }
      </tbody>
    </table>
  </div>
);

const WeeklyComparisonRow = ({ bus, previous, current, colorFn, hasPrevious, navigate, startDate, endDate }) => {
  const diffLts = current.litros - previous.litros;
  const diffKm  = current.km - previous.km;
  const hasInvalidRendimiento = !isValidRendimiento(current);
  
  const fmt = (v, d=1) => v != null ? v.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d }) : '0';
  
  return (
    <tr className="hover-row" style={{ borderBottom: '1px solid var(--border-color)' }}>
      <td style={{ padding: '0.75rem 0.6rem', borderRight: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.85rem' }}>Bus {bus}</span>
          {hasInvalidRendimiento ? (
            <button
              type="button"
              onClick={() => navigate(`/combustible/bus/${bus}?start=${startDate}&end=${endDate}`, { state: { from: window.location.pathname } })}
              style={{
                alignSelf: 'flex-start',
                color: '#f43f5e',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontSize: '0.7rem',
                fontWeight: 800,
                textDecoration: 'underline',
                textUnderlineOffset: 2
              }}
            >
              Revisar
            </button>
          ) : (
            <span style={{ color: colorFn(current.rendimiento), fontSize: '0.7rem', fontWeight: 700 }}>
              {formatRendimiento(current.rendimiento)} Km/L
            </span>
          )}
        </div>
      </td>
      <td style={{ padding: '0.75rem 0.6rem' }}>
        <div style={{ display:'flex', flexDirection:'column' }}>
          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.8rem' }}>{fmt(current.litros)} <small style={{ color:'var(--text-secondary)' }}>L</small></span>
          {!hasPrevious ? (
            <span style={{ fontSize:'0.55rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Sin registros previos</span>
          ) : (
            <span style={{ fontSize:'0.58rem', fontWeight: 700, color: diffLts > 0 ? '#f87171' : '#4ade80', display: 'flex', alignItems: 'center', gap: '2px' }}>
              {diffLts > 0 ? '↑ +' : '↓ '}{fmt(Math.abs(diffLts))} L {diffLts > 0 ? 'más' : 'menos'}
            </span>
          )}
        </div>
      </td>
      <td style={{ padding: '0.75rem 0.6rem' }}>
        <div style={{ display:'flex', flexDirection:'column' }}>
          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.8rem' }}>{fmt(current.km)} <small style={{ color:'var(--text-secondary)' }}>Km</small></span>
          {!hasPrevious ? (
            <span style={{ fontSize:'0.55rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Sin registros previos</span>
          ) : (
            <span style={{ fontSize:'0.58rem', fontWeight: 700, color: diffKm > 0 ? '#4ade80' : '#f87171', display: 'flex', alignItems: 'center', gap: '2px' }}>
              {diffKm > 0 ? '↑ +' : '↓ '}{fmt(Math.abs(diffKm))} Km {diffKm > 0 ? 'más' : 'menos'}
            </span>
          )}
        </div>
      </td>
    </tr>
  );
};

const aggregateByBusFull = (cargas) => {
  const map = {};
  for (const c of cargas) {
    const key = c.n_bus?.toString().trim();
    if (!key) continue;
    if (!map[key]) map[key] = { litros: 0, km: 0 };
    map[key].litros += parseFloat(c.litros_cargados) || 0;
    map[key].km += parseFloat(c.km_recorridos) || 0;
  }
  Object.keys(map).forEach(k => {
    map[k].rendimiento = getRendimiento(map[k].km, map[k].litros);
  });
  return map;
};



const CARD_INPUT = {
  background: 'var(--bg-primary)',
  border: '1px solid var(--border-color)',
  borderRadius: '0.5rem',
  padding: '0.45rem 0.75rem',
  color: 'var(--text-primary)',
  fontSize: '0.8rem',
  outline: 'none',
};

const PaginBtn = ({ label, onClick, disabled, active }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      padding: '0.3rem 0.6rem',
      borderRadius: '0.375rem',
      border: 'none',
      cursor: disabled ? 'not-allowed' : 'pointer',
      fontSize: '0.78rem',
      fontWeight: active ? 700 : 500,
      background: active ? '#2563eb' : 'var(--bg-secondary)',
      color:      active ? '#fff'    : (disabled ? '#cbd5e1' : '#64748b'),
      transition: 'all 0.15s',
      boxShadow:  active ? '0 0 10px rgba(37,99,235,0.35)' : 'none',
    }}
  >
    {label}
  </button>
);

/* ─── Main component ────────────────────────────────────────────────────── */

const CombustibleDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [data, setData]                   = useState(null);
  const [rawData, setRawData]             = useState([]);   // flat List[PetroleoEntry]
  const [rutas, setRutas]                 = useState([]);
  const [activeTab, setActiveTab]         = useState(null);
  const [filteredBest, setFilteredBest]   = useState([]);
  const [filteredWorst, setFilteredWorst] = useState([]);
  const [dailyComp, setDailyComp]         = useState([]);
  const [scaniaRendimientos, setScaniaRendimientos] = useState({});
  const [loadingDaily, setLoadingDaily]   = useState(false);
  const [availableClases, setAvailableClases] = useState([]);
  const [activeClase, setActiveClase]     = useState(null);
  
  // New filtered state for stats and chart
  const [filteredData, setFilteredData]   = useState(null);
  const [compDates, setCompDates]         = useState({ latest: '', prev: '' });

  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(queryParams.get('start') || start);
  const [endDate, setEndDate]     = useState(queryParams.get('end') || end);

  /* ──────────────────────────────────────────────────────────────────────
   * extractRutas — deriva rutas únicas del campo rutas_realizadas de cada
   * PetroleoEntry. Solo incluye rutas que tienen al menos un registro en el
   * rango de fechas ya filtrado por el backend.
   * ─────────────────────────────────────────────────────────────────────── */
  const extractRutas = (cargas, clasificacion = null) => {
    const set = new Set();
    for (const c of (cargas || [])) {
      if (clasificacion && c.clasificacion_ruta !== clasificacion) continue;
      const raw = c.rutas_realizadas?.toString().trim();
      if (!raw) continue;
      raw.split(/[,;]+/).map(r => r.trim()).filter(Boolean).forEach(r => set.add(r));
    }
    return Array.from(set).sort();
  };

  const extractClases = (cargas) => {
    const set = new Set();
    for (const c of (cargas || [])) {
      const cls = c.clasificacion_ruta?.toString().trim();
      if (cls) {
        // Normalización: Internacional, Santiago, Rural, etc.
        set.add(cls.charAt(0).toUpperCase() + cls.slice(1).toLowerCase());
      }
    }
    return Array.from(set).sort();
  };

  /* ──────────────────────────────────────────────────────────────────────
   * applyRuta — filtra datos_por_bus a los buses que hicieron esa ruta
   * usando el rawData local (sin llamada extra al backend).
   * ─────────────────────────────────────────────────────────────────────── */
  const applyFilters = (clase, ruta, freshAggregated, freshRaw) => {
    const source    = freshAggregated || data;
    const sourceRaw = freshRaw        || rawData;
    if (!source || !sourceRaw) return;

    let filteredBusesRaw = sourceRaw;
    
    // 1. Filtrar por Clase
    if (clase) {
      filteredBusesRaw = filteredBusesRaw.filter(c => {
        const cCls = c.clasificacion_ruta?.trim();
        if (!cCls) return false;
        return (cCls.charAt(0).toUpperCase() + cCls.slice(1).toLowerCase()) === clase;
      });
    }
    
    // 2. Filtrar por Ruta
    if (ruta) {
      filteredBusesRaw = filteredBusesRaw.filter(c => {
        const parts = (c.rutas_realizadas || '').split(/[,;]+/).map(r => r.trim());
        return parts.includes(ruta);
      });
    }



    const busSet = new Set(filteredBusesRaw.map(c => c.n_bus?.toString().trim()).filter(Boolean));

    const finalBuses = (clase || ruta)
      ? source.datos_por_bus.filter(b => busSet.has(b.n_bus.toString().trim()))
      : source.datos_por_bus;

    // Calcular nuevos totales filtrados
    const totalLitros = finalBuses.reduce((acc, b) => acc + b.litros, 0);
    const totalKm     = finalBuses.reduce((acc, b) => acc + b.km, 0);
    const totalGasto  = finalBuses.reduce((acc, b) => acc + b.gasto, 0);
    
    setFilteredData({
      ...source,
      datos_por_bus: finalBuses,
      litros_consumidos_totales: parseFloat(totalLitros.toFixed(2)),
      kilometro_recorrido_totales: parseFloat(totalKm.toFixed(2)),
      gasto_total: parseFloat(totalGasto.toFixed(2)),
      rendimiento_total: totalLitros > 0 ? parseFloat((totalKm / totalLitros).toFixed(2)) : 0,
    });

    const withRend = finalBuses.filter(isValidRendimiento);
    const sorted   = [...withRend].sort((a, b) => b.rendimiento - a.rendimiento);
    setFilteredBest([...sorted].slice(0, 6));
    setFilteredWorst([...sorted].reverse().slice(0, 6));
  };

  /* ── Aggregate flat carga list ── */
  const aggregateData = (cargas) => {
    if (!Array.isArray(cargas) || cargas.length === 0) return null;
    const map = {};
    let totalLitros = 0, totalKm = 0, totalGasto = 0;

    for (const c of cargas) {
      const key     = c.n_bus?.toString().trim() || 'SIN_BUS';
      const litros  = parseFloat(c.litros_cargados) || 0;
      const km      = parseFloat(c.km_recorridos) || 0;
      const gasto   = parseFloat(c.total_precio) || 0;
      
      const trips     = c.viajes || [];
      const firstTrip = trips[0] || {};
      const cond      = firstTrip.conductor1?.trim() || firstTrip.conductor2?.trim() || '—';

      if (!map[key]) {
        map[key] = { n_bus: key, patente: c.patente?.trim().toUpperCase() || '', litros: 0, km: 0, gasto: 0, conductor: cond, bus_id: c.bus_id };
      }
      map[key].litros += litros;
      map[key].km     += km;
      map[key].gasto  += gasto;
      if (map[key].conductor === '—' && cond !== '—') map[key].conductor = cond;
      totalLitros += litros;
      totalKm     += km;
      totalGasto  += gasto;
    }

    const datos_por_bus = Object.values(map).map(b => ({
      ...b,
      litros:      parseFloat(b.litros.toFixed(2)),
      km:          parseFloat(b.km.toFixed(2)),
      gasto:       parseFloat(b.gasto.toFixed(2)),
      rendimiento: parseFloat(getRendimiento(b.km, b.litros).toFixed(2)),
    }));

    return {
      datos_por_bus,
      litros_consumidos_totales:  parseFloat(totalLitros.toFixed(2)),
      kilometro_recorrido_totales: parseFloat(totalKm.toFixed(2)),
      gasto_total:                 parseFloat(totalGasto.toFixed(2)),
      rendimiento_total:           totalLitros > 0 ? parseFloat((totalKm / totalLitros).toFixed(2)) : 0,
    };
  };

  /* ── Fetch all data ── */
  const fetchData = async () => {
    setLoading(true);
    setLoadingDaily(true);
    setError(null);
    try {
      // Calculamos un rango extendido (14 días extra atrás) para tener base de comparación real
      const dStart = new Date(startDate);
      dStart.setDate(dStart.getDate() - 14);
      const fetchStart = dStart.toISOString().split('T')[0];

      // UNA SOLA LLAMADA AL BACKEND con rango extendido y LÍMITE ALTO para evitar recortes de paginación
      const [response, scaniaResponse] = await Promise.all([
        getGeneralReport(fetchStart, endDate, 10000),
        getScaniaReport(null, startDate, endDate),
      ]);
      const raw = (Array.isArray(response) ? response : []).filter(c => {
        const num = Number(c.n_bus);
        return !isNaN(num) && num !== 1 && num < 1000;
      });
      setScaniaRendimientos(buildScaniaRendimientoMap(scaniaResponse?.data || []));
      
      // Filtramos los datos para la vista general (solo lo que el usuario pidió)
      const visibleData = raw.filter(c => {
        const d = c.fecha_hora_carga?.split('T')[0];
        return d >= startDate && d <= endDate;
      });

      const aggregated = aggregateData(visibleData);
      setRawData(visibleData);
      setData(aggregated);

      // --- PROCESAMIENTO DE COMPARATIVA SEMANAL (Usando el rango extendido) ---
      if (raw.length > 0) {
        // Usamos la fecha de fin seleccionada como ancla
        const anchorDate = new Date(endDate);
        
        // Periodo Actual: Últimos 7 días del rango
        const week1End = new Date(anchorDate);
        const week1Start = new Date(anchorDate);
        week1Start.setDate(week1Start.getDate() - 6);
        
        // Periodo Anterior: 7 días inmediatamente anteriores a la semana 1
        const week2End = new Date(week1Start);
        week2End.setDate(week2End.getDate() - 1);
        const week2Start = new Date(week2End);
        week2Start.setDate(week2Start.getDate() - 6);

        const dataWeek1 = raw.filter(c => {
          const d = new Date(c.fecha_hora_carga?.split('T')[0]);
          return d >= week1Start && d <= week1End;
        });
        const dataWeek2 = raw.filter(c => {
          const d = new Date(c.fecha_hora_carga?.split('T')[0]);
          return d >= week2Start && d <= week2End;
        });

        const aggW1 = aggregateByBusFull(dataWeek1);
        const aggW2 = aggregateByBusFull(dataWeek2);

        const allBuses = [...new Set([...Object.keys(aggW1), ...Object.keys(aggW2)])];
        const comparison = allBuses.map(bus => ({
          bus,
          current: aggW1[bus] || { litros: 0, km: 0, rendimiento: 0 },
          previous: aggW2[bus] || { litros: 0, km: 0, rendimiento: 0 }
        }))
        .filter(c => c.current.litros > 0) // Solo buses con actividad actual
        .map(c => {
          // Si no hay datos previos, lo marcamos para el render
          return {
            ...c,
            hasPrevious: c.previous.litros > 0
          };
        });

        setDailyComp(comparison.sort((a,b) => b.current.litros - a.current.litros));
        setCompDates({ 
          latest: `Últimos 7 días`, 
          prev: `7 días Anteriores` 
        });
      } else {
        setDailyComp([]);
      }
      // -----------------------------------------------------------------------

      const clases = extractClases(visibleData);
      const routes = extractRutas(visibleData);
      
      setAvailableClases(clases);
      setRutas(routes);
      
      if (aggregated) {
        const withRend = aggregated.datos_por_bus.filter(isValidRendimiento);
        const sorted   = [...withRend].sort((a, b) => b.rendimiento - a.rendimiento);
        setFilteredBest(sorted.slice(0, 6));
        setFilteredWorst([...sorted].reverse().slice(0, 6));
      }
    } catch (err) {
      setError('Error al conectar con el servidor.');
      console.error(err);
    } finally {
      setLoading(false);
      setLoadingDaily(false);
    }
  };



  const aggregateByBusMinimal = (cargas) => {
    const map = {};
    for (const c of cargas) {
      const key = c.n_bus?.toString().trim();
      if (!key) continue;
      if (!map[key]) map[key] = { litros: 0, km: 0 };
      map[key].litros += parseFloat(c.litros_cargados) || 0;
      map[key].km += parseFloat(c.km_recorridos) || 0;
    }
    Object.keys(map).forEach(k => {
      map[k].rendimiento = getRendimiento(map[k].km, map[k].litros);
    });
    return map;
  };

  useEffect(() => { 
    fetchData(); 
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

  // Tab change es instantáneo — filtra del rawData local (sin llamada al backend)
  const handleClaseChange = (clase) => {
    const val = clase === "" ? null : clase;
    setActiveClase(val);
    setActiveTab(null); // Reset ruta when class changes
    
    // Update available routes for this class
    const filteredRoutes = extractRutas(rawData, val);
    setRutas(filteredRoutes);
    
    applyFilters(val, null, null, null);
  };

  const handleTabChange = (ruta) => {
    const val = ruta === "" ? null : ruta;
    if (val === activeTab) return;
    setActiveTab(val);
    applyFilters(activeClase, val, null, null);
  };

  const handleSearch = (e) => { e.preventDefault(); fetchData(); };

  const handleExport = () => {
    if (!data) return;
    const headers = ['Bus', 'Patente', 'Conductor', 'Litros', 'Km', 'Rendimiento'];
    const rows    = data.datos_por_bus.map(b => [b.n_bus, b.patente, b.conductor, b.litros, b.km, b.rendimiento]);
    const csv     = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob    = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link    = document.createElement('a');
    link.href     = URL.createObjectURL(blob);
    link.download = `reporte_${startDate}_${endDate}.csv`;
    link.click();
  };

  const chartData = ((filteredData || data)?.datos_por_bus || [])
    .filter(isValidRendimiento)
    .sort((a, b) => {
      const nA = parseInt(a.n_bus) || 0;
      const nB = parseInt(b.n_bus) || 0;
      return nA - nB;
    })
    .slice(0, 20)
    .map(b => ({
      ...b,
      rendimiento: b.rendimiento > 0 ? b.rendimiento : null,
      litros: b.litros > 0 ? b.litros : null
    }));

  /* ─── Render ──────────────────────────────────────────────────────────── */
  return (
    <div style={{
      background: 'var(--bg-primary)',
      minHeight: '100%',
      padding: '2rem',
      fontFamily: "'Inter', sans-serif",
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative Blobs for elegance */}
      <div style={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)', zIndex: 0 }}></div>
      <div style={{ position: 'absolute', bottom: -150, left: -50, width: 500, height: 500, background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)', zIndex: 0 }}></div>

      <div style={{ position: 'relative', zIndex: 1 }}>


      {/* ── HEADER ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem' }}>
        <PageTitle icon={Fuel} title="Dashboard de Combustible" subtitle="Análisis operativo y eficiencia de la flota" color="#3b82f6" />
        <button
          onClick={handleExport}
          disabled={loading || !data}
          style={{
            background: 'transparent', border: '1px solid rgba(59,130,246,0.4)',
            color: '#60a5fa', padding: '0.55rem 1.25rem', borderRadius: '0.625rem',
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
            fontSize: '0.875rem', fontWeight: 600, opacity: (loading || !data) ? 0.5 : 1,
            transition: 'all 0.2s',
          }}
        >
          <Download size={16} /> Exportar Reporte
        </button>
      </div>

      {/* ── FILTERS ── */}
      <div style={{ ...CARD, marginBottom: '1.5rem', padding: '1.25rem' }}>
        <form
          onSubmit={handleSearch}
          className="flex flex-wrap gap-6 items-end"
        >
          {/* Dates */}
          <div style={{ flex: 1 }}>
            <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.5rem' }}>
              Rango de Fechas para Consulta
            </label>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div 
                style={{ flex: 1, display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input[type="date"]');
                  if (input) { try { input.showPicker(); } catch (err) {} }
                }}
              >
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ ...INPUT, padding: '0.5rem 0.75rem', cursor: 'pointer' }} />
              </div>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 800 }}>a</span>
              <div 
                style={{ flex: 1, display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input[type="date"]');
                  if (input) { try { input.showPicker(); } catch (err) {} }
                }}
              >
                <input type="date" value={endDate}   onChange={e => setEndDate(e.target.value)}   style={{ ...INPUT, padding: '0.5rem 0.75rem', cursor: 'pointer' }} />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              background: '#2563eb', border: 'none', color: '#fff',
              padding: '0.65rem 2.5rem', borderRadius: '0.625rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '0.6rem',
              fontSize: '0.875rem', fontWeight: 700, opacity: loading ? 0.7 : 1, height: 44,
              boxShadow: '0 0 20px rgba(37,99,235,0.3)',
              transition: 'all 0.2s',
            }}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            Actualizar Datos
          </button>
        </form>
      </div>

      {/* ── CHART + STATS SIDE BY SIDE ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-5 gap-6 mb-6">
        {/* Chart */}
        <div className="lg:col-span-3 xl:col-span-4" style={CARD}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1rem', margin: 0 }}>Tendencia de Flota</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.2rem 0 0' }}>Rendimiento vs Consumo (Top 20 unidades)</p>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              {[{ label: 'Km/L', color: '#3b82f6' }, { label: 'Litros', color: '#10b981' }].map(({ label, color }) => (
                <span key={label} style={{ fontSize: '0.7rem', fontWeight: 700, color, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, display: 'inline-block' }} /> {label}
                </span>
              ))}
            </div>
          </div>

          <div style={{ height: 300, cursor: 'pointer' }}>
            {loading ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Loader2 size={32} className="animate-spin" style={{ color: '#3b82f6' }} />
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <LineChart 
                  data={chartData} 
                  onClick={(e) => {
                    if (e && e.activeLabel) {
                      navigate(`/combustible/bus/${e.activeLabel}?start=${startDate}&end=${endDate}`, { state: { from: location.pathname } });
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                  <XAxis dataKey="n_bus" axisLine={false} tickLine={false} tick={{ fill: '#334155', fontSize: 10 }} dy={10} />
                  <YAxis yAxisId="left"  axisLine={false} tickLine={false} tick={{ fill: '#334155', fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#334155', fontSize: 10 }} />
                  <Tooltip 
                    contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 14, color: 'var(--text-primary)', fontSize: 12, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', backdropFilter: 'blur(8px)' }}
                    itemStyle={{ fontWeight: 700 }}
                  />
                  <Line yAxisId="left"  type="monotone" dataKey="rendimiento" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#3b82f6', strokeWidth: 0 }} connectNulls={true} />
                  <Line yAxisId="right" type="monotone" dataKey="litros"      stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={false} connectNulls={true} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: '0.9rem' }}>
                No hay datos para mostrar en este rango
              </div>
            )}
          </div>
        </div>

        {/* Stats column */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <StatCard icon={Fuel}  label="Litros Totales" value={(filteredData || data)?.litros_consumidos_totales?.toLocaleString('es-CL') ?? '0'}  unit="Lts" color="#3b82f6" loading={loading} />
          <StatCard icon={Route} label="Km Recorridos"  value={(filteredData || data)?.kilometro_recorrido_totales?.toLocaleString('es-CL') ?? '0'} unit="Km"  color="#8b5cf6" loading={loading} />
          <StatCard
            icon={Gauge}
            label="Eficiencia"
            value={formatRendimiento((filteredData || data)?.rendimiento_total)}
            unit={isValidRendimiento({ rendimiento: (filteredData || data)?.rendimiento_total }) ? 'Km/L' : ''}
            color="#10b981"
            loading={loading}
          />
        </div>
      </div>



      {/* ── DAILY COMPARISON & EFFICIENCY SIDE BY SIDE ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[1.25rem] items-start mb-[1.5rem]">
        
        {/* Daily Comparison (Narrower) */}
        <div className="lg:col-span-5" style={{ ...CARD }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={16} style={{ color: '#3b82f6' }} />
            </div>
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700, margin: 0 }}>Evolución: {compDates.latest} vs {compDates.prev}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.7rem', margin: 0 }}>Diferencia operativa versus día anterior</p>
            </div>
            <button
              onClick={() => navigate(`/combustible/evolucion-auditoria?start=${startDate}&end=${endDate}`)}
              style={{
                marginLeft: 'auto',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                color: '#2563eb',
                borderRadius: '0.6rem',
                padding: '0.45rem 0.65rem',
                fontSize: '0.7rem',
                fontWeight: 900,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <Eye size={14} /> Auditar
            </button>
          </div>

          <div style={{ overflowX:'auto' }}>
             <table style={{ width: '100%', borderCollapse: 'collapse' }}>
               <thead>
                 <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                   {['Unidad', 'Gasto (L)', 'Recorrido (Km)'].map((h, i) => (
                     <th key={i} style={{ textAlign: 'left', color: '#1e293b', fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', paddingBottom: '0.75rem' }}>{h}</th>
                   ))}
                 </tr>
               </thead>
               <tbody>
                 {loadingDaily ? (
                   Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan="3" style={{ padding: '0.5rem 0' }}><Skeleton h={35} /></td></tr>)
                 ) : dailyComp.length === 0 ? (
                   <tr><td colSpan="3" style={{ textAlign: 'center', color: '#334155', padding: '2rem 0', fontSize: '0.8rem' }}>Sin actividad hoy o ayer</td></tr>
                 ) : (
                   dailyComp.slice(0, 10).map(c => (
                     <WeeklyComparisonRow 
                       key={c.bus} 
                       bus={c.bus} 
                       previous={c.previous} 
                       current={c.current} hasPrevious={c.hasPrevious} 
                       colorFn={(r) => r < 2.5 ? '#f87171' : r < 3.2 ? '#f59e0b' : '#4ade80'}
                       navigate={navigate}
                       startDate={startDate}
                       endDate={endDate}
                     />
                   ))
                 )}
               </tbody>
             </table>
          </div>
          {dailyComp.length > 10 && (
            <p style={{ color: '#334155', fontSize: '0.65rem', marginTop: '0.75rem', textAlign: 'center', fontStyle: 'italic' }}>
              Mostrando las 10 unidades con más actividad semanal
            </p>
          )}
        </div>

        {/* Efficiency Table (Wider) */}
        <div className="lg:col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <EfficiencyTable
            title="Top Mejores Rendimientos"
            subtitle="Mayor eficiencia Km/L"
            iconColor="#10b981"
            Icon={Award}
            buses={filteredBest}
            loading={loading}
            navigate={navigate}
            colorFn={() => '#10b981'}
            startDate={startDate}
            endDate={endDate}
            scaniaRendimientos={scaniaRendimientos}
          />
          <EfficiencyTable
            title="Top Peores Rendimientos"
            subtitle="Menor eficiencia Km/L"
            iconColor="#f87171"
            Icon={AlertTriangle}
            buses={filteredWorst}
            loading={loading}
            navigate={navigate}
            colorFn={(r) => r < 2.5 ? '#f87171' : '#f59e0b'}
            startDate={startDate}
            endDate={endDate}
            scaniaRendimientos={scaniaRendimientos}
          />
        </div>
      </div>



      {/* ── ERROR TOAST ── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', background: '#1e0a0a', border: '1px solid #7f1d1d', borderRadius: '0.875rem', padding: '0.875rem 1.25rem', color: '#fca5a5', fontSize: '0.85rem', fontWeight: 600, zIndex: 100, backdropFilter: 'blur(12px)' }}
          >
            ⚠️ {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── KEYFRAME for skeleton ── */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50%       { opacity: 1;   }
        }
      `}</style>
      </div>
    </div>
  );
};

export default CombustibleDashboard;
