import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useParams } from 'react-router-dom'

function Profile() {

    const { token, user, apiFetch, updateUser } = useAuth()
    // Get the profile user ID from the URL
    const { userId } = useParams()

// Determine whose profile is being viewed
    const profileId = userId ? Number(userId) : user?.id

// Check whether this is our own profile
    const isOwnProfile = !userId || Number(userId) === Number(user?.id)
    // Store the profile currently being viewed
    const [profileUser, setProfileUser] = useState(null)

    const [username, setUsername] = useState(user?.username || '')
    const [email, setEmail] = useState(user?.email || '')

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [isEditing, setIsEditing] = useState(false)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const [posts, setPosts] = useState([])
    const [postsLoading, setPostsLoading] = useState(true)
    const [postsError, setPostsError] = useState('')

    // FOLLOW SYSTEM STATE
    const [followersCount, setFollowersCount] = useState(0)
    const [followingCount, setFollowingCount] = useState(0)
    const [isFollowing, setIsFollowing] = useState(false)
    const [followLoading, setFollowLoading] = useState(false)
    const [followError, setFollowError] = useState('')

    // FETCH PROFILE
    // FETCH PROFILE
useEffect(() => {

    async function fetchProfile() {

        if (!token || !profileId) {
            setLoading(false)
            return
        }

        try {
            setLoading(true)
            setError('')

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/users/${profileId}`
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to load profile'
                )
            }

            // Store the profile being viewed
            setProfileUser(data.user)

            // Update AuthContext only for our own profile
            if (isOwnProfile) {
                updateUser(data.user)
            }

            setUsername(data.user.username)
            setEmail(data.user.email)

        } catch (error) {
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    fetchProfile()

}, [token, profileId])

        // FETCH USER POSTS
   // FETCH POSTS OF THE VIEWED USER
useEffect(() => {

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
                `http://127.0.0.1:5000/api/users/${profileId}/posts`
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to load posts'
                )
            }

            setPosts(data.posts)

        } catch (error) {
            setPostsError(error.message)
        } finally {
            setPostsLoading(false)
        }
    }

    fetchUserPosts()

}, [token, profileId])


// FETCH FOLLOW STATISTICS
useEffect(() => {

    async function fetchFollowStats() {

        if (!token || !profileId) {
            return
        }

        try {
            setFollowError('')

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/users/${profileId}/follow-stats`
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to load follow statistics'
                )
            }

            setFollowersCount(data.followers_count)
            setFollowingCount(data.following_count)
            setIsFollowing(data.is_following)

        } catch (error) {
            setFollowError(error.message)
        }
    }

    fetchFollowStats()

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
                `http://127.0.0.1:5000/api/users/${user.id}`,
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
                throw new Error(data.message || 'Unable to update profile')
            }

            updateUser(data.user)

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

    // FOLLOW OR UNFOLLOW A USER
async function handleFollowToggle() {

    if (!token || !profileId || isOwnProfile) {
        return
    }

    setFollowLoading(true)
    setFollowError('')

    try {

        const response = await apiFetch(
            `http://127.0.0.1:5000/api/users/${profileId}/follow`,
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

        // Refresh follow statistics after the action
        const statsResponse = await apiFetch(
            `http://127.0.0.1:5000/api/users/${profileId}/follow-stats`
        )

        const statsData = await statsResponse.json()

        if (!statsResponse.ok) {
            throw new Error(
                statsData.message || 'Unable to refresh follow statistics'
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

    // CANCEL EDITING
    function handleCancel() {

        setUsername(user?.username || '')
        setEmail(user?.email || '')

        setIsEditing(false)
        setError('')
        setSuccess('')
    }

    if (!token) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <h1>My Profile</h1>
                    <p>Please log in to view your profile.</p>
                </div>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <p>Loading your profile...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="auth-page profile-page">

            <div className="auth-card profile-card">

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

    <div className="profile-stat">
        <strong>{followersCount}</strong>
        <span>Followers</span>
    </div>

    <div className="profile-stat">
        <strong>{followingCount}</strong>
        <span>Following</span>
    </div>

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

                {error && (
                    <p className="post-error">{error}</p>
                )}

                {success && (
                    <p className="profile-success">{success}</p>
                )}

                {!isEditing ? (

                    <div className="profile-details">

                        {isOwnProfile && (
    <div className="form-group">
        <label>Email Address</label>
        <p>{profileUser?.email}</p>
    </div>
)}

                        <div className="form-group">
                            <label>Username</label>
                            <p>{profileUser?.username}</p>
                        </div>

                        <div className="form-group">
                            <label>Email Address</label>
                            <p>{profileUser?.email}</p>
                        </div>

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

                    <h2>My Posts</h2>

                    {postsLoading && (
                        <p>Loading your posts...</p>
                    )}

                    {postsError && (
                        <p className="post-error">{postsError}</p>
                    )}

                    {!postsLoading && !postsError && posts.length === 0 && (
                        <p>You haven't created any posts yet.</p>
                    )}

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

                </div>

            </div>

        </div>
    )
}

export default Profile