
import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const API_BASE = 'http://127.0.0.1:5000/api'

function Navbar() {

    const { token, user, logout } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()

    const [unreadCount, setUnreadCount] = useState(0)

    function handleLogout() {
        logout()
        setUnreadCount(0)
        navigate('/login')
    }

    // FETCH UNREAD NOTIFICATION COUNT
    useEffect(() => {

        let cancelled = false

        async function fetchUnreadCount() {

            if (!token) {
                setUnreadCount(0)
                return
            }

            try {

                const response = await fetch(
                    `${API_BASE}/notifications/unread-count`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || data.msg ||
                        'Unable to fetch unread notifications'
                    )
                }

                if (!cancelled) {
                    setUnreadCount(data.unread_count || 0)
                }

            } catch (error) {
                console.error(error.message)
            }
        }

        fetchUnreadCount()

        // Refresh count every 15 seconds
        const intervalId = window.setInterval(
            fetchUnreadCount,
            15000
        )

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
                                    {unreadCount > 99
                                        ? '99+'
                                        : unreadCount}
                                </span>
                            )}

                        </NavLink>

                        <NavLink to="/messages">
                            Messages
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
