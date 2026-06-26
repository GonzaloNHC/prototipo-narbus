import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  getViajes, 
  getViajesStatsSummary, 
  getViajesAnalyticsRoutes, 
  getViajesSalesDistribution, 
  getViajesAnalyticsClassifications,
  getViajesDynamicCatalogs,
  getViajesLowOccupancy,
  getViajesDailyPerformance
} from '../services/viajesService';
import { getLastMonthDateRange } from '../../../utils/dateRanges';

// Simple cache to store dashboard results
const dashboardCache = new Map();

export const useViajes = () => {
  const { inicio, fin } = getLastMonthDateRange();
  const [loading, setLoading] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingCharts, setLoadingCharts] = useState(false);
  const [loadingTable, setLoadingTable] = useState(false);
  const [error, setError] = useState(null);

  // Data state
  const [viajes, setViajes] = useState([]);
  const [stats, setStats] = useState(null);
  const [routeAnalytics, setRouteAnalytics] = useState([]);
  const [classificationAnalytics, setClassificationAnalytics] = useState([]);
  const [salesDistribution, setSalesDistribution] = useState(null);
  const [lowOccupancy, setLowOccupancy] = useState([]);
  const [dailyPerformance, setDailyPerformance] = useState([]);

  // Catalog state
  const [catalogs, setCatalogs] = useState({
    conductores: [],
    buses: [],
    trayectos: [],
    clasificaciones: [],
    dias_semana: [],
    horas_salida: [],
    rutas: []
  });

  // Filters state (Current inputs in UI)
  const [filters, setFilters] = useState({
    fecha_inicio: inicio,
    fecha_fin: fin,
    conductor: [],
    n_bus: [],
    trayecto: [],
    dia_semana: '',
    clasificacion: '',
    hora_salida: [],
    ruta: [],
    page: 1,
    limit: 100000,
    threshold: 30
  });

  useEffect(() => {
    try {
      if (filters.fecha_inicio && filters.fecha_fin) {
        localStorage.setItem('global_fecha_inicio', filters.fecha_inicio);
        localStorage.setItem('global_fecha_fin', filters.fecha_fin);
      }
    } catch (e) {
      console.error('Error saving dates to localStorage', e);
    }
  }, [filters.fecha_inicio, filters.fecha_fin]);

  const abortControllerRef = useRef(null);

  const fetchData = useCallback(async (isMounted = { current: true }) => {
    // Cancel previous request if exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const { page, limit, threshold, ...otherFilters } = filters;
    const params = Object.fromEntries(
      Object.entries({ ...otherFilters, page, limit, threshold })
        .filter(([_, v]) => v !== '' && v !== null && (!Array.isArray(v) || v.length > 0))
    );

    // Generate cache key
    const cacheKey = JSON.stringify(params);
    if (dashboardCache.has(cacheKey)) {
      const cachedData = dashboardCache.get(cacheKey);
      setViajes(cachedData.viajes);
      setStats(cachedData.stats);
      setRouteAnalytics(cachedData.routeAnalytics);
      setClassificationAnalytics(cachedData.classificationAnalytics);
      setSalesDistribution(cachedData.salesDistribution);
      setLowOccupancy(cachedData.lowOccupancy);
      setDailyPerformance(cachedData.dailyPerformance);
      setCatalogs(prev => ({ ...prev, ...cachedData.catalogs }));
      return;
    }

    setLoading(true);
    setLoadingStats(true);
    setLoadingCharts(true);
    setLoadingTable(true);
    setError(null);

    try {
      // Import services dynamically to split code
      const service = await import('../services/viajesService');

      // Perform requests in parallel but update state as they arrive (simulated by splitting)
      // Actually, to make it FEEL fast, we'll use individual endpoints instead of the monolithic one

      const statsPromise = service.getViajesStatsSummary(params).then(res => {
        if (isMounted.current) {
          setStats(res);
          setLoadingStats(false);
        }
        return res;
      });

      const chartsPromise = Promise.all([
        service.getViajesAnalyticsRoutes(params),
        service.getViajesAnalyticsClassifications(params),
        service.getViajesSalesDistribution(params),
        service.getViajesLowOccupancy({ ...params, threshold }),
        service.getViajesDailyPerformance(params)
      ]).then(([route, classification, sales, low, daily]) => {
        if (isMounted.current) {
          setRouteAnalytics(route);
          setClassificationAnalytics(classification);
          setSalesDistribution(sales);
          setLowOccupancy(low);
          setDailyPerformance(daily || []);
          setLoadingCharts(false);
        }
        return { route, classification, sales, low, daily };
      });

      const tablePromise = service.getViajes(params).then(res => {
        if (isMounted.current) {
          setViajes(res.data || []);
          setLoadingTable(false);
        }
        return res;
      });

      // Catalogs can be fetched in parallel too
      const catalogParams = {
        fecha_inicio: filters.fecha_inicio,
        fecha_fin: filters.fecha_fin,
        clasificacion: filters.clasificacion,
        conductor: filters.conductor,
        n_bus: filters.n_bus,
        trayecto: filters.trayecto,
        ruta: filters.ruta,
        hora_salida: filters.hora_salida
      };

      const cleanCatalogParams = Object.fromEntries(
        Object.entries(catalogParams).filter(([_, v]) =>
          (Array.isArray(v) && v.length > 0) || (typeof v === 'string' && v !== '')
        )
      );

      const catalogsPromise = Promise.all([
        service.getViajesDynamicCatalogs(cleanCatalogParams),
        service.getViajesDynamicCatalogs({})
      ]).then(([catalogRes, baseCatalogs]) => {
        if (isMounted.current) {
          const newCatalogs = {
            conductores: filters.conductor?.length > 0
              ? Array.from(new Set([...(catalogRes.conductores || []), ...filters.conductor]))
              : (catalogRes.conductores || []),
            buses: filters.n_bus?.length > 0
              ? Array.from(new Set([...(catalogRes.buses || []), ...filters.n_bus]))
              : (catalogRes.buses || []),
            trayectos: filters.trayecto?.length > 0
              ? Array.from(new Set([...(catalogRes.trayectos || []), ...filters.trayecto]))
              : (catalogRes.trayectos || []),
            horas_salida: filters.hora_salida?.length > 0
              ? Array.from(new Set([...(catalogRes.horas_salida || []), ...filters.hora_salida]))
              : (catalogRes.horas_salida || []),
            rutas: filters.ruta?.length > 0
              ? Array.from(new Set([...(catalogRes.rutas || []), ...filters.ruta]))
              : (catalogRes.rutas || []),
            clasificaciones: baseCatalogs.clasificaciones || [],
            dias_semana: baseCatalogs.dias_semana || []
          };
          setCatalogs(newCatalogs);
          return newCatalogs;
        }
      });

      // Wait for all to complete for the final cache
      const [statsRes, chartsRes, tableRes, catalogsRes] = await Promise.all([
        statsPromise, chartsPromise, tablePromise, catalogsPromise
      ]);

      if (isMounted.current) {
        // Save to cache
        dashboardCache.set(cacheKey, {
          viajes: tableRes.data || [],
          stats: statsRes,
          routeAnalytics: chartsRes.route,
          classificationAnalytics: chartsRes.classification,
          salesDistribution: chartsRes.sales,
          lowOccupancy: chartsRes.low,
          dailyPerformance: chartsRes.daily || [],
          catalogs: catalogsRes
        });
      }

    } catch (err) {
      if (err.name === 'AbortError') return;
      if (isMounted.current) setError('Error al cargar datos de viajes');
      console.error(err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const isMounted = { current: true };
    const timer = setTimeout(() => {
      fetchData(isMounted);
    }, 400);

    return () => {
      isMounted.current = false;
      clearTimeout(timer);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchData]);


  const updateFilters = (newFilters) => {
    setFilters(prev => {
      if (newFilters.hasOwnProperty('clasificacion') && newFilters.clasificacion !== prev.clasificacion) {
        return {
          ...prev,
          ...newFilters,
          conductor: [],
          n_bus: [],
          trayecto: [],
          hora_salida: [],
          ruta: [],
          page: 1
        };
      }

      // Evitar re-peticiones y renders si los filtros no han cambiado
      let hasChanges = false;
      for (const key in newFilters) {
        if (newFilters.hasOwnProperty(key)) {
          const valPrev = prev[key];
          const valNew = newFilters[key];

          if (Array.isArray(valPrev) && Array.isArray(valNew)) {
            if (valPrev.length !== valNew.length) {
              hasChanges = true;
              break;
            }
            const setPrev = new Set(valPrev);
            if (!valNew.every(item => setPrev.has(item))) {
              hasChanges = true;
              break;
            }
          } else {
            if (valPrev !== valNew) {
              hasChanges = true;
              break;
            }
          }
        }
      }

      if (!hasChanges) {
        return prev; // Retorna la misma referencia para cancelar render y fetch
      }

      return { ...prev, ...newFilters };
    });
  };

  const updateMultiFilter = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value, page: 1 }));
  };

  return {
    loading,
    loadingStats,
    loadingCharts,
    loadingTable,
    error,
    viajes,
    stats,
    routeAnalytics,
    classificationAnalytics,
    salesDistribution,
    lowOccupancy,
    dailyPerformance,
    catalogs,
    filters,
    updateFilters,
    updateMultiFilter,
    refreshData: fetchData
  };
};
