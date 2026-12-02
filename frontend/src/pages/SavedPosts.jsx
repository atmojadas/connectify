
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

import Sidebar from '../components/dashboard/Sidebar'
import PostCard from '../components/dashboard/PostCard'

const API_BASE = 'http://127.0.0.1:5000/api'

function SavedPosts() {

    const { token, apiFetch } = useAuth()

    const [posts, setPosts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')


    // FETCH SAVED POSTS
    useEffect(() => {

        let cancelled = false

        async function fetchSavedPosts() {

            if (!token) {
                setLoading(false)
                return
            }

            try {

                setLoading(true)
                setError('')

                const response = await apiFetch(
                    `${API_BASE}/saved-posts`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || data.msg ||
                        'Unable to load saved posts'
                    )
                }

                if (!cancelled) {
                    setPosts(data.saved_posts || [])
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

        fetchSavedPosts()

        return () => {
            cancelled = true
        }

    }, [token])


    // UPDATE POST
    function handlePostUpdated(updatedPost) {

        setPosts(previousPosts =>
            previousPosts.map(post =>
                post.id === updatedPost.id
                    ? { ...post, ...updatedPost }
                    : post
            )
        )
    }


    // REMOVE UNSAVED POST
    function handlePostUnsaved(postId) {

        setPosts(previousPosts =>
            previousPosts.filter(post => post.id !== postId)
        )
    }


    // REMOVE DELETED POST
    function handlePostDeleted(postId) {

        setPosts(previousPosts =>
            previousPosts.filter(post => post.id !== postId)
        )
    }


    if (!token) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <h1>Saved Posts</h1>
                    <p>Please log in to view your saved posts.</p>
                </div>
            </div>
        )
    }


    return (

        <div className="dashboard-layout">

            <Sidebar />

            <main className="dashboard-feed">

                <div className="feed-heading">
                    <div>
                        <h1>Saved Posts</h1>
                        <p>Your personal collection of bookmarked posts.</p>
                    </div>
                </div>


                <div className="feed-posts">

                    {loading && (
                        <p>Loading saved posts...</p>
                    )}

                    {error && (
                        <p className="post-error">{error}</p>
                    )}

                    {!loading && !error && posts.length === 0 && (
                        <div className="saved-posts-empty">
                            <h2>No saved posts yet</h2>
                            <p>
                                Save posts from your feed to find them here.
                            </p>
                        </div>
                    )}


                    {!loading && posts.map(post => (

                        <PostCard
                            key={post.id}
                            post={post}
                            onPostUpdated={handlePostUpdated}
                            onPostDeleted={handlePostDeleted}
                            onPostUnsaved={handlePostUnsaved}
                        />

                    ))}

                </div>

            </main>

        </div>
    )
}

export default SavedPosts
