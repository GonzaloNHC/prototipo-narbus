import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer, Tooltip, Legend, Bar, XAxis, YAxis,
  CartesianGrid, ComposedChart, Cell, LabelList
} from 'recharts';
import {
  Loader2, TrendingUp, Calendar,
  CheckCircle2, Bus as BusIcon, Clock, ShieldCheck, Search, Link2, Monitor, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getScaniaReport } from '../services/combustibleService';
import { getLastWeekDateRange, getPreviousDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';

const CombustibleScaniaComparativa = () => {
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [busList, setBusList] = useState([]);
  const [selectedUnits, setSelectedUnits] = useState([]);

  // FECHAS MASTER
  const lastWeek = getLastWeekDateRange();
  const previousWeek = getPreviousDateRange(lastWeek.start, lastWeek.end);
  const [date1, setDate1] = useState({ start: lastWeek.start, end: lastWeek.end });
  const [date2, setDate2] = useState({ start: previousWeek.start, end: previousWeek.end });

  // CACHE DE DATOS BRUTOS
  const [rawResults, setRawResults] = useState({ r1: [], r2: [] });
  const [activeMetric, setActiveMetric] = useState('distancia_km');
  const [ralentiThreshold, setRalentiThreshold] = useState(20);

  const metricsConfig = [
    { key: 'distancia_km', name: 'DISTANCIA (Km)', color1: '#3b82f6', color2: '#10b981' },
    { key: 'consumo_diesel_total_litros', name: 'CONSUMO (L)', color1: '#14b8a6', color2: '#f59e0b' },
    { key: 'consumo_medio_km_l', name: 'RENDIMIENTO (Km/L)', color1: '#3b82f6', color2: '#f43f5e' },
    { key: 'ralenti_pct', name: 'RALENTÍ (%)', color1: '#6366f1', color2: '#f97316' },
    { key: 'driver_support_pct', name: 'DRIVER SUPPORT (%)', color1: '#10b981', color2: '#6366f1' },
  ];

  const parseStr = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const formatStr = (d) => { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const getDays = (s, e) => {
    const start = parseStr(s); const end = parseStr(e);
    return Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  };

  useEffect(() => {
    const days = getDays(date1.start, date1.end);
    if (days >= 1) {
      const s2 = parseStr(date2.start);
      const e2 = new Date(s2); e2.setDate(e2.getDate() + (days - 1));
      setDate2(prev => ({ ...prev, end: formatStr(e2) }));
    }
  }, [date1, date2.start]);

  useEffect(() => {
    if (date1.start && date1.end) {
      try {
        localStorage.setItem('global_fecha_inicio', date1.start);
        localStorage.setItem('global_fecha_fin', date1.end);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [date1.start, date1.end]);

  useEffect(() => {
    const loadBuses = async () => {
      const res = await getScaniaReport(null, date1.start, date1.end);
      if (res?.data) {
        setBusList([...new Set(res.data.filter(b => b.vehiculo && b.vehiculo.toLowerCase() !== 'todos').map(b => b.vehiculo))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })));
      }
    };
    loadBuses();
  }, [date1.start, date1.end]);

  // RESET UMBRAL SI CAMBIA MÉTRICA
  useEffect(() => {
    if (activeMetric !== 'ralenti_pct') {
      setRalentiThreshold(20);
    }
  }, [activeMetric]);

  const handleFetch = async () => {
    if (selectedUnits.length === 0) return;
    setLoading(true);
    try {
      const [res1, res2] = await Promise.all([
        Promise.all(selectedUnits.map(u => getScaniaReport(u, date1.start, date1.end))),
        Promise.all(selectedUnits.map(u => getScaniaReport(u, date2.start, date2.end)))
      ]);
      setRawResults({ r1: res1, r2: res2 });
      setHasSearched(true);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const chartData = useMemo(() => {
    if (!hasSearched) return [];
    const duration = getDays(date1.start, date1.end);
    const data = [];

    for (let i = 0; i < duration; i++) {
      const d1 = parseStr(date1.start); d1.setDate(d1.getDate() + i);
      const d2 = parseStr(date2.start); d2.setDate(d2.getDate() + i);
      const label = `${d1.getDate()}/${d1.getMonth() + 1} vs ${d2.getDate()}/${d2.getMonth() + 1}`;
      const entry = { label, originalDate1: formatStr(d1), originalDate2: formatStr(d2) };

      selectedUnits.forEach((bus, bIdx) => {
        // VALIDACIÓN ESTRICTA: Fecha Y Bus deben coincidir
        const findRow = (results, date) => {
          const res = results[bIdx]?.data || [];
          return res.find(r => r.fecha_reporte === date && (String(r.vehiculo) === String(bus) || String(r.patente) === String(bus)));
        };

        const mapVal = (row) => {
          if (!row) return 0;
          return parseFloat(row[activeMetric] || row[activeMetric.replace('diesel_', '')] || row[activeMetric.replace('_litros', '')]) || 0;
        };

        entry[`${bus}_P1`] = mapVal(findRow(rawResults.r1, entry.originalDate1));
        entry[`${bus}_P2`] = mapVal(findRow(rawResults.r2, entry.originalDate2));
      });
      data.push(entry);
    }

    // FILTRAR DÍAS SIN DATOS (Eliminar huecos vacíos)
    return data.filter(entry => {
      return selectedUnits.some(bus => (entry[`${bus}_P1`] > 0) || (entry[`${bus}_P2`] > 0));
    });
  }, [rawResults, activeMetric, hasSearched, selectedUnits, date1, date2]);

  return (
    <div className="w-full min-h-screen flex flex-col gap-6 p-4 md:p-8 bg-[var(--bg-primary)]">
      {/* HEADER ROW - FULL WIDTH */}
      <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
        <PageTitle icon={Monitor} title="Comparativa Scania" subtitle="Contraste técnico de rendimiento entre periodos" color="#3b82f6" />
        <div className="flex items-center gap-2 px-4 py-2 bg-[var(--bg-secondary)]/50 backdrop-blur-md rounded-2xl border border-white/5 text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-widest">
          <ShieldCheck size={14} className="text-blue-500" />
          Análisis Técnico de Rendimiento
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
          {/* SIDEBAR - FILTERS */}
          <div className="w-full xl:w-72 flex-shrink-0">
            <div className="xl:sticky xl:top-6 space-y-4">
              <div className="bg-[var(--card-bg)]/80 backdrop-blur-xl p-6 rounded-[2.5rem] border border-white/5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.3)] space-y-6">
                <div>
                  <p className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-[0.2em] mb-4 pl-1">Seleccionar Buses</p>
                  <div className="max-h-[350px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                    {busList.map(b => (
                      <button
                        key={b}
                        onClick={() => setSelectedUnits(prev => prev.includes(b) ? prev.filter(u => u !== b) : [...prev, b])}
                        className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${selectedUnits.includes(b)
                          ? 'bg-blue-600 border-blue-500 text-white shadow-[0_10px_20px_-5px_rgba(37,99,235,0.4)] scale-[1.02]'
                          : 'bg-[var(--bg-secondary)]/50 border-white/5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:border-white/10 hover:translate-x-1'
                          }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${selectedUnits.includes(b) ? 'bg-white/20' : 'bg-blue-500/10 text-blue-500'}`}>
                            <BusIcon size={14} />
                          </div>
                          <span className="text-[11px] font-black uppercase">Bus {b}</span>
                        </div>
                        {selectedUnits.includes(b) && <CheckCircle2 size={14} />}
                      </button>
                    ))}
                  </div>
                </div>
                <AnimatePresence>
                  {activeMetric === 'ralenti_pct' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0, marginTop: 0 }}
                      animate={{ height: 'auto', opacity: 1, marginTop: 16 }}
                      exit={{ height: 0, opacity: 0, marginTop: 0 }}
                      className="bg-[var(--bg-secondary)] p-4 rounded-2xl border border-[var(--border-color)] overflow-hidden"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle size={14} className="text-amber-500" />
                        <span className="text-[10px] font-black text-[var(--text-secondary)] uppercase">Umbral Ralentí (%)</span>
                      </div>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={ralentiThreshold}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                          setRalentiThreshold(val);
                        }}
                        className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] p-2 rounded-xl text-center font-black text-xs text-[var(--text-primary)] outline-none focus:border-blue-500 transition-all"
                      />
                      <p className="text-[8px] text-[var(--text-secondary)] mt-2 font-bold uppercase opacity-50 text-center">Ajuste técnico de auditoría</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button onClick={handleFetch} disabled={loading || selectedUnits.length === 0} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-[9px] tracking-widest shadow-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2 active:scale-95">
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <TrendingUp size={16} />}
                  Generar Auditoría
                </button>
              </div>
            </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex-grow space-y-6">
            <div className="bg-[var(--card-bg)]/80 backdrop-blur-xl p-4 rounded-[2rem] border border-white/5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.1)] flex items-center gap-4 overflow-x-auto no-scrollbar">
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl"><ShieldCheck size={20} /></div>
              <div className="flex gap-2 min-w-max">
                {metricsConfig.map(m => (
                  <button
                    key={m.key}
                    onClick={() => setActiveMetric(m.key)}
                    className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase transition-all duration-300 border-2 ${activeMetric === m.key
                      ? 'bg-blue-600 border-blue-500 text-white shadow-[0_8px_15px_-5px_rgba(37,99,235,0.4)]'
                      : 'bg-[var(--bg-secondary)]/50 border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
                      }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--card-bg)]/80 backdrop-blur-xl p-6 rounded-[2.5rem] border border-white/5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.1)]">
              <div className="space-y-4 border-l-4 border-blue-500 pl-6">
                <span className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-[0.2em]">Periodo A (Referencia)</span>
                <div className="flex items-center gap-2 bg-[var(--bg-secondary)]/50 p-2.5 rounded-2xl border border-white/5">
                  <div 
                    className="flex-1 flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                    onClick={(e) => {
                      const input = e.currentTarget.querySelector('input[type="date"]');
                      if (input) { try { input.showPicker(); } catch (err) {} }
                    }}
                  >
                    <Calendar size={18} className="text-blue-500" style={{ pointerEvents: 'none' }} />
                    <input type="date" value={date1.start} onChange={e => setDate1({ ...date1, start: e.target.value })} className="bg-transparent border-none p-0 text-[12px] font-black w-full focus:ring-0 text-[var(--text-primary)] cursor-pointer" />
                  </div>
                  <span className="text-[var(--text-secondary)]/30 font-bold">/</span>
                  <div 
                    className="flex-1 flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                    onClick={(e) => {
                      const input = e.currentTarget.querySelector('input[type="date"]');
                      if (input) { try { input.showPicker(); } catch (err) {} }
                    }}
                  >
                    <Calendar size={18} className="text-blue-500" style={{ pointerEvents: 'none' }} />
                    <input type="date" value={date1.end} onChange={e => setDate1({ ...date1, end: e.target.value })} className="bg-transparent border-none p-0 text-[12px] font-black w-full focus:ring-0 text-[var(--text-primary)] cursor-pointer" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-l-4 border-emerald-500 pl-6">
                <span className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-[0.2em]">Periodo B (Contraste)</span>
                <div 
                  className="flex items-center justify-between gap-4 bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/10 cursor-pointer hover:bg-emerald-500/10 transition-all"
                  onClick={(e) => {
                    const input = e.currentTarget.querySelector('input[type="date"]');
                    if (input && e.target !== input) { try { input.showPicker(); } catch (err) {} }
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-emerald-500" style={{ pointerEvents: 'none' }} />
                    <input type="date" value={date2.start} onChange={e => setDate2({ ...date2, start: e.target.value })} className="bg-transparent border-none p-0 text-[12px] font-black text-emerald-500 w-32 focus:ring-0 cursor-pointer" />
                  </div>
                  <div className="text-[9px] font-black text-emerald-500 bg-emerald-500/10 px-4 py-2 rounded-full flex items-center gap-2 shadow-sm" style={{ pointerEvents: 'none' }}><Link2 size={12} /> {getDays(date1.start, date1.end)} DÍAS LOCK</div>
                </div>
              </div>
            </div>

            <div className="bg-[var(--card-bg)]/80 backdrop-blur-xl rounded-[2.5rem] border border-white/5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.3)] p-6 md:p-10 min-h-[500px]">
              {hasSearched ? (
                <div className="space-y-10">
                  <div className="h-[450px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chartData} margin={{ top: 20, right: 10, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 900 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 700 }} />
                        <Tooltip
                          cursor={{ fill: 'var(--bg-secondary)' }}
                          contentStyle={{ borderRadius: '25px', background: 'var(--card-bg)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', shadow: '0 25px 50px -12px rgb(0 0 0 / 0.5)', fontSize: '11px', fontWeight: 900 }}
                        />
                        <Legend verticalAlign="top" align="center" iconType="circle" wrapperStyle={{ paddingBottom: '30px', fontSize: '10px', fontWeight: 900 }} />

                        {selectedUnits.map((bus, bIdx) => {
                          const mConfig = metricsConfig.find(m => m.key === activeMetric);
                          const range1 = `${date1.start.split('-').reverse().slice(0, 2).join('/')} al ${date1.end.split('-').reverse().slice(0, 2).join('/')}`;
                          const range2 = `${date2.start.split('-').reverse().slice(0, 2).join('/')} al ${date2.end.split('-').reverse().slice(0, 2).join('/')}`;

                          return (
                            <React.Fragment key={bus}>
                              <Bar
                                dataKey={`${bus}_P1`}
                                name={`Bus ${bus} (${range1})`}
                                radius={[6, 6, 0, 0]}
                                barSize={selectedUnits.length > 2 ? 8 : 20}
                              >
                                {chartData.map((entry, index) => {
                                  const val = entry[`${bus}_P1`];
                                  let fill = mConfig?.color1;
                                  if (activeMetric === 'ralenti_pct' && val > 0) {
                                    fill = val <= ralentiThreshold ? '#10b981' : '#f43f5e';
                                  }
                                  return <Cell key={`cell-p1-${index}`} fill={fill} />;
                                })}
                                <LabelList
                                  dataKey={`${bus}_P1`}
                                  position="insideTop"
                                  content={(props) => {
                                    const { x, y, width, value } = props;
                                    if (!value || value <= 0) return null;
                                    return (
                                      <text x={x + width / 2} y={y + 12} fill="#fff" textAnchor="middle" fontSize={8} fontWeight={900}>
                                        {bus}
                                      </text>
                                    );
                                  }}
                                />
                              </Bar>
                              <Bar
                                dataKey={`${bus}_P2`}
                                name={`Bus ${bus} (${range2})`}
                                radius={[6, 6, 0, 0]}
                                barSize={selectedUnits.length > 2 ? 8 : 20}
                              >
                                {chartData.map((entry, index) => {
                                  const val = entry[`${bus}_P2`];
                                  let fill = mConfig?.color2;
                                  if (activeMetric === 'ralenti_pct' && val > 0) {
                                    fill = val <= ralentiThreshold ? '#10b981' : '#f43f5e';
                                  }
                                  return <Cell key={`cell-p2-${index}`} fill={fill} />;
                                })}
                                <LabelList
                                  dataKey={`${bus}_P2`}
                                  position="insideTop"
                                  content={(props) => {
                                    const { x, y, width, value } = props;
                                    if (!value || value <= 0) return null;
                                    return (
                                      <text x={x + width / 2} y={y + 12} fill="#fff" textAnchor="middle" fontSize={8} fontWeight={900}>
                                        {bus}
                                      </text>
                                    );
                                  }}
                                />
                              </Bar>
                            </React.Fragment>
                          );
                        })}
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Detailed Day-by-Day Audit Table */}
                  <div className="overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/30">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[var(--card-bg)] border-b border-[var(--border-color)]">
                          <th className="p-4 text-[9px] font-black uppercase text-[var(--text-secondary)] tracking-widest">Día / Comparativa</th>
                          <th className="p-4 text-[9px] font-black uppercase text-[var(--text-secondary)] tracking-widest">Unidad</th>
                          <th className="p-4 text-[9px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-right">P1 ({date1.start.split('-').reverse().slice(0, 2).join('/')})</th>
                          <th className="p-4 text-[9px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-right">P2 ({date2.start.split('-').reverse().slice(0, 2).join('/')})</th>
                          <th className="p-4 text-[9px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-center">Auditoría Diaria</th>
                        </tr>
                      </thead>
                      <tbody>
                        {chartData.map((day, dIdx) => (
                          <React.Fragment key={dIdx}>
                            {selectedUnits.map((bus, bIdx) => {
                              const v1 = day[`${bus}_P1`] || 0;
                              const v2 = day[`${bus}_P2`] || 0;

                              const getColor = (v) => v > 0 ? (v <= ralentiThreshold ? 'text-emerald-500' : 'text-red-500') : 'text-[var(--text-secondary)] opacity-30';
                              const getBg = (v) => v > 0 ? (v <= ralentiThreshold ? 'bg-emerald-500/10' : 'bg-red-500/10') : 'bg-gray-500/5';

                              return (
                                <tr key={`${dIdx}-${bus}`} className={`hover-row border-b border-[var(--border-color)]/50 transition-colors ${bIdx === 0 ? 'border-t-2 border-[var(--border-color)]' : ''}`}>
                                  {bIdx === 0 && (
                                    <td rowSpan={selectedUnits.length} className="p-4 align-top">
                                      <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-[var(--text-primary)] uppercase">{day.label}</span>
                                        <span className="text-[7px] font-bold text-[var(--text-secondary)] mt-1 uppercase opacity-50">Día {dIdx + 1} del Ciclo</span>
                                      </div>
                                    </td>
                                  )}
                                  <td className="p-4">
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded bg-blue-600/10 text-blue-500 flex items-center justify-center font-black text-[8px]">
                                        {bus}
                                      </div>
                                      <span className="text-[10px] font-bold text-[var(--text-secondary)]">BUS {bus}</span>
                                    </div>
                                  </td>
                                  <td className={`p-4 text-[10px] font-black text-right ${getColor(v1)}`}>
                                    {v1 > 0 ? `${v1.toFixed(2)}%` : '---'}
                                  </td>
                                  <td className={`p-4 text-[10px] font-black text-right ${getColor(v2)}`}>
                                    {v2 > 0 ? `${v2.toFixed(2)}%` : '---'}
                                  </td>
                                  <td className="p-4 text-center">
                                    <div className="flex gap-1 justify-center">
                                      {v1 > 0 && (
                                        <div className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase ${getBg(v1)} ${getColor(v1)}`}>
                                          {v1 <= ralentiThreshold ? 'OK P1' : 'ALERTA P1'}
                                        </div>
                                      )}
                                      {v2 > 0 && (
                                        <div className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase ${getBg(v2)} ${getColor(v2)}`}>
                                          {v2 <= ralentiThreshold ? 'OK P2' : 'ALERTA P2'}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="w-full h-[400px] flex flex-col items-center justify-center bg-[var(--bg-secondary)] border-2 border-dashed border-[var(--border-color)] rounded-[3.5rem]">
                  <div className="p-6 bg-[var(--card-bg)] rounded-full shadow-sm mb-6"><Monitor size={48} className="text-blue-600" /></div>
                  <p className="text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-widest text-center max-w-xs">
                    Selecciona los buses y pulsa Generar Auditoría para el cara a cara técnico
                  </p>
                </div>
              )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default CombustibleScaniaComparativa;
