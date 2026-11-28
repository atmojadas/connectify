import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

function Profile() {

    const { token, user, apiFetch, updateUser } = useAuth()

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

    // FETCH PROFILE
    useEffect(() => {

        async function fetchProfile() {

            if (!token) {
                setLoading(false)
                return
            }

            try {
                const response = await apiFetch(
                    'http://127.0.0.1:5000/api/profile'
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to load profile')
                }

                updateUser(data.user)

                setUsername(data.user.username)
                setEmail(data.user.email)

            } catch (error) {
                setError(error.message)
            } finally {
                setLoading(false)
            }
        }

        fetchProfile()

    }, [token])

        // FETCH USER POSTS
    useEffect(() => {

        async function fetchUserPosts() {

            if (!token || !user?.id) {
                setPostsLoading(false)
                return
            }

            try {
                setPostsLoading(true)
                setPostsError('')

                const response = await apiFetch(
                    `http://127.0.0.1:5000/api/users/${user.id}/posts`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to load posts')
                }

                setPosts(data.posts)

            } catch (error) {
                setPostsError(error.message)
            } finally {
                setPostsLoading(false)
            }
        }

        fetchUserPosts()

    }, [token, user?.id])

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
                        {username.charAt(0).toUpperCase() || 'U'}
                    </div>

                    <h1>My Profile</h1>

                    <p className="auth-description">
                        Manage your Connectify account
                    </p>

                </div>

                {error && (
                    <p className="post-error">{error}</p>
                )}

                {success && (
                    <p className="profile-success">{success}</p>
                )}

                {!isEditing ? (

                    <div className="profile-details">

                        <div className="form-group">
                            <label>User ID</label>
                            <p>{user?.id}</p>
                        </div>

                        <div className="form-group">
                            <label>Username</label>
                            <p>{user?.username}</p>
                        </div>

                        <div className="form-group">
                            <label>Email Address</label>
                            <p>{user?.email}</p>
                        </div>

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