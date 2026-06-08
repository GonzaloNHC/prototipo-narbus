# Frontend NarBus - Sistema de Gestión Gerencial

Este es el repositorio del Frontend para el **Sistema de Gestión de NarBus**, una plataforma web diseñada para centralizar, visualizar y gestionar la información operativa y financiera de la empresa de transportes.

El objetivo principal es transformar datos complejos (provenientes de Excels y sistemas de telemetría) en dashboards interactivos que faciliten la toma de decisiones gerenciales.

---

## 🚀 Funcionalidades Principales

La plataforma está dividida en módulos especializados:

*   **📊 Dashboard Gerencial**: Vista consolidada de KPIs críticos, estados financieros y rendimiento general.
*   **⛽ Gestión de Combustible**: Monitoreo de carga, rendimiento (Km/L) por bus y conductor, y análisis de eficiencia (Limpio vs Bruto).
*   **💰 Finanzas**: Control de cajas, fondos a rendir, bancos y flujos de efectivo.
*   **🚌 Operaciones y Viajes**: Seguimiento de rutas, patentes, tripulaciones y logística de viajes.
*   **👥 Usuarios y Roles**: Sistema de autenticación y autorización basado en roles para control de acceso.
*   **📦 Custodia y Feedback**: Módulos adicionales para gestión de inventario/resguardo y recolección de retroalimentación operativa.

---

## 🛠️ Stack Tecnológico

*   **Core**: [React 19](https://react.dev/) + [Vite 8](https://vitejs.dev/)
*   **Estilos**: [Tailwind CSS 4](https://tailwindcss.com/)
*   **Enrutamiento**: [React Router 7](https://reactrouter.com/)
*   **Gráficos**: [Recharts](https://recharts.org/)
*   **Animaciones**: [Framer Motion](https://www.framer.com/motion/)
*   **Iconos**: [Lucide React](https://lucide.dev/)
*   **HTTP Client**: [Axios](https://axios-http.com/)

---

## ⚙️ Configuración y Uso

### Requisitos Previos

*   [Node.js](https://nodejs.org/) (Versión 18 o superior recomendada)
*   [npm](https://www.npmjs.com/) o [yarn](https://yarnpkg.com/)

### Instalación

1.  Clona el repositorio:
    ```bash
    git clone [URL-DEL-REPOSITORIO]
    cd Frontend_Narbus
    ```

2.  Instala las dependencias:
    ```bash
    npm install
    ```

### Configuración del Entorno

Crea o edita el archivo `.env` en la raíz del proyecto y configura la URL del backend:

```env
VITE_API_URL=http://localhost:8000
```

### Ejecución en Desarrollo

Para iniciar el servidor de desarrollo con Vite:

```bash
npm run dev
```
La aplicación estará disponible por defecto en `http://localhost:5173`.

### Construcción para Producción

Para generar el bundle optimizado para despliegue:

```bash
npm run build
```
Los archivos generados se ubicarán en la carpeta `dist/`.

---

## 🐳 Docker (Opcional)

El proyecto incluye un `Dockerfile` y una configuración de `nginx.conf` para despliegues contenerizados.

Para construir y correr la imagen localmente:

```bash
docker build -t frontend-narbus .
docker run -p 8080:80 frontend-narbus
```

---

## 📂 Estructura del Proyecto

*   `src/components`: Componentes reutilizables de la UI.
*   `src/modules`: Lógica y componentes específicos de cada módulo de negocio.
*   `src/pages`: Vistas principales de la aplicación (Login, Dashboard, etc.).
*   `src/services`: Clientes de API y servicios de datos.
*   `src/context`: Manejo de estado global (Autenticación, etc.).
*   `src/routes`: Definición de rutas y protección de accesos.