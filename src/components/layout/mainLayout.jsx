import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import Sidebar from './sidebar'

function MainLayout({ children }) {
    const { logout } = useAuth()
    const navigate = useNavigate()
    const [openMenu, setOpenMenu] = useState(false)
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const handleConfig = () => {
        setOpenMenu(false)
        navigate('/perfil')
    }

    return (
        <div className="h-screen flex bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans overflow-hidden transition-colors duration-300">
            <Sidebar 
                isSidebarCollapsed={isSidebarCollapsed} 
                setIsSidebarCollapsed={setIsSidebarCollapsed}
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                handleLogout={handleLogout}
                handleConfig={handleConfig}
            />

            {/* CONTENIDO PRINCIPAL */}
            <div className="flex-1 flex flex-col bg-[var(--bg-secondary)] transition-colors duration-300 min-w-0 overflow-hidden">
                <main className="flex-1 overflow-y-auto overflow-x-auto p-4 md:p-8">
                    {children}
                </main>
            </div>
        </div>
    )
}

export default MainLayout