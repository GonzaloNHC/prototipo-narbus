import { createContext, useCallback, useEffect, useRef, useState } from "react"
import {
  loginRequest,
  saveToken,
  getToken,
  removeToken,
  saveUser,
  getUser,
  removeUser,
  normalizeUser,
} from "./authService"

export const AuthContext = createContext()

const INACTIVITY_LIMIT_MS = 3 * 60 * 60 * 1000
const LAST_ACTIVITY_KEY = "lastActivityAt"
const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const inactivityTimerRef = useRef(null)
  const lastActivityWriteRef = useRef(0)

  const clearInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      window.clearTimeout(inactivityTimerRef.current)
      inactivityTimerRef.current = null
    }
  }

  const markActivity = useCallback(() => {
    const now = Date.now()

    if (now - lastActivityWriteRef.current < 15000) return

    lastActivityWriteRef.current = now
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now))
  }, [])

  const login = async (correo, password) => {
    const data = await loginRequest(correo, password)

    saveToken(data.access_token)
    saveUser(data.user)
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))

    setUser(data.user)
    setIsAuthenticated(true)
  }

  const logout = useCallback(() => {
    clearInactivityTimer()
    removeToken()
    removeUser()
    localStorage.removeItem(LAST_ACTIVITY_KEY)
    setUser(null)
    setIsAuthenticated(false)
  }, [])

  const scheduleInactivityLogout = useCallback(() => {
    clearInactivityTimer()

    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || Date.now())
    const remainingTime = INACTIVITY_LIMIT_MS - (Date.now() - lastActivity)

    if (remainingTime <= 0) {
      logout()
      return
    }

    inactivityTimerRef.current = window.setTimeout(() => {
      logout()
    }, remainingTime)
  }, [logout])

  useEffect(() => {
    initializeAuth()
  }, [])

  const initializeAuth = () => {
    const token = getToken()
    const storedUser = getUser()
    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || Date.now())
    const sessionExpired = Date.now() - lastActivity >= INACTIVITY_LIMIT_MS

    if (token && storedUser && !sessionExpired) {
      setIsAuthenticated(true)
      setUser(normalizeUser(storedUser))
      localStorage.setItem(LAST_ACTIVITY_KEY, String(lastActivity))
    } else {
      removeToken()
      removeUser()
      localStorage.removeItem(LAST_ACTIVITY_KEY)
      setIsAuthenticated(false)
      setUser(null)
    }

    setLoading(false)
  }

  useEffect(() => {
    if (!isAuthenticated) {
      clearInactivityTimer()
      return
    }

    const handleActivity = () => {
      markActivity()
      scheduleInactivityLogout()
    }

    const handleStorage = (event) => {
      if (event.key === LAST_ACTIVITY_KEY) {
        scheduleInactivityLogout()
      }

      if (event.key === "token" && !event.newValue) {
        logout()
      }
    }

    if (!localStorage.getItem(LAST_ACTIVITY_KEY)) {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
    }

    scheduleInactivityLogout()
    ACTIVITY_EVENTS.forEach(eventName => window.addEventListener(eventName, handleActivity, { passive: true }))
    window.addEventListener("storage", handleStorage)

    return () => {
      clearInactivityTimer()
      ACTIVITY_EVENTS.forEach(eventName => window.removeEventListener(eventName, handleActivity))
      window.removeEventListener("storage", handleStorage)
    }
  }, [isAuthenticated, logout, markActivity, scheduleInactivityLogout])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
