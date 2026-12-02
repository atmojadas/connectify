
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const API_BASE = 'http://127.0.0.1:5000/api'

function getNotificationMessage(type) {

    const messages = {
        follow: 'started following you',
        like: 'liked your post',
        comment: 'commented on your post',
        reply: 'replied to your comment',
        mention: 'mentioned you',
        message: 'sent you a message'
    }

    return messages[type] || 'interacted with you'
}


function Notifications() {

    const { token, apiFetch } = useAuth()

    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [updatingId, setUpdatingId] = useState(null)
    const [markingAll, setMarkingAll] = useState(false)


    // FETCH NOTIFICATIONS
    useEffect(() => {

        let cancelled = false

        async function fetchNotifications() {

            if (!token) {
                setNotifications([])
                setUnreadCount(0)
                setLoading(false)
                return
            }

            try {

                setLoading(true)
                setError('')

                const response = await apiFetch(
                    `${API_BASE}/notifications`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || data.msg ||
                        'Unable to load notifications'
                    )
                }

                if (!cancelled) {
                    setNotifications(data.notifications || [])
                    setUnreadCount(data.unread_count || 0)
                }

            } catch (error) {

                if (!cancelled) {
                    setError(error.message)
                }

            } finally {

                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchNotifications()

        return () => {
            cancelled = true
        }

    }, [token])


    // MARK ONE NOTIFICATION AS READ
    async function handleMarkRead(notificationId) {

        setUpdatingId(notificationId)
        setError('')

        try {

            const response = await apiFetch(
                `${API_BASE}/notifications/${notificationId}/read`,
                {
                    method: 'PATCH'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to mark notification as read'
                )
            }

            setNotifications(previous =>
                previous.map(notification =>
                    notification.id === notificationId
                        ? { ...notification, is_read: true }
                        : notification
                )
            )

            setUnreadCount(previous => Math.max(0, previous - 1))

        } catch (error) {
            setError(error.message)
        } finally {
            setUpdatingId(null)
        }
    }


    // MARK ALL NOTIFICATIONS AS READ
    async function handleMarkAllRead() {

        setMarkingAll(true)
        setError('')

        try {

            const response = await apiFetch(
                `${API_BASE}/notifications/read-all`,
                {
                    method: 'PATCH'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to mark all as read'
                )
            }

            setNotifications(previous =>
                previous.map(notification => ({
                    ...notification,
                    is_read: true
                }))
            )

            setUnreadCount(0)

        } catch (error) {
            setError(error.message)
        } finally {
            setMarkingAll(false)
        }
    }


    // LOGGED OUT VIEW
    if (!token) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <h1>Notifications</h1>
                    <p>Please log in to view your notifications.</p>
                    <Link to="/login">Log In</Link>
                </div>
            </div>
        )
    }


    return (

        <div className="notifications-page">

            <div className="notifications-container">

                {/* PAGE HEADER */}

                <div className="notifications-heading">

                    <div>
                        <h1>Notifications</h1>

                        <p>
                            Stay updated with your Connectify activity.
                        </p>
                    </div>

                    {unreadCount > 0 && (

                        <button
                            type="button"
                            className="mark-all-read-button"
                            onClick={handleMarkAllRead}
                            disabled={markingAll}
                        >
                            {markingAll
                                ? 'Please wait...'
                                : 'Mark all as read'}
                        </button>

                    )}

                </div>


                {/* UNREAD COUNT */}

                <div className="notifications-summary">
                    You have {unreadCount} unread notification
                    {unreadCount !== 1 ? 's' : ''}.
                </div>


                {/* ERROR */}

                {error && (
                    <p className="post-error">{error}</p>
                )}


                {/* LOADING */}

                {loading && (
                    <p className="notifications-loading">
                        Loading notifications...
                    </p>
                )}


                {/* EMPTY STATE */}

                {!loading &&
                    !error &&
                    notifications.length === 0 && (

                        <div className="notifications-empty">
                            <h2>You're all caught up!</h2>
                            <p>
                                When someone interacts with you,
                                their notifications will appear here.
                            </p>
                        </div>

                    )
                }


                {/* NOTIFICATION LIST */}

                {!loading && notifications.length > 0 && (

                    <div className="notifications-list">

                        {notifications.map(notification => (

                            <div
                                key={notification.id}
                                className={
                                    `notification-card ${
                                        notification.is_read
                                            ? 'notification-read'
                                            : 'notification-unread'
                                    }`
                                }
                            >

                                <div className="notification-avatar">
                                    {(notification.actor_username || 'U')
                                        .charAt(0)
                                        .toUpperCase()}
                                </div>


                                <div className="notification-content">

                                    <p>
                                        <Link
                                            to={`/users/${notification.actor_id}`}
                                            className="notification-actor"
                                        >
                                            {notification.actor_username}
                                        </Link>

                                        {' '}

                                        {getNotificationMessage(
                                            notification.notification_type
                                        )}
                                    </p>

                                    <small>
                                        {notification.created_at
                                            ? new Date(
                                                notification.created_at
                                            ).toLocaleString()
                                            : 'Just now'}
                                    </small>

                                </div>


                                <div className="notification-actions">

                                    {!notification.is_read && (

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleMarkRead(notification.id)
                                            }
                                            disabled={
                                                updatingId === notification.id
                                            }
                                            className="mark-read-button"
                                        >
                                            {updatingId === notification.id
                                                ? 'Saving...'
                                                : 'Mark read'}
                                        </button>

                                    )}

                                    {!notification.is_read && (
                                        <span className="notification-dot" />
                                    )}

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </div>
    )
}

export default Notifications
