import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const API_BASE = 'http://127.0.0.1:5000/api'

function Navbar() {
    const { token, user, logout } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()

    const [unreadCount, setUnreadCount] = useState(0)
    const [unreadMessageCount, setUnreadMessageCount] = useState(0)

    function handleLogout() {
        logout()
        setUnreadCount(0)
        setUnreadMessageCount(0)
        navigate('/login')
    }

    useEffect(() => {
        let cancelled = false

        async function fetchUnreadCounts() {
            if (!token) {
                setUnreadCount(0)
                setUnreadMessageCount(0)
                return
            }

            try {
                const [notificationResponse, messageResponse] = await Promise.all([
                    fetch(`${API_BASE}/notifications/unread-count`, {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }),
                    fetch(`${API_BASE}/messages/unread-count`, {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    })
                ])

                const notificationData = await notificationResponse.json()
                const messageData = await messageResponse.json()

                if (!notificationResponse.ok || !messageResponse.ok) {
                    throw new Error('Unable to fetch unread counts')
                }

                if (!cancelled) {
                    setUnreadCount(notificationData.unread_count || 0)
                    setUnreadMessageCount(messageData.unread_count || 0)
                }
            } catch (error) {
                console.error(error.message)
            }
        }

        fetchUnreadCounts()

        const intervalId = window.setInterval(fetchUnreadCounts, 15000)

        return () => {
            cancelled = true
            window.clearInterval(intervalId)
        }
    }, [token, location.pathname])

    return (
        <nav className="navbar">
            <Link to="/" className="logo">
                Connectify<span>.</span>
            </Link>

            <div className="nav-links">
                <NavLink to="/" end>
                    Home
                </NavLink>

                <NavLink to="/explore">
                    Explore
                </NavLink>

                {token && (
                    <>
                        <NavLink
                            to="/notifications"
                            className="notification-nav-link"
                        >
                            Notifications

                            {unreadCount > 0 && (
                                <span className="notification-nav-badge">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </NavLink>

                        <NavLink
                            to="/messages"
                            className="notification-nav-link"
                        >
                            Messages

                            {unreadMessageCount > 0 && (
                                <span className="notification-nav-badge">
                                    {unreadMessageCount > 99
                                        ? '99+'
                                        : unreadMessageCount}
                                </span>
                            )}
                        </NavLink>

                        <NavLink to="/profile">
                            Profile
                        </NavLink>
                    </>
                )}
            </div>

            <div className="nav-buttons">
                {token ? (
                    <>
                        <span className="nav-username">
                            Hi, {user?.username}
                        </span>

                        <button
                            className="login-btn"
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            className="login-btn"
                            onClick={() => navigate('/login')}
                        >
                            Login
                        </button>

                        <button
                            className="signup-btn"
                            onClick={() => navigate('/register')}
                        >
                            Get Started
                        </button>
                    </>
                )}
            </div>
        </nav>
    )
}

export default Navbar