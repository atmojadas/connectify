
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const API_BASE = 'http://127.0.0.1:5000/api'

function UserList({
    title,
    users = [],
    loading,
    error,
    onClose,
    onFollowChange,
    isOwnProfile
}) {

    const { token, user, apiFetch } = useAuth()

    const [followStates, setFollowStates] = useState({})
    const [visibleUsers, setVisibleUsers] = useState(users)

    // Update displayed users when the list changes
    useEffect(() => {
        setVisibleUsers(users)
    }, [users])


    // FETCH FOLLOW STATUS FOR EACH USER
    useEffect(() => {

        let cancelled = false

        async function fetchFollowStatuses() {

            if (!token || users.length === 0) {
                setFollowStates({})
                return
            }

            const results = await Promise.all(
                users.map(async (person) => {

                    if (Number(person.id) === Number(user?.id)) {
                        return [
                            person.id,
                            {
                                isFollowing: false,
                                loading: false
                            }
                        ]
                    }

                    try {

                        const response = await apiFetch(
                            `${API_BASE}/users/${person.id}/follow-stats`
                        )

                        const data = await response.json()

                        if (!response.ok) {
                            throw new Error(
                                data.message || 'Unable to check follow status'
                            )
                        }

                        return [
                            person.id,
                            {
                                isFollowing: Boolean(data.is_following),
                                loading: false,
                                error: ''
                            }
                        ]

                    } catch (error) {

                        return [
                            person.id,
                            {
                                isFollowing: false,
                                loading: false,
                                error: error.message
                            }
                        ]
                    }
                })
            )

            if (!cancelled) {
                setFollowStates(Object.fromEntries(results))
            }
        }

        fetchFollowStatuses()

        return () => {
            cancelled = true
        }

    }, [users, token, user?.id])


    // FOLLOW OR UNFOLLOW A USER FROM THE LIST
    async function handleToggleFollow(person) {

        const personId = person.id
        const currentState = followStates[personId]

        if (!currentState || currentState.loading || currentState.error) {
            return
        }

        const wasFollowing = currentState.isFollowing

        setFollowStates(previous => ({
            ...previous,
            [personId]: {
                ...previous[personId],
                loading: true
            }
        }))

        try {

            const response = await apiFetch(
                `${API_BASE}/users/${personId}/follow`,
                {
                    method: wasFollowing ? 'DELETE' : 'POST'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update follow status'
                )
            }

            const newFollowingStatus = !wasFollowing

            setFollowStates(previous => ({
                ...previous,
                [personId]: {
                    isFollowing: newFollowingStatus,
                    loading: false,
                    error: ''
                }
            }))

            // Remove an unfollowed person from our own Following list
            if (
                wasFollowing &&
                title === 'Following' &&
                isOwnProfile
            ) {
                setVisibleUsers(previous =>
                    previous.filter(person => person.id !== personId)
                )
            }

            // Refresh profile statistics if callback is provided
            if (onFollowChange) {
                try {
                    await onFollowChange()
                } catch (error) {
                    console.error('Unable to refresh follow statistics:', error)
                }
            }

        } catch (error) {

            setFollowStates(previous => ({
                ...previous,
                [personId]: {
                    ...previous[personId],
                    loading: false,
                    error: error.message
                }
            }))
        }
    }


    return (

        <div
            className="user-list-overlay"
            onClick={onClose}
        >

            <div
                className="user-list-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-list-title"
                onClick={(event) => event.stopPropagation()}
            >

                {/* HEADER */}

                <div className="user-list-header">

                    <h2 id="user-list-title">
                        {title}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close user list"
                    >
                        ×
                    </button>

                </div>


                {/* LOADING */}

                {loading && (
                    <p>Loading users...</p>
                )}


                {/* ERROR */}

                {error && (
                    <p className="post-error">{error}</p>
                )}


                {/* EMPTY LIST */}

                {!loading && !error && visibleUsers.length === 0 && (
                    <p className="user-list-empty">
                        No users found.
                    </p>
                )}


                {/* USERS */}

                {!loading && !error && (

                    <div className="user-list-items">

                        {visibleUsers.map((person) => {

                            const status = followStates[person.id]

                            const isCurrentUser =
                                Number(person.id) === Number(user?.id)

                            return (

                                <div
                                    className="user-list-item"
                                    key={person.id}
                                >

                                    {/* PROFILE LINK */}

                                    <Link
                                        to={`/users/${person.id}`}
                                        className="user-list-profile-link"
                                        onClick={onClose}
                                    >

                                        <div className="user-list-avatar">
                                            {person.username
                                                ?.charAt(0)
                                                .toUpperCase() || 'U'}
                                        </div>

                                        <span>{person.username}</span>

                                    </Link>


                                    {/* FOLLOW / UNFOLLOW */}

                                    {!isCurrentUser && (

                                        <button
                                            type="button"
                                            className={
                                                status?.isFollowing
                                                    ? 'user-list-unfollow-button'
                                                    : 'user-list-follow-button'
                                            }
                                            disabled={
                                                !status ||
                                                status.loading ||
                                                Boolean(status.error)
                                            }
                                            onClick={() =>
                                                handleToggleFollow(person)
                                            }
                                        >

                                            {!status
                                                ? 'Checking...'
                                                : status.error
                                                    ? 'Unavailable'
                                                    : status.loading
                                                        ? 'Please wait...'
                                                        : status.isFollowing
                                                            ? 'Unfollow'
                                                            : 'Follow'}

                                        </button>

                                    )}

                                </div>
                            )
                        })}

                    </div>

                )}

            </div>

        </div>
    )
}

export default UserList
