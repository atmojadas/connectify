
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useParams } from 'react-router-dom'
import UserList from '../components/UserList'

const API_BASE = 'http://127.0.0.1:5000/api'

function Profile() {

    const { token, user, apiFetch, updateUser } = useAuth()

    // Get profile ID from URL
    const { userId } = useParams()

    // Determine whose profile is being viewed
    const profileId = userId ? Number(userId) : user?.id

    // Check whether this is our own profile
    const isOwnProfile = !userId || Number(userId) === Number(user?.id)

    // Profile information
    const [profileUser, setProfileUser] = useState(null)

    const [username, setUsername] = useState(user?.username || '')
    const [email, setEmail] = useState(user?.email || '')

    // Profile loading and editing
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [isEditing, setIsEditing] = useState(false)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Posts state
    const [posts, setPosts] = useState([])
    const [postsLoading, setPostsLoading] = useState(true)
    const [postsError, setPostsError] = useState('')

    // Follow system state
    const [followersCount, setFollowersCount] = useState(0)
    const [followingCount, setFollowingCount] = useState(0)
    const [isFollowing, setIsFollowing] = useState(false)
    const [followLoading, setFollowLoading] = useState(false)
    const [followError, setFollowError] = useState('')

    // FOLLOWERS AND FOLLOWING LIST STATE
    const [activeUserList, setActiveUserList] = useState(null)
    const [listUsers, setListUsers] = useState([])
    const [listLoading, setListLoading] = useState(false)
    const [listError, setListError] = useState('')


    // FETCH PROFILE
    useEffect(() => {

        let cancelled = false

        async function fetchProfile() {

            if (!token || !profileId) {
                setLoading(false)
                return
            }

            try {
                setLoading(true)
                setError('')
                setIsEditing(false)

                const response = await apiFetch(
                    `${API_BASE}/users/${profileId}`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to load profile'
                    )
                }

                if (cancelled) return

                setProfileUser(data.user)

                // Update AuthContext only for our own profile
                if (isOwnProfile) {
                    updateUser(data.user)
                }

                setUsername(data.user.username)
                setEmail(data.user.email || '')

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

        fetchProfile()

        return () => {
            cancelled = true
        }

    }, [token, profileId, isOwnProfile])


    // FETCH POSTS OF THE VIEWED USER
    useEffect(() => {

        let cancelled = false

        async function fetchUserPosts() {

            if (!token || !profileId) {
                setPostsLoading(false)
                return
            }

            try {
                setPostsLoading(true)
                setPostsError('')
                setPosts([])

                const response = await apiFetch(
                    `${API_BASE}/users/${profileId}/posts`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to load posts'
                    )
                }

                if (!cancelled) {
                    setPosts(data.posts)
                }

            } catch (error) {
                if (!cancelled) {
                    setPostsError(error.message)
                }
            } finally {
                if (!cancelled) {
                    setPostsLoading(false)
                }
            }
        }

        fetchUserPosts()

        return () => {
            cancelled = true
        }

    }, [token, profileId])


    // FETCH FOLLOW STATISTICS
    useEffect(() => {

        let cancelled = false

        async function fetchFollowStats() {

            if (!token || !profileId) {
                return
            }

            try {
                setFollowError('')
                setFollowersCount(0)
                setFollowingCount(0)
                setIsFollowing(false)

                const response = await apiFetch(
                    `${API_BASE}/users/${profileId}/follow-stats`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to load follow statistics'
                    )
                }

                if (!cancelled) {
                    setFollowersCount(data.followers_count)
                    setFollowingCount(data.following_count)
                    setIsFollowing(data.is_following)
                }

            } catch (error) {
                if (!cancelled) {
                    setFollowError(error.message)
                }
            }
        }

        fetchFollowStats()

        return () => {
            cancelled = true
        }

    }, [token, profileId])


    // UPDATE PROFILE
    async function handleUpdateProfile(event) {

        event.preventDefault()

        if (!username.trim() || !email.trim()) {
            setError('Username and email are required')
            return
        }

        setSaving(true)
        setError('')
        setSuccess('')

        try {

            const response = await apiFetch(
                `${API_BASE}/users/${user.id}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        username: username,
                        email: email
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update profile'
                )
            }

            updateUser(data.user)
            setProfileUser(data.user)

            setUsername(data.user.username)
            setEmail(data.user.email)

            setIsEditing(false)
            setSuccess('Profile updated successfully!')

        } catch (error) {
            setError(error.message)
        } finally {
            setSaving(false)
        }
    }
// REFRESH FOLLOW STATISTICS
async function refreshFollowStats() {

    if (!token || !profileId) {
        return
    }

    const response = await apiFetch(
        `${API_BASE}/users/${profileId}/follow-stats`
    )

    const data = await response.json()

    if (!response.ok) {
        throw new Error(
            data.message || 'Unable to refresh follow statistics'
        )
    }

    setFollowersCount(data.followers_count)
    setFollowingCount(data.following_count)
    setIsFollowing(data.is_following)
}

    // FOLLOW OR UNFOLLOW A USER
    async function handleFollowToggle() {

        if (!token || !profileId || isOwnProfile) {
            return
        }

        setFollowLoading(true)
        setFollowError('')

        try {

            const response = await apiFetch(
                `${API_BASE}/users/${profileId}/follow`,
                {
                    method: isFollowing ? 'DELETE' : 'POST'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update follow status'
                )
            }

            // Refresh follow statistics
            const statsResponse = await apiFetch(
                `${API_BASE}/users/${profileId}/follow-stats`
            )

            const statsData = await statsResponse.json()

            if (!statsResponse.ok) {
                throw new Error(
                    statsData.message ||
                    'Unable to refresh follow statistics'
                )
            }

            setFollowersCount(statsData.followers_count)
            setFollowingCount(statsData.following_count)
            setIsFollowing(statsData.is_following)

        } catch (error) {
            setFollowError(error.message)
        } finally {
            setFollowLoading(false)
        }
    }
    // OPEN FOLLOWERS OR FOLLOWING LIST
async function handleOpenUserList(listType) {

    setActiveUserList(listType)
    setListUsers([])
    setListLoading(true)
    setListError('')

    try {

        const response = await apiFetch(
            `${API_BASE}/users/${profileId}/${listType}`
        )

        const data = await response.json()

        if (!response.ok) {
            throw new Error(
                data.message || 'Unable to load users'
            )
        }

        setListUsers(data[listType] || [])

    } catch (error) {
        setListError(error.message)
    } finally {
        setListLoading(false)
    }
}


    // CANCEL PROFILE EDITING
    function handleCancel() {

        setUsername(profileUser?.username || '')
        setEmail(profileUser?.email || '')

        setIsEditing(false)
        setError('')
        setSuccess('')
    }


    // LOGIN CHECK
    if (!token) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <h1>My Profile</h1>
                    <p>Please log in to view profiles.</p>
                </div>
            </div>
        )
    }


    // LOADING CHECK
    if (loading) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <p>Loading profile...</p>
                </div>
            </div>
        )
    }


    // PROFILE PAGE
    return (

        <div className="auth-page profile-page">

            <div className="auth-card profile-card">

                {/* PROFILE HEADING */}

                <div className="profile-heading">

                    <div className="profile-avatar-large">
                        {profileUser?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>

                    <h1>
                        {isOwnProfile
                            ? 'My Profile'
                            : profileUser?.username || 'User Profile'}
                    </h1>

                    <p className="auth-description">
                        {isOwnProfile
                            ? 'Manage your Connectify account'
                            : 'Connect with this user on Connectify'}
                    </p>


                    {/* FOLLOWER AND FOLLOWING COUNTS */}

                    <div className="profile-social-stats">

    {/* FOLLOWERS */}

    <button
        type="button"
        className="profile-stat profile-stat-button"
        onClick={() => handleOpenUserList('followers')}
    >
        <strong>{followersCount}</strong>
        <span>Followers</span>
    </button>


    {/* FOLLOWING */}

    <button
        type="button"
        className="profile-stat profile-stat-button"
        onClick={() => handleOpenUserList('following')}
    >
        <strong>{followingCount}</strong>
        <span>Following</span>
    </button>

</div>


                    {/* FOLLOW / UNFOLLOW BUTTON */}

                    {!isOwnProfile && (
                        <button
                            type="button"
                            className={
                                isFollowing
                                    ? 'profile-unfollow-button'
                                    : 'profile-follow-button'
                            }
                            onClick={handleFollowToggle}
                            disabled={followLoading}
                        >
                            {followLoading
                                ? 'Please wait...'
                                : isFollowing
                                    ? 'Unfollow'
                                    : 'Follow'}
                        </button>
                    )}

                    {followError && (
                        <p className="post-error">{followError}</p>
                    )}

                </div>


                {/* GENERAL ERRORS */}

                {error && (
                    <p className="post-error">{error}</p>
                )}

                {success && (
                    <p className="profile-success">{success}</p>
                )}


                {/* PROFILE DETAILS */}

                {!isEditing ? (

                    <div className="profile-details">

                        <div className="form-group">
                            <label>Username</label>
                            <p>{profileUser?.username}</p>
                        </div>


                        {/* EMAIL ONLY VISIBLE ON OWN PROFILE */}

                        {isOwnProfile && (
                            <div className="form-group">
                                <label>Email Address</label>
                                <p>{profileUser?.email}</p>
                            </div>
                        )}


                        {/* EDIT PROFILE BUTTON */}

                        {isOwnProfile && (
                            <button
                                type="button"
                                className="profile-edit-button"
                                onClick={() => {
                                    setIsEditing(true)
                                    setError('')
                                    setSuccess('')
                                }}
                            >
                                Edit Profile
                            </button>
                        )}

                    </div>

                ) : (

                    /* EDIT PROFILE FORM */

                    <form
                        className="profile-form"
                        onSubmit={handleUpdateProfile}
                    >

                        <div className="form-group">

                            <label htmlFor="profile-username">
                                Username
                            </label>

                            <input
                                id="profile-username"
                                type="text"
                                value={username}
                                onChange={(event) =>
                                    setUsername(event.target.value)
                                }
                                placeholder="Enter username"
                                maxLength="50"
                            />

                        </div>


                        <div className="form-group">

                            <label htmlFor="profile-email">
                                Email Address
                            </label>

                            <input
                                id="profile-email"
                                type="email"
                                value={email}
                                onChange={(event) =>
                                    setEmail(event.target.value)
                                }
                                placeholder="Enter email address"
                                maxLength="100"
                            />

                        </div>


                        <button
                            type="submit"
                            disabled={saving}
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>


                        <button
                            type="button"
                            className="profile-cancel-button"
                            onClick={handleCancel}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                    </form>

                )}


                {/* USER POSTS SECTION */}

                <div className="profile-posts-section">

                    <h2>
                        {isOwnProfile
                            ? 'My Posts'
                            : `Posts by ${profileUser?.username || 'this user'}`}
                    </h2>


                    {postsLoading && (
                        <p>Loading posts...</p>
                    )}


                    {postsError && (
                        <p className="post-error">{postsError}</p>
                    )}


                    {!postsLoading &&
                        !postsError &&
                        posts.length === 0 && (
                            <p>This user hasn't created any posts yet.</p>
                        )
                    }


                    <div className="profile-posts-list">

                        {posts.map((post) => (

                            <div
                                className="profile-post-item"
                                key={post.id}
                            >

                                <p>{post.content}</p>

                                <small>
                                    {post.created_at
                                        ? new Date(post.created_at).toLocaleString()
                                        : 'Just now'}
                                </small>

                            </div>

                        ))}

                    </div>
{/* FOLLOWERS AND FOLLOWING POPUP */}

{activeUserList && (
    <UserList
        title={
            activeUserList === 'followers'
                ? 'Followers'
                : 'Following'
        }
        users={listUsers}
        loading={listLoading}
        error={listError}
        isOwnProfile={isOwnProfile}
        onFollowChange={refreshFollowStats}
        onClose={() => setActiveUserList(null)}
    />
)}
                </div>

            </div>

        </div>
    )
}

export default Profile
