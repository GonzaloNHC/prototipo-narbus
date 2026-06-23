import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import LoginPage from '../pages/LoginPage'
import PrivateRoute from './PrivateRoute'
import PublicRoute from './PublicRoute'
import MainLayout from '../components/layout/mainLayout'
import DashboardPage from '../pages/dashboard'
import UsuariosPage from '../modules/usuarios/pages/UsuariosPage'
import PerfilPage from '../modules/usuarios/pages/PerfilPage'
import CombustibleDashboard from '../modules/combustible/pages/CombustibleDashboard'
import CombustibleHistorial from '../modules/combustible/pages/CombustibleHistorial'
import CombustibleBusDetalle from '../modules/combustible/pages/CombustibleBusDetalle'
import CombustibleComparativa from '../modules/combustible/pages/CombustibleComparativa'
import CombustibleBusAnalisis from '../modules/combustible/pages/CombustibleBusAnalisis'
import CombustibleScania from '../modules/combustible/pages/CombustibleScania'
import CombustibleScaniaComparativa from '../modules/combustible/pages/CombustibleScaniaComparativa'
import CombustibleEvolucionAuditoria from '../modules/combustible/pages/CombustibleEvolucionAuditoria'
import FlotaBuses from '../modules/operaciones/pages/FlotaBuses'
import ViajesDashboard from '../modules/viajes/pages/ViajesDashboard'
import ViajesAnalisisOcupacion from '../modules/viajes/pages/ViajesAnalisisOcupacion'
import DashboardOperacionesRural from '../modules/viajes/pages/DashboardOperacionesRural'
import AnalizadorVentasRural from '../modules/viajes/pages/AnalizadorVentasRural'
import FeedbackResumen from '../modules/feedback/pages/FeedbackResumen'
import FeedbackListado from '../modules/feedback/pages/FeedbackListado'
import FeedbackConductores from '../modules/feedback/pages/FeedbackConductores'
import FinanzasIngresos from '../modules/finanzas/pages/FinanzasIngresos'
import FinanzasBalance from '../modules/finanzas/pages/FinanzasBalance'
import FinanzasGastosSibus from '../modules/finanzas/pages/FinanzasGastosSibus'



import FeedbackDetalle from '../modules/feedback/pages/FeedbackDetalle'
import FeedbackSernac from '../modules/feedback/pages/FeedbackSernac'
import SernacDetalle from '../modules/feedback/pages/SernacDetalle'
import SernacManual from '../modules/feedback/pages/SernacManual'
import FeedbackEncuestas from '../modules/feedback/pages/FeedbackEncuestas'
import EncuestaManual from '../modules/feedback/pages/EncuestaManual'
import EncuestaDetalle from '../modules/feedback/pages/EncuestaDetalle'

import CustodiaDashboard from '../modules/custodia/pages/CustodiaDashboard'
import BanosDashboard from '../modules/custodia/pages/BanosDashboard'
import EncargosDashboard from '../modules/custodia/pages/EncargosDashboard'

import PeajesDashboard from '../modules/peajes/pages/PeajesDashboard'
import TallerDashboard from '../modules/taller/pages/TallerDashboard'
import PagovacacionesDashboard from '../modules/pagovacaciones/pages/PagovacacionesDashboard'
import PagovacacionesMonitor from '../modules/pagovacaciones/pages/PagovacacionesMonitor'

import TransportesDashboard from '../modules/transportes/pages/TransportesDashboard'
import TransportesInstituciones from '../modules/transportes/pages/TransportesInstituciones'
import TransportesViajes from '../modules/transportes/pages/TransportesViajes'
import TransportesCotizaciones from '../modules/transportes/pages/TransportesCotizaciones'
import TransportesFacturacion from '../modules/transportes/pages/TransportesFacturacion'
import TransportesReportes from '../modules/transportes/pages/TransportesReportes'


const ROLES_ADMIN = ['Administrador'];
const ROLES_ADMIN_FLOTA = ['Administrador', 'Analista de Flota'];
const ROLES_ADMIN_CS = ['Administrador', 'Servicio al Cliente'];

