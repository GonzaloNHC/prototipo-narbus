import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, X, RefreshCw, AlertCircle, FileText, Calendar, Clock, Eye } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import { getViajes, createViaje, updateViaje, deleteViaje, getInstituciones } from '../services/transportesService';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const TransportesViajes = () => {
  const { isDarkMode } = useTheme();
  const [viajes, setViajes] = useState([]);
  const [instituciones, setInstituciones] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const LIMIT = 50;

  // Modals / Popovers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentViaje, setCurrentViaje] = useState(null); // null is create
  const [selectedDetails, setSelectedDetails] = useState(null); // for popover modal
  
  // Form states
  const [formData, setFormData] = useState({
    numero: '',
    valor: 0,
    institucion: '',
    servicio: '',
    fecha_salida: '',
    hora_salida: '',
    fecha_regreso: '',
    hora_regreso: '',
    detalles: '',
    estado_pago: 'pendiente',
    factura: '',
    sin_factura: false,
  });
  
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchInitialData = async () => {
    try {
      const instData = await getInstituciones();
      setInstituciones(instData);
    } catch (err) {
      console.error("Error loading institutions:", err);
    }
  };

  const fetchViajes = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getViajes({
        search: search.trim() || undefined,
        limit: LIMIT,
        offset: (page - 1) * LIMIT
      });
      setViajes(data.viajes || []);
      setTotalCount(data.total || 0);
    } catch (err) {
      console.error("Error loading viajes:", err);
      setError("Error al cargar el listado de viajes especiales.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchViajes();
  }, [search, page]);

  const handleOpenCreate = () => {
    setCurrentViaje(null);
    setFormData({
      numero: '',
      valor: 0,
      institucion: instituciones.length > 0 ? instituciones[0].nombre : '',
      servicio: '',
      fecha_salida: new Date().toISOString().split('T')[0],
      hora_salida: '08:00',
      fecha_regreso: '',
      hora_regreso: '',
      detalles: '',
      estado_pago: 'pendiente',
      factura: '',
      sin_factura: false,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v) => {
    setCurrentViaje(v);
    setFormData({
      numero: v.numero,
      valor: v.valor,
      institucion: v.institucion,
      servicio: v.servicio,
      fecha_salida: v.fecha_salida ? v.fecha_salida.split('T')[0] : '',
      hora_salida: v.hora_salida || '',
      fecha_regreso: v.fecha_regreso ? v.fecha_regreso.split('T')[0] : '',
      hora_regreso: v.hora_regreso || '',
      detalles: v.detalles || '',
      estado_pago: v.estado_pago || 'pendiente',
      factura: v.factura || '',
      sin_factura: Boolean(v.sin_factura),
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleDelete = async (vId, vNum) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar el viaje N° #${vNum}? Se eliminarán también los pagos registrados.`)) {
      try {
        await deleteViaje(vId);
        fetchViajes();
      } catch (err) {
        console.error("Error deleting viaje:", err);
        alert("Ocurrió un error al eliminar el viaje.");
      }
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.numero) {
      setFormError("El número de viaje es requerido");
      return;
    }
    if (!formData.institucion) {
      setFormError("La institución es requerida");
      return;
    }
    if (!formData.servicio) {
      setFormError("El servicio/destino es requerido");
      return;
    }
    if (!formData.fecha_salida) {
      setFormError("La fecha de salida es requerida");
      return;
    }

    setSubmitting(true);
    setFormError('');
    
    // Format payload
    const payload = {
      ...formData,
      numero: parseInt(formData.numero),
      valor: parseInt(formData.valor) || 0,
      hora_salida: formData.hora_salida || null,
      fecha_regreso: formData.fecha_regreso || null,
      hora_regreso: formData.hora_regreso || null,
      factura: formData.factura || null,
    };

    try {
      if (currentViaje) {
        await updateViaje(currentViaje.id, payload);
      } else {
        await createViaje(payload);
      }
      setIsModalOpen(false);
      fetchViajes();
    } catch (err) {
      console.error("Error saving viaje:", err);
      setFormError("Ocurrió un error al guardar el viaje. Asegúrate de que los campos y formatos sean correctos.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(val);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const cleanStr = String(dateStr).includes('T') || String(dateStr).includes(' ') 
      ? dateStr 
      : `${dateStr}T00:00:00`;
    const d = new Date(cleanStr);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatTime = (timeVal) => {
    if (!timeVal) return '---';
    // If it's a number (seconds) or a numeric string representing seconds
    if (typeof timeVal === 'number' || (!isNaN(Number(timeVal)) && !String(timeVal).includes(':'))) {
      const totalSecs = Number(timeVal);
      const hrs = Math.floor(totalSecs / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return String(timeVal);
  };

  const exportPDF = (viaje) => {
    try {
      const doc = new jsPDF();
      
      const img = new Image();
      img.src = '/logo.png';
      
      img.onload = () => {
        try {
          // Find matching institution to get RUT and phone
          const inst = instituciones.find(i => i.nombre === viaje.institucion);
          const rut = inst ? (inst.rut || '---') : '---';
          const telefono = inst ? (inst.telefono || '---') : '---';
          
          // Render cropped logo (aspect ratio ~4.74)
          doc.addImage(img, 'PNG', 14, 12, 50, 10.5);
          
          // Header title (Center)
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(15);
          doc.setTextColor(15, 23, 42); // Dark slate
          doc.text("VIAJE ESPECIAL", 72, 19);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139); // Gray
          doc.text("SERVICIO DE TRANSPORTE", 72, 23.5);
          
          // N° ORDEN Box (Right Side)
          doc.setDrawColor(219, 234, 254); // Light Blue border
          doc.setFillColor(248, 250, 252); // Light Gray background
          doc.roundedRect(156, 12, 40, 16, 2.5, 2.5, "FD");
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(0, 94, 164); // Blue primary
          doc.text("N° ORDEN", 176, 17, { align: "center" });
          
          doc.setFontSize(14);
          doc.text(String(viaje.numero), 176, 24.5, { align: "center" });
          
          // Document Date (Right aligned below box)
          const dateStr = viaje.created_at ? formatDate(viaje.created_at) : new Date().toLocaleDateString('es-CL');
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`Fecha: ${dateStr}`, 196, 32.5, { align: "right" });
          
          // Divider Line
          doc.setDrawColor(15, 23, 42); // Dark separator
          doc.setLineWidth(0.8);
          doc.line(14, 35, 196, 35);
          
          // --- DATOS DEL CLIENTE ---
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 94, 164); // Blue
          doc.text("Datos del Cliente", 14, 43);
          
          // Client Box
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 46, 182, 29, 3, 3, "FD");
          
          // Labels & values
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("CLIENTE / INSTITUCIÓN", 18, 51);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          doc.text(viaje.institucion || '---', 18, 56);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("RUT", 18, 63);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(rut, 18, 68);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("TELÉFONO", 70, 63);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(telefono, 70, 68);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("NOMBRE DE CONTACTO", 115, 51);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          // Fallback to phone number as contact detail
          doc.text(telefono !== '---' ? `Fono ${telefono}` : '---', 115, 56);
          
          // Dotted line under contact
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.4);
          doc.line(115, 58, 190, 58);
          
          // VALOR SERVICIO Pill
          doc.setFillColor(239, 246, 255);
          doc.roundedRect(146, 60, 46, 11, 2, 2, "F");
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(6.5);
          doc.setTextColor(0, 94, 164);
          doc.text("VALOR SERVICIO", 169, 63.5, { align: "center" });
          doc.setFontSize(10.5);
          doc.text(formatCurrency(viaje.valor || 0), 169, 69, { align: "center" });
          
          // --- SERVICIO / RUTA ---
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 80, 182, 14, 3, 3, "FD");
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("SERVICIO / RUTA", 18, 84);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10.5);
          doc.setTextColor(15, 23, 42);
          doc.text(viaje.servicio || '---', 18, 90);
          
          // --- DATOS DE SALIDA Y REGRESO ---
          // Left Card (Salida)
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 99, 87, 24, 3, 3, "FD");
          
          doc.setFillColor(239, 246, 255);
          doc.roundedRect(14.2, 99.2, 86.6, 6, 2.5, 2.5, "F");
          doc.rect(14.2, 102.2, 86.6, 3, "F");
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(0, 94, 164);
          doc.text("DATOS DE SALIDA", 57.5, 103.5, { align: "center" });
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text("Fecha:", 35, 112, { align: "right" });
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(formatDate(viaje.fecha_salida), 38, 112);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text("Hora:", 35, 119, { align: "right" });
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(formatTime(viaje.hora_salida), 38, 119);
          
          // Right Card (Regreso)
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(109, 99, 87, 24, 3, 3, "FD");
          
          if (viaje.fecha_regreso) {
            doc.setFillColor(239, 246, 255);
            doc.roundedRect(109.2, 99.2, 86.6, 6, 2.5, 2.5, "F");
            doc.rect(109.2, 102.2, 86.6, 3, "F");
            
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(0, 94, 164);
            doc.text("DATOS DE REGRESO", 152.5, 103.5, { align: "center" });
            
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(100, 116, 139);
            doc.text("Fecha:", 130, 112, { align: "right" });
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(formatDate(viaje.fecha_regreso), 133, 112);
            
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(100, 116, 139);
            doc.text("Hora:", 130, 119, { align: "right" });
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(formatTime(viaje.hora_regreso), 133, 119);
          } else {
            doc.setFillColor(248, 250, 252);
            doc.roundedRect(109.2, 99.2, 86.6, 6, 2.5, 2.5, "F");
            doc.rect(109.2, 102.2, 86.6, 3, "F");
            
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(100, 116, 139);
            doc.text("DATOS DE REGRESO", 152.5, 103.5, { align: "center" });
            
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(148, 163, 184);
            doc.text("NO APLICA", 152.5, 112, { align: "center" });
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(8);
            doc.text("(Solo Ida)", 152.5, 118, { align: "center" });
          }
          
          // --- DETALLES / OBSERVACIONES ---
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 128, 182, 25, 3, 3, "FD");
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("DETALLES / OBSERVACIONES", 18, 132);
          
          const detailsLines = doc.splitTextToSize(viaje.detalles || "Sin detalles u observaciones registradas.", 174);
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(15, 23, 42);
          let detailsY = 137;
          detailsLines.slice(0, 3).forEach(line => {
            doc.text(line, 18, detailsY);
            detailsY += 4.5;
          });
          
          // --- CONTROL DE OPERACIONES ---
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 94, 164);
          doc.text("Control de Operaciones", 14, 160);
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(100, 116, 139);
          doc.text("CONDUCTOR", 14, 168);
          doc.setFont("Helvetica", "normal");
          doc.text(".......................................................................................................", 37, 168);
          
          doc.setFont("Helvetica", "bold");
          doc.text("PATENTE DEL VEHÍCULO", 112, 168);
          doc.setFont("Helvetica", "normal");
          doc.text("......................................................", 150, 168);
          
          // KM Card
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(248, 250, 252);
          doc.roundedRect(14, 174, 182, 14, 3, 3, "FD");
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text("KM INICIAL", 18, 183);
          doc.setFont("Helvetica", "normal");
          doc.text("..........................................", 37, 183);
          
          doc.setFont("Helvetica", "bold");
          doc.text("KM FINAL", 78, 183);
          doc.setFont("Helvetica", "normal");
          doc.text("..........................................", 94, 183);
          
          doc.setFont("Helvetica", "bold");
          doc.text("TOTAL KM", 138, 183);
          doc.setFont("Helvetica", "normal");
          doc.text("..........................................", 154, 183);
          
          // --- SIGNATURES ---
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(1.0);
          doc.line(30, 222, 90, 222);
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text("Firma Conductor", 60, 227, { align: "center" });
          
          doc.line(120, 222, 180, 222);
          doc.text("Firma Responsable / Cliente", 150, 227, { align: "center" });
          
          doc.save(`Viaje_Especial_${viaje.numero}.pdf`);
        } catch (innerErr) {
          console.error("Error al construir PDF de viaje:", innerErr);
          alert("Error al construir PDF: " + innerErr.message);
        }
      };
      
      img.onerror = () => {
        console.warn("Logo failed to load, falling back to text header for viaje PDF.");
        try {
          // Fallback to layout without image logo
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(18);
          doc.setTextColor(0, 94, 164);
          doc.text("NARBUS", 14, 22);
          
          doc.setFontSize(15);
          doc.setTextColor(15, 23, 42);
          doc.text("VIAJE ESPECIAL", 72, 19);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text("SERVICIO DE TRANSPORTE", 72, 23.5);
          
          // N° ORDEN Box
          doc.setDrawColor(219, 234, 254);
          doc.setFillColor(248, 250, 252);
          doc.roundedRect(156, 12, 40, 16, 2.5, 2.5, "FD");
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(0, 94, 164);
          doc.text("N° ORDEN", 176, 17, { align: "center" });
          doc.setFontSize(14);
          doc.text(String(viaje.numero), 176, 24.5, { align: "center" });
          
          const dateStr = viaje.created_at ? formatDate(viaje.created_at) : new Date().toLocaleDateString('es-CL');
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`Fecha: ${dateStr}`, 196, 32.5, { align: "right" });
          
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(0.8);
          doc.line(14, 35, 196, 35);
          
          // Data boxes
          const inst = instituciones.find(i => i.nombre === viaje.institucion);
          const rut = inst ? (inst.rut || '---') : '---';
          const telefono = inst ? (inst.telefono || '---') : '---';
          
          // Client Box
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 94, 164);
          doc.text("Datos del Cliente", 14, 43);
          
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 46, 182, 29, 3, 3, "FD");
          
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("CLIENTE / INSTITUCIÓN", 18, 51);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          doc.text(viaje.institucion || '---', 18, 56);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("RUT", 18, 63);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(rut, 18, 68);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("TELÉFONO", 70, 63);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(telefono, 70, 68);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("NOMBRE DE CONTACTO", 115, 51);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(telefono !== '---' ? `Fono ${telefono}` : '---', 115, 56);
          
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.4);
          doc.line(115, 58, 190, 58);
          
          // VALOR SERVICIO Pill
          doc.setFillColor(239, 246, 255);
          doc.roundedRect(146, 60, 46, 11, 2, 2, "F");
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(6.5);
          doc.setTextColor(0, 94, 164);
          doc.text("VALOR SERVICIO", 169, 63.5, { align: "center" });
          doc.setFontSize(10.5);
          doc.text(formatCurrency(viaje.valor || 0), 169, 69, { align: "center" });
          
          // Servicio Box
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 80, 182, 14, 3, 3, "FD");
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("SERVICIO / RUTA", 18, 84);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10.5);
          doc.setTextColor(15, 23, 42);
          doc.text(viaje.servicio || '---', 18, 90);
          
          // Salida / Regreso Boxes
          doc.roundedRect(14, 99, 87, 24, 3, 3, "FD");
          doc.setFillColor(239, 246, 255);
          doc.roundedRect(14.2, 99.2, 86.6, 6, 2.5, 2.5, "F");
          doc.rect(14.2, 102.2, 86.6, 3, "F");
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(0, 94, 164);
          doc.text("DATOS DE SALIDA", 57.5, 103.5, { align: "center" });
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text("Fecha:", 35, 112, { align: "right" });
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(formatDate(viaje.fecha_salida), 38, 112);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text("Hora:", 35, 119, { align: "right" });
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(formatTime(viaje.hora_salida), 38, 119);
          
          // Regreso Box
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(109, 99, 87, 24, 3, 3, "FD");
          
          if (viaje.fecha_regreso) {
            doc.setFillColor(239, 246, 255);
            doc.roundedRect(109.2, 99.2, 86.6, 6, 2.5, 2.5, "F");
            doc.rect(109.2, 102.2, 86.6, 3, "F");
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(0, 94, 164);
            doc.text("DATOS DE REGRESO", 152.5, 103.5, { align: "center" });
            
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(100, 116, 139);
            doc.text("Fecha:", 130, 112, { align: "right" });
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(formatDate(viaje.fecha_regreso), 133, 112);
            
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(100, 116, 139);
            doc.text("Hora:", 130, 119, { align: "right" });
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(formatTime(viaje.hora_regreso), 133, 119);
          } else {
            doc.setFillColor(248, 250, 252);
            doc.roundedRect(109.2, 99.2, 86.6, 6, 2.5, 2.5, "F");
            doc.rect(109.2, 102.2, 86.6, 3, "F");
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(100, 116, 139);
            doc.text("DATOS DE REGRESO", 152.5, 103.5, { align: "center" });
            
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(148, 163, 184);
            doc.text("NO APLICA", 152.5, 112, { align: "center" });
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(8);
            doc.text("(Solo Ida)", 152.5, 118, { align: "center" });
          }
          
          // Detalles Box
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, 128, 182, 25, 3, 3, "FD");
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text("DETALLES / OBSERVACIONES", 18, 132);
          
          const detailsLines = doc.splitTextToSize(viaje.detalles || "Sin detalles u observaciones registradas.", 174);
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(15, 23, 42);
          let detailsY = 137;
          detailsLines.slice(0, 3).forEach(line => {
            doc.text(line, 18, detailsY);
            detailsY += 4.5;
          });
          
          // Operations control
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 94, 164);
          doc.text("Control de Operaciones", 14, 160);
          
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(100, 116, 139);
          doc.text("CONDUCTOR", 14, 168);
          doc.setFont("Helvetica", "normal");
          doc.text(".......................................................................................................", 37, 168);
          
          doc.setFont("Helvetica", "bold");
          doc.text("PATENTE DEL VEHÍCULO", 112, 168);
          doc.setFont("Helvetica", "normal");
          doc.text("......................................................", 150, 168);
          
          // KM Box
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(248, 250, 252);
          doc.roundedRect(14, 174, 182, 14, 3, 3, "FD");
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text("KM INICIAL", 18, 183);
          doc.setFont("Helvetica", "normal");
          doc.text("..........................................", 37, 183);
          doc.setFont("Helvetica", "bold");
          doc.text("KM FINAL", 78, 183);
          doc.setFont("Helvetica", "normal");
          doc.text("..........................................", 94, 183);
          doc.setFont("Helvetica", "bold");
          doc.text("TOTAL KM", 138, 183);
          doc.setFont("Helvetica", "normal");
          doc.text("..........................................", 154, 183);
          
          // Signatures
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(1.0);
          doc.line(30, 222, 90, 222);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text("Firma Conductor", 60, 227, { align: "center" });
          doc.line(120, 222, 180, 222);
          doc.text("Firma Responsable / Cliente", 150, 227, { align: "center" });
          
          doc.save(`Viaje_Especial_${viaje.numero}.pdf`);
        } catch (fallbackErr) {
          console.error("Error al generar PDF en fallback:", fallbackErr);
          alert("Error al generar PDF: " + fallbackErr.message);
        }
      };
    } catch (err) {
      console.error("Error al iniciar PDF de viaje:", err);
      alert("Error al iniciar PDF: " + err.message);
    }
  };
  const totalPages = Math.ceil(totalCount / LIMIT) || 1;

  return (
    <div className="p-8 min-h-screen" style={{
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <PageTitle
          icon={Calendar}
          title="Viajes Especiales"
          subtitle="Registro de servicios especiales de transporte y excursiones contratadas."
          color="#3b82f6"
        />
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all cursor-pointer ambient-shadow"
        >
          <Plus size={18} />
          Nuevo Viaje
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* FILTER BAR */}
      <div className="premium-card p-6 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-[380px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Buscar por cliente, destino o N°..."
            className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <button
          onClick={fetchViajes}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--card-bg)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl hover:bg-[var(--border-color)] transition-all cursor-pointer"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refrescar Viajes
        </button>
      </div>

      {/* TABLE */}
      <div className="premium-card overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] text-[var(--text-secondary)] font-semibold text-sm">
                <th className="px-6 py-4">N°</th>
                <th className="px-6 py-4">Institución</th>
                <th className="px-6 py-4">Servicio / Destino</th>
                <th className="px-6 py-4">Salida</th>
                <th className="px-6 py-4">Regreso</th>
                <th className="px-6 py-4 text-right">Valor</th>
                <th className="px-6 py-4 text-center">Detalles</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-blue-500" />
                    Cargando listado de viajes...
                  </td>
                </tr>
              ) : viajes.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    No se encontraron viajes.
                  </td>
                </tr>
              ) : (
                viajes.map((v) => (
                  <tr key={v.id} className="hover:bg-[var(--bg-primary)]/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">#{v.numero}</td>
                    <td className="px-6 py-4 font-medium text-[var(--text-primary)]">{v.institucion}</td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{v.servicio}</td>
                    <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">
                      <div>{formatDate(v.fecha_salida)}</div>
                      {v.hora_salida && <div className="text-xs text-[var(--text-secondary)]/70">{formatTime(v.hora_salida)}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">
                      {v.fecha_regreso ? (
                        <>
                          <div>{formatDate(v.fecha_regreso)}</div>
                          {v.hora_regreso && <div className="text-xs text-[var(--text-secondary)]/70">{formatTime(v.hora_regreso)}</div>}
                        </>
                      ) : (
                        <span className="text-[var(--text-secondary)] italic">Solo ida</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-[var(--text-primary)]">{formatCurrency(v.valor)}</td>
                    <td className="px-6 py-4 text-center">
                      {v.detalles ? (
                        <button
                          onClick={() => setSelectedDetails(v)}
                          className="p-1.5 bg-[var(--bg-primary)] hover:bg-[var(--border-color)] rounded-lg text-blue-500 transition-colors cursor-pointer"
                          title="Ver descripción"
                        >
                          <Eye size={16} />
                        </button>
                      ) : (
                        <span className="text-[var(--text-secondary)]/40">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-3">
                        <button
                          onClick={() => exportPDF(v)}
                          className="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-xl transition-all cursor-pointer"
                          title="Exportar comprobante PDF"
                        >
                          <FileText size={16} />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(v)}
                          className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-xl transition-all cursor-pointer"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(v.id, v.numero)}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center px-4">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="px-4 py-2 border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl disabled:opacity-50 hover:bg-[var(--bg-primary)] transition-all cursor-pointer"
          >
            Anterior
          </button>
          <span className="text-sm text-[var(--text-secondary)] font-medium">Página {page} de {totalPages}</span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="px-4 py-2 border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl disabled:opacity-50 hover:bg-[var(--bg-primary)] transition-all cursor-pointer"
          >
            Siguiente
          </button>
        </div>
      )}

      {/* DETALLES DIALOG */}
      {selectedDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Descripción del viaje #{selectedDetails.numero}</h3>
              <button
                onClick={() => setSelectedDetails(null)}
                className="text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] p-1.5 rounded-xl cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-[var(--text-primary)] whitespace-pre-line text-sm leading-relaxed">{selectedDetails.detalles}</p>
            </div>
            <div className="flex justify-end p-4 border-t border-[var(--border-color)] bg-[var(--bg-primary)]/30">
              <button
                onClick={() => setSelectedDetails(null)}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT DIALOG */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {currentViaje ? `Editar Viaje Especial #${currentViaje.numero}` : 'Nuevo Viaje Especial'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] p-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-2 text-sm">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">N° Viaje (Único)</label>
                  <input
                    type="number"
                    required
                    value={formData.numero}
                    onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                    placeholder="Ej: 1450"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Valor del Servicio (CLP)</label>
                  <input
                    type="number"
                    required
                    value={formData.valor}
                    onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                    placeholder="Ej: 450000"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Institución / Cliente</label>
                  <select
                    value={formData.institucion}
                    onChange={(e) => setFormData({ ...formData, institucion: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  >
                    {instituciones.map((inst) => (
                      <option key={inst.id} value={inst.nombre}>
                        {inst.nombre}
                      </option>
                    ))}
                    {instituciones.length === 0 && <option value="">No hay instituciones. Regístralas primero</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Servicio / Destino</label>
                  <input
                    type="text"
                    required
                    value={formData.servicio}
                    onChange={(e) => setFormData({ ...formData, servicio: e.target.value })}
                    placeholder="Ej: Temuco a Valdivia ida y regreso"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Fecha Salida</label>
                  <input
                    type="date"
                    required
                    value={formData.fecha_salida}
                    onChange={(e) => setFormData({ ...formData, fecha_salida: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Hora Salida</label>
                  <input
                    type="time"
                    value={formData.hora_salida}
                    onChange={(e) => setFormData({ ...formData, hora_salida: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Fecha Regreso (Opcional)</label>
                  <input
                    type="date"
                    value={formData.fecha_regreso}
                    onChange={(e) => setFormData({ ...formData, fecha_regreso: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Hora Regreso (Opcional)</label>
                  <input
                    type="time"
                    value={formData.hora_regreso}
                    onChange={(e) => setFormData({ ...formData, hora_regreso: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Detalles del Servicio / Itinerario</label>
                <textarea
                  value={formData.detalles}
                  onChange={(e) => setFormData({ ...formData, detalles: e.target.value })}
                  placeholder="Detalles sobre las paradas, requerimientos de conductores, buses específicos, etc."
                  rows="3"
                  className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[var(--border-color)] text-[var(--text-secondary)] rounded-xl hover:bg-[var(--bg-primary)] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-500/50 text-white rounded-xl font-medium transition-colors cursor-pointer"
                >
                  {submitting ? 'Guardando...' : 'Guardar Viaje'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportesViajes;
