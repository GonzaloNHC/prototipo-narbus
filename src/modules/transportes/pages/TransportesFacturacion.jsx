import React, { useEffect, useState } from 'react';
import { Landmark, FileText, CheckCircle, Clock, AlertCircle, RefreshCw, Plus, Trash2, X, Upload, Eye } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import {
  getFacturacion,
  getViajePagos,
  addViajePago,
  deletePago,
  updateViajeFactura
} from '../services/transportesService';

const TransportesFacturacion = () => {
  const { isDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState('pendiente'); // 'pendiente' or 'pagado'
  const [viajes, setViajes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cobranza Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedViaje, setSelectedViaje] = useState(null);
  const [pagos, setPagos] = useState([]);
  const [pagosLoading, setPagosLoading] = useState(false);
  
  // Invoicing inputs (in modal)
  const [facturaNo, setFacturaNo] = useState('');
  const [sinFactura, setSinFactura] = useState(false);
  
  // New payment form
  const [pagoFormData, setPagoFormData] = useState({
    monto: '',
    fecha: new Date().toISOString().split('T')[0],
    forma_pago: 'Transferencia',
    comprobante: ''
  });
  
  const [pagoError, setPagoError] = useState('');
  const [submittingPago, setSubmittingPago] = useState(false);
  const [updatingFactura, setUpdatingFactura] = useState(false);

  const fetchFacturacion = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getFacturacion({ estado: activeTab });
      setViajes(data);
    } catch (err) {
      console.error("Error loading facturacion:", err);
      setError("Error al cargar la facturación.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacturacion();
  }, [activeTab]);

  // Calculate sum of balances in the current tab
  const totalSaldoEnVista = viajes.reduce((acc, curr) => acc + (curr.saldo || 0), 0);

  const handleOpenCobranza = async (viaje) => {
    setSelectedViaje(viaje);
    setFacturaNo(viaje.factura || '');
    setSinFactura(Boolean(viaje.sin_factura));
    setPagoFormData({
      monto: '',
      fecha: new Date().toISOString().split('T')[0],
      forma_pago: 'Transferencia',
      comprobante: ''
    });
    setPagoError('');
    setIsModalOpen(true);
    
    // Fetch payments
    setPagosLoading(true);
    try {
      const payments = await getViajePagos(viaje.id);
      setPagos(payments);
    } catch (err) {
      console.error("Error loading payments:", err);
    } finally {
      setPagosLoading(false);
    }
  };

  const handleUpdateFacturaDetails = async (e) => {
    e.preventDefault();
    if (!selectedViaje) return;
    
    setUpdatingFactura(true);
    try {
      const updated = await updateViajeFactura(selectedViaje.id, {
        factura: facturaNo || null,
        sin_factura: sinFactura
      });
      
      // Update selected viaje properties
      setSelectedViaje(prev => ({
        ...prev,
        factura: updated.factura,
        sin_factura: updated.sin_factura
      }));
      
      fetchFacturacion();
      alert("Datos de facturación actualizados correctamente.");
    } catch (err) {
      console.error("Error updating invoice details:", err);
      alert("Error al actualizar los datos de facturación.");
    } finally {
      setUpdatingFactura(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setPagoError("El comprobante no debe superar los 2MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPagoFormData(prev => ({
          ...prev,
          comprobante: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddPago = async (e) => {
    e.preventDefault();
    const montoNum = parseInt(pagoFormData.monto);
    if (!montoNum || montoNum <= 0) {
      setPagoError("El monto del abono debe ser mayor a cero.");
      return;
    }
    if (!pagoFormData.fecha) {
      setPagoError("La fecha de abono es requerida.");
      return;
    }

    setSubmittingPago(true);
    setPagoError('');
    try {
      await addViajePago(selectedViaje.id, {
        viaje_id: selectedViaje.id,
        monto: montoNum,
        fecha: pagoFormData.fecha,
        forma_pago: pagoFormData.forma_pago,
        comprobante: pagoFormData.comprobante || null
      });
      
      // Refresh payments list
      const payments = await getViajePagos(selectedViaje.id);
      setPagos(payments);
      
      // Reset form
      setPagoFormData({
        monto: '',
        fecha: new Date().toISOString().split('T')[0],
        forma_pago: 'Transferencia',
        comprobante: ''
      });
      
      // Refresh dashboard list
      fetchFacturacion();
      
      // Update selected viaje balance
      const newPaid = selectedViaje.monto_pagado + montoNum;
      setSelectedViaje(prev => ({
        ...prev,
        monto_pagado: newPaid,
        saldo: prev.valor - newPaid,
        estado_pago: newPaid >= prev.valor ? 'pagado' : 'pendiente'
      }));
      
    } catch (err) {
      console.error("Error adding payment:", err);
      setPagoError("Error al registrar el abono.");
    } finally {
      setSubmittingPago(false);
    }
  };

  const handleDeletePago = async (pagoId, paymentMonto) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar este abono de ${formatCurrency(paymentMonto)}?`)) {
      try {
        await deletePago(pagoId);
        
        // Refresh payments list
        const payments = await getViajePagos(selectedViaje.id);
        setPagos(payments);
        
        // Refresh dashboard list
        fetchFacturacion();
        
        // Update selected viaje balance locally
        const newPaid = selectedViaje.monto_pagado - paymentMonto;
        setSelectedViaje(prev => ({
          ...prev,
          monto_pagado: newPaid,
          saldo: prev.valor - newPaid,
          estado_pago: newPaid >= prev.valor ? 'pagado' : 'pendiente'
        }));
        
      } catch (err) {
        console.error("Error deleting payment:", err);
        alert("Ocurrió un error al eliminar el abono.");
      }
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(val);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const viewComprobante = (base64Str) => {
    if (!base64Str) return;
    const newWindow = window.open();
    newWindow.document.write(`<iframe src="${base64Str}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
  };

  return (
    <div className="p-8 min-h-screen" style={{
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <PageTitle
          icon={Landmark}
          title="Facturación y Cobranza"
          subtitle="Seguimiento de cobros pendientes, vinculación de facturas y registro de abonos."
          color="#3b82f6"
        />
        <button
          onClick={fetchFacturacion}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl hover:bg-[var(--border-color)] transition-all cursor-pointer"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refrescar
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* SUMMARY BANNER */}
      <div className="p-6 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-xl text-white mb-8 flex justify-between items-center flex-wrap gap-4">
        <div>
          <p className="text-blue-100 text-sm font-medium mb-1">Total Saldo en Vista ({activeTab === 'pendiente' ? 'Pendientes' : 'Pagados'})</p>
          <h2 className="text-3xl font-extrabold">{formatCurrency(totalSaldoEnVista)}</h2>
        </div>
        <div className="p-3 rounded-2xl bg-white/10 text-white">
          <Landmark size={32} />
        </div>
      </div>

      {/* TABS CONTROLLER */}
      <div className="flex gap-4 border-b border-[var(--border-color)] mb-8">
        <button
          onClick={() => setActiveTab('pendiente')}
          className={`pb-4 px-2 font-semibold text-sm flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
            activeTab === 'pendiente'
              ? 'border-blue-500 text-blue-500'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Clock size={16} />
          Cobros Pendientes
        </button>
        <button
          onClick={() => setActiveTab('pagado')}
          className={`pb-4 px-2 font-semibold text-sm flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
            activeTab === 'pagado'
              ? 'border-blue-500 text-blue-500'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <CheckCircle size={16} />
          Cobros Completados (Pagados)
        </button>
      </div>

      {/* TABLE */}
      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] text-[var(--text-secondary)] font-semibold text-sm">
                <th className="px-6 py-4">N° Viaje</th>
                <th className="px-6 py-4">Fecha Salida</th>
                <th className="px-6 py-4">Institución / Cliente</th>
                <th className="px-6 py-4">Factura N°</th>
                <th className="px-6 py-4 text-right">Valor Neto</th>
                <th className="px-6 py-4 text-right">Abonado</th>
                <th className="px-6 py-4 text-right">Saldo</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 text-center">Cobranza</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-blue-500" />
                    Cargando información financiera...
                  </td>
                </tr>
              ) : viajes.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    No hay cobros en este estado.
                  </td>
                </tr>
              ) : (
                viajes.map((v) => (
                  <tr key={v.id} className="hover:bg-[var(--bg-primary)]/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">#{v.numero}</td>
                    <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">{formatDate(v.fecha_salida)}</td>
                    <td className="px-6 py-4 font-medium text-[var(--text-primary)]">{v.institucion}</td>
                    <td className="px-6 py-4">
                      {v.factura ? (
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-blue-500">
                          <FileText size={14} />
                          N° {v.factura}
                        </span>
                      ) : v.sin_factura ? (
                        <span className="text-xs px-2 py-0.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-full">
                          Sin Factura
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded-full font-medium">
                          Vincular Factura
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-[var(--text-primary)]">{formatCurrency(v.valor)}</td>
                    <td className="px-6 py-4 text-right font-medium text-emerald-500">{formatCurrency(v.monto_pagado)}</td>
                    <td className={`px-6 py-4 text-right font-medium ${v.saldo > 0 ? 'text-amber-500' : 'text-[var(--text-primary)]'}`}>
                      {formatCurrency(v.saldo)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        v.estado_pago === 'pagado'
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      }`}>
                        {v.estado_pago ? v.estado_pago.toUpperCase() : 'PENDIENTE'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleOpenCobranza(v)}
                        className="px-3.5 py-1.5 bg-blue-600/10 text-blue-500 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                      >
                        Gestionar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COBRANZA MODAL */}
      {isModalOpen && selectedViaje && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-4xl bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
              <div>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">Gestión Financiera - Viaje #{selectedViaje.numero}</h3>
                <p className="text-sm text-[var(--text-secondary)]">{selectedViaje.institucion} — {selectedViaje.servicio}</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] p-1.5 rounded-xl cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 max-h-[70vh] overflow-y-auto">
              
              {/* Left Column: Invoice Details & Add abono */}
              <div className="space-y-6">
                
                {/* Invoice Settings */}
                <div className="p-5 bg-[var(--bg-primary)]/50 rounded-2xl border border-[var(--border-color)]">
                  <h4 className="font-bold text-sm text-[var(--text-primary)] mb-4">Detalles de Facturación</h4>
                  <form onSubmit={handleUpdateFacturaDetails} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">N° de Factura Asociada</label>
                      <input
                        type="text"
                        disabled={sinFactura}
                        value={facturaNo}
                        onChange={(e) => setFacturaNo(e.target.value)}
                        placeholder="Ingrese N° de factura"
                        className="w-full px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
                      />
                    </div>
                    
                    <label className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sinFactura}
                        onChange={(e) => {
                          setSinFactura(e.target.checked);
                          if (e.target.checked) setFacturaNo('');
                        }}
                        className="rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/20"
                      />
                      Este viaje no requiere Factura (Sin Factura)
                    </label>

                    <button
                      type="submit"
                      disabled={updatingFactura}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-xs transition-colors cursor-pointer"
                    >
                      {updatingFactura ? 'Guardando...' : 'Actualizar Factura'}
                    </button>
                  </form>
                </div>

                {/* Add Payment Form */}
                <div className="p-5 bg-[var(--bg-primary)]/50 rounded-2xl border border-[var(--border-color)]">
                  <h4 className="font-bold text-sm text-[var(--text-primary)] mb-4">Registrar Nuevo Abono</h4>
                  <form onSubmit={handleAddPago} className="space-y-4">
                    {pagoError && (
                      <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-2 text-xs">
                        <AlertCircle size={14} />
                        <span>{pagoError}</span>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Monto Abono (CLP)</label>
                        <input
                          type="number"
                          required
                          value={pagoFormData.monto}
                          onChange={(e) => setPagoFormData({ ...pagoFormData, monto: e.target.value })}
                          placeholder="Ej: 100000"
                          className="w-full px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Fecha</label>
                        <input
                          type="date"
                          required
                          value={pagoFormData.fecha}
                          onChange={(e) => setPagoFormData({ ...pagoFormData, fecha: e.target.value })}
                          className="w-full px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Forma de Pago</label>
                        <select
                          value={pagoFormData.forma_pago}
                          onChange={(e) => setPagoFormData({ ...pagoFormData, forma_pago: e.target.value })}
                          className="w-full px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
                        >
                          <option value="Transferencia">Transferencia</option>
                          <option value="Efectivo">Efectivo</option>
                          <option value="Cheque">Cheque</option>
                          <option value="Depósito">Depósito</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Comprobante (Archivo)</label>
                        <label className="flex items-center justify-center gap-2 px-4 py-2 bg-[var(--bg-primary)] border border-dashed border-[var(--border-color)] rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-blue-500 transition-colors cursor-pointer text-xs">
                          <Upload size={14} />
                          <span>{pagoFormData.comprobante ? 'Cargado' : 'Subir archivo'}</span>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingPago}
                      className="w-full px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/50 text-white rounded-xl font-medium text-xs transition-colors cursor-pointer"
                    >
                      {submittingPago ? 'Registrando...' : 'Registrar Abono'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Column: Financial summary & history */}
              <div className="space-y-6 flex flex-col">
                {/* Financial Summary */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-3 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl text-center">
                    <p className="text-[20px] font-semibold text-[var(--text-secondary)]">Total</p>
                    <p className="text-sm font-bold text-[var(--text-primary)] mt-1">{formatCurrency(selectedViaje.valor)}</p>
                  </div>
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-center">
                    <p className="text-[20px] font-semibold text-emerald-500">Recaudado</p>
                    <p className="text-sm font-bold text-emerald-500 mt-1">{formatCurrency(selectedViaje.monto_pagado)}</p>
                  </div>
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-center">
                    <p className="text-[20px] font-semibold text-amber-500">Saldo</p>
                    <p className="text-sm font-bold text-amber-500 mt-1">{formatCurrency(selectedViaje.saldo)}</p>
                  </div>
                </div>

                {/* Payments History list */}
                <div className="flex-1 p-5 bg-[var(--bg-primary)]/50 rounded-2xl border border-[var(--border-color)] flex flex-col min-h-[300px]">
                  <h4 className="font-bold text-sm text-[var(--text-primary)] mb-4">Historial de Abonos</h4>
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[300px]">
                    {pagosLoading ? (
                      <div className="text-center text-[var(--text-secondary)] py-8">
                        <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-blue-500" />
                        Cargando abonos...
                      </div>
                    ) : pagos.length === 0 ? (
                      <div className="text-center text-[var(--text-secondary)]/50 py-12 text-sm italic">
                        No hay abonos registrados para este viaje.
                      </div>
                    ) : (
                      pagos.map((p) => (
                        <div key={p.id} className="p-3 bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl flex justify-between items-center hover:shadow-sm transition-shadow">
                          <div>
                            <div className="font-bold text-sm text-[var(--text-primary)]">{formatCurrency(p.monto)}</div>
                            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                              {formatDate(p.fecha)} — <span className="font-medium">{p.forma_pago || 'Transferencia'}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {p.comprobante && (
                              <button
                                onClick={() => viewComprobante(p.comprobante)}
                                className="p-1.5 bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                                title="Ver comprobante"
                              >
                                <Eye size={12} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeletePago(p.id, p.monto)}
                              className="p-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Eliminar abono"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="flex justify-end p-6 border-t border-[var(--border-color)] bg-[var(--bg-primary)]/30">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportesFacturacion;
