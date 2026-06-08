import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, FileText, User, Calendar, CreditCard, DollarSign, 
  MessageCircle, FileQuestion, Info, Save, Check,
  Paperclip, Building, MapPin, Phone, Mail, Zap, Search, Clock
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { createSernacClaim } from '../services/sernacService';
import { searchTicket } from '../services/feedbackService';
import PageTitle from '../../../components/ui/PageTitle';

const SectionCard = ({ title, icon: Icon, children, isDarkMode }) => (
  <div className="premium-card animate-slide-up" style={{ padding: '2rem', marginBottom: '2rem' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
      <div style={{ color: 'var(--brand-primary)' }}><Icon size={24} /></div>
      <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 900 }}>{title}</h3>
    </div>
    {children}
  </div>
);

const InputGroup = ({ label, icon: Icon, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
      {Icon && <Icon size={14} />}
      {label}
    </label>
    {children}
  </div>
);

const SernacManual = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    numero_caso: '',
    fecha_ingreso: new Date().toISOString().split('T')[0],
    consumidor_nombre: '',
    consumidor_apellido: '',
    consumidor_rut: '',
    consumidor_email: '',
    consumidor_telefono: '',
    consumidor_celular: '',
    respuesta_empresa: '',
    explicacion_hechos: '',
    solucion_solicitada_1: '',
    solucion_solicitada_2: '',
    clasificacion: 'No asignado',
    id_pasaje: '',
    fecha_hecho: '',
    boleta_contrato: '',
    medio_pago: '',
    tramo_precio: '',
    tramo_monto_adicional: '',
    se_comunico_con_empresa: ''
  });
  const [searchingTicket, setSearchingTicket] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAutoFill = async () => {
    if (!formData.id_pasaje) return;
    setSearchingTicket(true);
    try {
      const data = await searchTicket(formData.id_pasaje);
      
      // Split name if possible (very basic split)
      const full = data.nombre_pasajero || '';
      const parts = full.trim().split(' ');
      const nombre = parts[0] || '';
      const apellido = parts.slice(1).join(' ') || '';

      setFormData(prev => ({
        ...prev,
        consumidor_nombre: nombre,
        consumidor_apellido: apellido,
        consumidor_telefono: data.telefono || prev.consumidor_telefono,
        boleta_contrato: prev.id_pasaje
      }));
      
      alert("Datos precargados desde el pasaje.");
    } catch (error) {
      console.error('Error auto-filling:', error);
      alert('No se encontró información para este ID de pasaje.');
    } finally {
      setSearchingTicket(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Validate some basic fields
      if (!formData.consumidor_nombre || !formData.consumidor_rut) {
        alert("Por favor complete al menos el nombre y RUT del consumidor.");
        setSaving(false);
        return;
      }

      // Limpiar fechas vacías para evitar errores de validación de Pydantic
      const cleanData = { ...formData };
      if (!cleanData.fecha_hecho) cleanData.fecha_hecho = null;
      if (!cleanData.fecha_ingreso) cleanData.fecha_ingreso = null;

      const res = await createSernacClaim(cleanData);
      alert("Reclamo guardado correctamente");
      navigate(`/feedback/sernac/${res.id}`);
    } catch (error) {
      console.error('Error creating manual claim:', error);
      alert('Error al guardar el reclamo. Verifique los datos.');
    } finally {
      setSaving(false);
    }
  };

  const INPUT_STYLE = {
    width: '100%',
    padding: '0.75rem 1rem',
    background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
    borderRadius: '0.75rem',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontWeight: 500,
    outline: 'none',
    transition: 'all 0.2s ease'
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <button 
            onClick={() => navigate('/feedback/sernac')}
            className="icon-button"
            style={{ padding: '0.75rem' }}
          >
            <ArrowLeft size={20} />
          </button>
          <PageTitle icon={FileText} title="Ingreso Manual de Reclamo" subtitle="Complete el formulario para registrar un nuevo expediente." color="#8b5cf6" />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2.5rem' }}>
        
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          
          {/* I. Información del Consumidor */}
          <SectionCard title="I. Información del Consumidor" icon={User} isDarkMode={isDarkMode}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <InputGroup label="Nombres" icon={User}>
                <input type="text" name="consumidor_nombre" value={formData.consumidor_nombre} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: Juan" />
              </InputGroup>
              <InputGroup label="Apellidos" icon={User}>
                <input type="text" name="consumidor_apellido" value={formData.consumidor_apellido} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: Pérez" />
              </InputGroup>
              <InputGroup label="RUT / Identificación">
                <input type="text" name="consumidor_rut" value={formData.consumidor_rut} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: 12.345.678-9" />
              </InputGroup>
              <InputGroup label="Correo Electrónico" icon={Mail}>
                <input type="email" name="consumidor_email" value={formData.consumidor_email} onChange={handleChange} style={INPUT_STYLE} placeholder="correo@ejemplo.com" />
              </InputGroup>
              <InputGroup label="Teléfono" icon={Phone}>
                <input type="text" name="consumidor_telefono" value={formData.consumidor_telefono} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: +569..." />
              </InputGroup>
              <InputGroup label="Celular" icon={Phone}>
                <input type="text" name="consumidor_celular" value={formData.consumidor_celular} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: +569..." />
              </InputGroup>
            </div>
          </SectionCard>

          {/* II. Información de la Transacción */}
          <SectionCard title="II. Información de la Transacción" icon={Info} isDarkMode={isDarkMode}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <InputGroup label="Medio de Pago" icon={CreditCard}>
                <input type="text" name="medio_pago" value={formData.medio_pago} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: Tarjeta de Débito, Efectivo" />
              </InputGroup>
              <InputGroup label="Monto Declarado (Tramo Precio)" icon={DollarSign}>
                <input type="text" name="tramo_precio" value={formData.tramo_precio} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: $15.000" />
              </InputGroup>
              <InputGroup label="Monto Adicional" icon={DollarSign}>
                <input type="text" name="tramo_monto_adicional" value={formData.tramo_monto_adicional} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: $2.000" />
              </InputGroup>
              <InputGroup label="Fecha del Hecho" icon={Calendar}>
                <input type="date" name="fecha_hecho" value={formData.fecha_hecho} onChange={handleChange} style={INPUT_STYLE} />
              </InputGroup>
              <InputGroup label="Boleta / Contrato">
                <input type="text" name="boleta_contrato" value={formData.boleta_contrato} onChange={handleChange} style={INPUT_STYLE} placeholder="Ej: Nº Boleta o ticket" />
              </InputGroup>
              <InputGroup label="¿Se comunicó con la empresa?" icon={MessageCircle}>
                <select name="se_comunico_con_empresa" value={formData.se_comunico_con_empresa} onChange={handleChange} style={INPUT_STYLE}>
                  <option value="">No especificado</option>
                  <option value="Sí">Sí</option>
                  <option value="No">No</option>
                </select>
              </InputGroup>
            </div>
          </SectionCard>

          {/* III. Relato de los Hechos */}
          <SectionCard title="III. Relato de los Hechos" icon={MessageCircle} isDarkMode={isDarkMode}>
            <InputGroup label="Declaración del Consumidor">
              <textarea 
                name="explicacion_hechos" 
                value={formData.explicacion_hechos} 
                onChange={handleChange} 
                style={{ ...INPUT_STYLE, minHeight: '150px', resize: 'vertical' }} 
                placeholder="Escriba aquí el relato detallado del reclamo..."
              />
            </InputGroup>
          </SectionCard>

          {/* IV. Pretensiones y Soluciones */}
          <SectionCard title="IV. Pretensiones y Soluciones" icon={FileQuestion} isDarkMode={isDarkMode}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <InputGroup label="Solicitud Primaria">
                <textarea 
                  name="solucion_solicitada_1" 
                  value={formData.solucion_solicitada_1} 
                  onChange={handleChange} 
                  style={{ ...INPUT_STYLE, minHeight: '80px', resize: 'vertical' }} 
                  placeholder="¿Qué solución espera el consumidor?"
                />
              </InputGroup>
              <InputGroup label="Solicitud Secundaria">
                <textarea 
                  name="solucion_solicitada_2" 
                  value={formData.solucion_solicitada_2} 
                  onChange={handleChange} 
                  style={{ ...INPUT_STYLE, minHeight: '80px', resize: 'vertical' }} 
                  placeholder="Segunda opción de solución..."
                />
              </InputGroup>
            </div>
          </SectionCard>

          {/* Respuesta de Empresa */}
          <SectionCard title="Respuesta Inicial de Empresa" icon={Building} isDarkMode={isDarkMode}>
            <InputGroup label="Comentarios de la Respuesta">
              <textarea 
                name="respuesta_empresa" 
                value={formData.respuesta_empresa} 
                onChange={handleChange} 
                style={{ ...INPUT_STYLE, minHeight: '100px', resize: 'vertical' }} 
                placeholder="Indique si hay una respuesta previa registrada..."
              />
            </InputGroup>
          </SectionCard>

        </div>

        {/* Sidebar */}
        <div style={{ position: 'sticky', top: '2rem', alignSelf: 'start', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Automatización */}
          <div className="premium-card" style={{ padding: '1.5rem', background: isDarkMode ? 'rgba(99, 102, 241, 0.05)' : '#f5f3ff', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
               <div style={{ color: '#6366f1' }}><Zap size={18} /></div>
               <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 800, textTransform: 'uppercase' }}>
                  Automatización
               </h4>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
               <InputGroup label="ID Pasaje para Pre-llenado">
                 <div style={{ position: 'relative' }}>
                   <input 
                     type="text" 
                     name="id_pasaje" 
                     value={formData.id_pasaje} 
                     onChange={handleChange} 
                     style={{ ...INPUT_STYLE, paddingRight: '2.5rem' }} 
                     placeholder="Ej: 123456" 
                   />
                   <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)' }}>
                     {searchingTicket ? (
                       <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%' }}></div>
                     ) : (
                       <Clock size={16} color="var(--text-secondary)" />
                     )}
                   </div>
                 </div>
               </InputGroup>
               <button 
                 onClick={handleAutoFill}
                 disabled={searchingTicket || !formData.id_pasaje}
                 style={{ 
                   width: '100%', padding: '0.75rem', borderRadius: '0.75rem', 
                   background: '#6366f1', color: 'white', border: 'none', 
                   fontWeight: 700, fontSize: '0.85rem', cursor: (searchingTicket || !formData.id_pasaje) ? 'default' : 'pointer',
                   display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                   transition: 'all 0.2s', opacity: (searchingTicket || !formData.id_pasaje) ? 0.6 : 1
                 }}
               >
                 <Search size={16} /> Buscar y Llenar
               </button>
            </div>
          </div>

          <div className="premium-card" style={{ padding: '1.5rem', border: '1px solid var(--brand-primary-light)' }}>
            <h4 style={{ margin: '0 0 1.25rem', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 800, textTransform: 'uppercase' }}>
              Gestión de Caso
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <InputGroup label="Nº de Caso (Opcional)">
                <input type="text" name="numero_caso" value={formData.numero_caso} onChange={handleChange} style={INPUT_STYLE} placeholder="Generación automática si está vacío" />
              </InputGroup>
              <InputGroup label="Fecha de Ingreso">
                <input type="date" name="fecha_ingreso" value={formData.fecha_ingreso} onChange={handleChange} style={INPUT_STYLE} />
              </InputGroup>
              <InputGroup label="Clasificación">
                <select name="clasificacion" value={formData.clasificacion} onChange={handleChange} style={INPUT_STYLE}>
                  <option value="No asignado">No asignado</option>
                  <option value="Tripulacion">Tripulación</option>
                  <option value="Agencia">Agencia</option>
                  <option value="Bus">Bus</option>
                  <option value="Suspension de servicio">Suspensión de Servicio</option>
                  <option value="Pasaje no reconocido">Pasaje no Reconocido</option>
                  <option value="Cambio de asiento">Cambio de Asiento</option>
                  <option value="Perdida de equipaje">Perdida de Equipaje</option>
                  <option value="Otro">Otro</option>
                </select>
              </InputGroup>
            </div>
          </div>

          <div className="premium-card" style={{ padding: '1.5rem' }}>
            <button 
              onClick={handleSave}
              disabled={saving}
              style={{ 
                width: '100%', 
                padding: '0.85rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '0.6rem', 
                fontSize: '0.95rem',
                fontWeight: 700,
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '0.75rem',
                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)',
                cursor: saving ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                textTransform: 'none',
                opacity: saving ? 0.7 : 1,
                transform: 'translateY(0)'
              }}
              onMouseEnter={(e) => {
                if (!saving) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(220, 38, 38, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                if (!saving) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(220, 38, 38, 0.3)';
                }
              }}
            >
              {saving ? (
                <div className="animate-spin" style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }}></div>
              ) : (
                <><Save size={20} /> Guardar Reclamo</>
              )}
            </button>
            <p style={{ margin: '1rem 0 0', fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.4 }}>
              Al guardar, se creará un nuevo registro en el sistema y podrá adjuntar evidencias en el siguiente paso.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};

export default SernacManual;