// Componente Wrapper para aplicar Layout a todas las rutas internas de forma automática
const PrivateLayoutWrapper = ({ allowedRoles }) => (
  <PrivateRoute allowedRoles={allowedRoles}>
    <MainLayout>
      <Outlet />
    </MainLayout>
  </PrivateRoute>
);

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* RUTA PÚBLICA: Sin Barra Lateral */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      {/* RUTAS PRIVADAS GENERALES: Con Barra Lateral Automática */}
      <Route element={<PrivateLayoutWrapper />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/perfil" element={<PerfilPage />} />
      </Route>

      {/* RUTAS PRIVADAS DE ADMINISTRADOR */}
      <Route element={<PrivateLayoutWrapper allowedRoles={ROLES_ADMIN} />}>
        <Route path="/usuarios" element={<UsuariosPage />} />
      </Route>

      {/* RUTAS PRIVADAS DE COMBUSTIBLE Y OPERACIONES (Administrador y Analista de Flota) */}
      <Route element={<PrivateLayoutWrapper allowedRoles={ROLES_ADMIN_FLOTA} />}>
        <Route path="/combustible" element={<CombustibleDashboard />} />
        <Route path="/peajes" element={<PeajesDashboard />} />
        <Route path="/pagovacaciones" element={<Navigate to="/pagovacaciones/monitor" replace />} />
        <Route path="/pagovacaciones/monitor" element={<PagovacacionesMonitor />} />
        <Route path="/pagovacaciones/empleados" element={<PagovacacionesDashboard initialTable="employees" title="Empleados" subtitle="Detalle de trabajadores desde Pago Vacaciones." />} />
        <Route path="/pagovacaciones/auditoria" element={<PagovacacionesDashboard initialTable="audit_log" title="Auditoria" subtitle="Eventos registrados en Pago Vacaciones." />} />
        <Route path="/pagovacaciones/pagos" element={<PagovacacionesDashboard initialTable="vacation_payments" title="Pagos de vacaciones" subtitle="Detalle de pagos registrados en Pago Vacaciones." />} />
        <Route path="/taller" element={<TallerDashboard activeTab="dashboard" />} />
        <Route path="/taller/import" element={<TallerDashboard activeTab="import" />} />
        <Route path="/taller/comparativa" element={<TallerDashboard activeTab="comparativa" />} />
        <Route path="/combustible/historial" element={<CombustibleHistorial />} />
        <Route path="/combustible/comparativa" element={<CombustibleComparativa />} />
        <Route path="/combustible/comparativa-scania" element={<CombustibleScaniaComparativa />} />
        <Route path="/combustible/scania" element={<CombustibleScania />} />
        <Route path="/combustible/evolucion-auditoria" element={<CombustibleEvolucionAuditoria />} />
        <Route path="/combustible/bus/:id" element={<CombustibleBusDetalle />} />
        <Route path="/combustible/bus/:id/analisis" element={<CombustibleBusAnalisis />} />
        <Route path="/operaciones/flota" element={<FlotaBuses />} />
      </Route>

      {/* RUTAS PRIVADAS DE VIAJES, FEEDBACK Y CUSTODIA */}
      <Route element={<PrivateLayoutWrapper allowedRoles={ROLES_ADMIN_FLOTA} />}>
        <Route path="/viajes" element={<ViajesDashboard />} />
        <Route path="/viajes/ocupacion" element={<ViajesAnalisisOcupacion />} />
        <Route path="/viajes/operaciones-rural" element={<DashboardOperacionesRural />} />
        <Route path="/viajes/analizador-ventas" element={<AnalizadorVentasRural />} />
        
        {/* Custodia Module */}
        <Route path="/custodia" element={<CustodiaDashboard />} />
        <Route path="/custodia/banos" element={<BanosDashboard />} />
        <Route path="/custodia/encargos" element={<EncargosDashboard />} />

        {/* Viajes Especiales / Transportes Module */}
        <Route path="/transportes/dashboard" element={<TransportesDashboard />} />
        <Route path="/transportes/instituciones" element={<TransportesInstituciones />} />
        <Route path="/transportes/viajes" element={<TransportesViajes />} />
        <Route path="/transportes/cotizaciones" element={<TransportesCotizaciones />} />
        <Route path="/transportes/facturacion" element={<TransportesFacturacion />} />
        <Route path="/transportes/reportes" element={<TransportesReportes />} />
      </Route>


      <Route element={<PrivateLayoutWrapper allowedRoles={ROLES_ADMIN_CS} />}>
        {/* Portal Feedback Sub-pages */}
        <Route path="/feedback/resumen" element={<FeedbackResumen />} />
        <Route path="/feedback/listado" element={<FeedbackListado />} />
        <Route path="/feedback/detalle/:id" element={<FeedbackDetalle />} />
        <Route path="/feedback/conductores" element={<FeedbackConductores />} />

        <Route path="/feedback/sernac" element={<FeedbackSernac />} />
        <Route path="/feedback/sernac/nuevo" element={<SernacManual />} />
        <Route path="/feedback/sernac/:id" element={<SernacDetalle />} />
        <Route path="/feedback/encuestas" element={<FeedbackEncuestas />} />
        <Route path="/feedback/encuestas/nueva" element={<EncuestaManual />} />
        <Route path="/feedback/encuestas/editar/:id" element={<EncuestaManual />} />
        <Route path="/feedback/encuestas/:id" element={<EncuestaDetalle />} />
      </Route>

      {/* RUTAS PRIVADAS DE FINANZAS */}
      <Route element={<PrivateLayoutWrapper allowedRoles={ROLES_ADMIN} />}>
        <Route path="/finanzas/gastos-sibus" element={<FinanzasGastosSibus />} />
        <Route path="/finanzas/ingresos" element={<FinanzasIngresos />} />
        <Route path="/finanzas/balance" element={<FinanzasBalance />} />
      </Route>


      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default AppRoutes
