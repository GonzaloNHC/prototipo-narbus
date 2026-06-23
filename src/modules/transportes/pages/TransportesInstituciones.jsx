import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, X, RefreshCw, AlertCircle, Phone, Landmark } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import { getInstituciones, createInstitucion, updateInstitucion, deleteInstitucion } from '../services/transportesService';

const TransportesInstituciones = () => {
  const { isDarkMode } = useTheme();
  const [instituciones, setInstituciones] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentInst, setCurrentInst] = useState(null); // null means creating
  const [formData, setFormData] = useState({ nombre: '', rut: '', telefono: '' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchInstituciones = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getInstituciones({ search: search.trim() || undefined });
      setInstituciones(data);
    } catch (err) {
      console.error("Error loading institutions:", err);
      setError("Error al cargar el listado de instituciones.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstituciones();
  }, [search]);

  const handleOpenCreate = () => {
    setCurrentInst(null);
    setFormData({ nombre: '', rut: '', telefono: '' });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (inst) => {
    setCurrentInst(inst);
    setFormData({ nombre: inst.nombre, rut: inst.rut || '', telefono: inst.telefono || '' });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleDelete = async (instId, instNombre) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar la institución "${instNombre}"?`)) {
      try {
        await deleteInstitucion(instId);
        fetchInstituciones();
      } catch (err) {
        console.error("Error deleting institution:", err);
        alert("No se pudo eliminar la institución. Asegúrate de que no tenga viajes asociados.");
      }
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre.trim()) {
      setFormError("El nombre es requerido");
      return;
    }
    
    setSubmitting(true);
    setFormError('');
    try {
      if (currentInst) {
        // Edit
        await updateInstitucion(currentInst.id, formData);
      } else {
        // Create
        await createInstitucion(formData);
      }
      setIsModalOpen(false);
      fetchInstituciones();
    } catch (err) {
      console.error("Error saving institution:", err);
      setFormError("Ocurrió un error al guardar los datos. Verifica el RUT u otros campos.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8 min-h-screen" style={{
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <PageTitle
          icon={Landmark}
          title="Instituciones y Clientes"
          subtitle="Administración de entidades de transporte especial (RUT, contactos y más)."
          color="#3b82f6"
        />
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all cursor-pointer ambient-shadow"
        >
          <Plus size={18} />
          Nueva Institución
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
        <div className="relative w-full md:w-[360px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o RUT..."
            className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <button
          onClick={fetchInstituciones}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--card-bg)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl hover:bg-[var(--border-color)] transition-all cursor-pointer"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refrescar Tabla
        </button>
      </div>

      {/* TABLE */}
      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] text-[var(--text-secondary)] font-semibold text-sm">
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Nombre Institución</th>
                <th className="px-6 py-4">RUT</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-blue-500" />
                    Cargando instituciones...
                  </td>
                </tr>
              ) : instituciones.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    No se encontraron registros de instituciones.
                  </td>
                </tr>
              ) : (
                instituciones.map((inst) => (
                  <tr key={inst.id} className="hover:bg-[var(--bg-primary)]/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">#{inst.id}</td>
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">{inst.nombre}</td>
                    <td className="px-6 py-4 font-mono text-[var(--text-secondary)]">{inst.rut || 'Sin RUT'}</td>
                    <td className="px-6 py-4 text-[var(--text-primary)]">
                      {inst.telefono ? (
                        <span className="flex items-center gap-1.5 text-sm">
                          <Phone size={14} className="text-blue-500" />
                          {inst.telefono}
                        </span>
                      ) : (
                        <span className="text-[var(--text-secondary)] italic text-sm">No registrado</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-3">
                        <button
                          onClick={() => handleOpenEdit(inst)}
                          className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-xl transition-all cursor-pointer"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(inst.id, inst.nombre)}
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

      {/* MODAL DIALOG */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {currentInst ? 'Editar Institución' : 'Nueva Institución'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] p-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Modal Form */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-2 text-sm">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej: Ilustre Municipalidad de Temuco"
                  className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">RUT / Identificación</label>
                  <input
                    type="text"
                    value={formData.rut}
                    onChange={(e) => setFormData({ ...formData, rut: e.target.value })}
                    placeholder="Ej: 69.070.300-8"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={formData.telefono}
                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                    placeholder="Ej: +56 9 8765 4321"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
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
                  {submitting ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportesInstituciones;
