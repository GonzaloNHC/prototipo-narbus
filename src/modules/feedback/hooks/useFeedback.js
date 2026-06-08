import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  getFeedbackDashboardFull
} from '../services/feedbackService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';

const API_URL = import.meta.env.VITE_API_URL || '';

const STORAGE_KEYS = {
  FECHA_INICIO: 'global_fecha_inicio',
  FECHA_FIN: 'global_fecha_fin'
};

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const useFeedback = (options = {}) => {
  const { include_list = true } = options;
  const { inicio, fin } = getLastWeekDateRange();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Data state
  const [feedbacks, setFeedbacks] = useState([]);
  const [stats, setStats] = useState(null);
  const [routeAnalytics, setRouteAnalytics] = useState([]);
  const [conductorAnalytics, setConductorAnalytics] = useState([]);
  const [timeAnalytics, setTimeAnalytics] = useState([]);
  const [timeGeneral, setTimeGeneral] = useState([]);
  const [weekRecent, setWeekRecent] = useState([]);
  const [sourceAnalytics, setSourceAnalytics] = useState([]);
  const [categoryAnalytics, setCategoryAnalytics] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  
  // Catalog state
  const [catalogs, setCatalogs] = useState({
    conductores: [],
    buses: [],
    trayectos: [],
    origenes: [],
    clasificaciones: []
  });

  // Filters state
  const [filters, setFilters] = useState({
    fecha_inicio: inicio,
    fecha_fin: fin,
    conductor: '',
    bus: '',
    ruta: '',
    clasificacion: '',
    contactado: '',
    origen_web: '',
    pasaje: '',
    limit: 20,
    page: 1
  });

  const fetchCatalogs = useCallback(async () => {
    if (catalogs.conductores.length > 0) return; // Ya cargados
    try {
      const [condRes, busRes, trayRes, classRes] = await Promise.all([
        axios.get(`${API_URL}/api/v1/common/conductores`, { headers: getHeaders() }),
        axios.get(`${API_URL}/api/v1/common/buses`, { headers: getHeaders() }),
        axios.get(`${API_URL}/api/v1/common/trayectos-nombres`, { headers: getHeaders() }),
        axios.get(`${API_URL}/api/v1/common/clasificaciones`, { headers: getHeaders() })
      ]);
      
      setCatalogs(prev => ({
        ...prev,
        conductores: [...new Set(condRes.data.map(c => `${c.nombre} ${c.apellido || ''}`.replace(/\s+/g, ' ').trim()))],
        buses: [...new Set(busRes.data.map(b => b.n_bus))],
        trayectos: trayRes.data,
        clasificaciones: classRes.data
      }));
    } catch (err) {
      console.error('Error fetching catalogs:', err);
    }
  }, []);

  const fetchData = useCallback(async (isMounted = { current: true }) => {
    setLoading(true);
    setError(null);
    try {
      const { limit, ...otherFilters } = filters;
      
      const params = Object.fromEntries(
        Object.entries({ ...otherFilters, limit, include_list })
          .filter(([_, v]) => v !== '' && v !== null)
      );

      const res = await getFeedbackDashboardFull(params);
      
      if (!isMounted.current) return;

      setFeedbacks(res.feedbacks || []);
      setStats(res.summary || null);
      setRouteAnalytics(res.by_route || []);
      setConductorAnalytics(res.by_conductor || []);
      setTimeAnalytics(res.by_time || []);
      setTimeGeneral(res.by_time_general || []);
      setWeekRecent(res.by_week_recent || []);
      setSourceAnalytics(res.by_source || []);
      setCategoryAnalytics(res.by_category || []);
      setTotalCount(res.total || 0);
      
      // Update catalogs dynamically from results without blocking/overwriting existing options
      setCatalogs(prev => {
        const mergeUnique = (arr1, arr2) => [...new Set([...arr1, ...arr2])].sort();
        return {
          ...prev,
          conductores: mergeUnique(prev.conductores, (res.by_conductor || []).map(c => c.label.replace(/\s+/g, ' ').trim()).filter(l => l && l !== 'Sin Conductor')),
          trayectos: mergeUnique(prev.trayectos, (res.by_route || []).map(r => r.label).filter(l => l && l !== 'Sin Ruta')),
          buses: mergeUnique(prev.buses, (res.feedbacks || []).map(f => f.bus).filter(Boolean)),
          origenes: mergeUnique(prev.origenes, (res.by_source || []).map(s => s.label).filter(Boolean)),
          clasificaciones: prev.clasificaciones.length > 0 ? prev.clasificaciones : []
        };
      });
      
    } catch (err) {
      if (isMounted.current) setError('Error al cargar datos de feedback');
      console.error(err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCatalogs();
  }, [fetchCatalogs]);

  useEffect(() => {
    const isMounted = { current: true };
    const timer = setTimeout(() => {
      fetchData(isMounted);
    }, 300); 
    
    return () => {
      isMounted.current = false;
      clearTimeout(timer);
    };
  }, [fetchData]);

  const updateFilters = (newFilters) => {
    setFilters(prev => {
      const updated = { ...prev, ...newFilters };
      
      // Persist dates in localStorage
      if (newFilters.fecha_inicio !== undefined) {
        if (newFilters.fecha_inicio) {
          localStorage.setItem(STORAGE_KEYS.FECHA_INICIO, newFilters.fecha_inicio);
        } else {
          localStorage.removeItem(STORAGE_KEYS.FECHA_INICIO);
        }
      }
      if (newFilters.fecha_fin !== undefined) {
        if (newFilters.fecha_fin) {
          localStorage.setItem(STORAGE_KEYS.FECHA_FIN, newFilters.fecha_fin);
        } else {
          localStorage.removeItem(STORAGE_KEYS.FECHA_FIN);
        }
      }
      
      return updated;
    });
  };

  return {
    loading,
    error,
    feedbacks,
    stats,
    routeAnalytics,
    conductorAnalytics,
    timeAnalytics,
    timeGeneral,
    weekRecent,
    sourceAnalytics,
    categoryAnalytics,
    catalogs,
    filters,
    totalCount,
    updateFilters,
    refreshData: fetchData
  };
};

