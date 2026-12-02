
import { useEffect, useRef, useState, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'

import Sidebar from '../components/dashboard/Sidebar'
import PostComposer from '../components/dashboard/PostComposer'
import PostCard from '../components/dashboard/PostCard'
import RightSidebar from '../components/dashboard/RightSidebar'

const API_BASE = 'http://127.0.0.1:5000/api'

function Home() {

    const { token, apiFetch } = useAuth()

    const [posts, setPosts] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [error, setError] = useState('')

    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(false)

    const loadMoreSentinelRef = useRef(null)
    const loadingMoreRef = useRef(false)


    // FETCH INITIAL FEED
    useEffect(() => {

        let cancelled = false

        async function fetchFeed() {

            try {

                setLoading(true)
                setError('')
                setPosts([])
                setPage(1)
                setHasMore(false)

                const url = token
                    ? `${API_BASE}/feed?page=1&per_page=10`
                    : `${API_BASE}/posts`

                const response = token
                    ? await apiFetch(url)
                    : await fetch(url)

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || data.msg || 'Unable to load posts'
                    )
                }

                if (!cancelled) {
                    setPosts(data.posts || [])
                    setPage(data.page || 1)
                    setHasMore(Boolean(data.has_more))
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

        fetchFeed()

        return () => {
            cancelled = true
        }

    }, [token])


    // LOAD MORE POSTS
    const handleLoadMore = useCallback(async () => {

        if (
            !token ||
            !hasMore ||
            loadingMoreRef.current
        ) {
            return
        }

        loadingMoreRef.current = true
        setLoadingMore(true)
        setError('')

        try {

            const nextPage = page + 1

            const response = await apiFetch(
                `${API_BASE}/feed?page=${nextPage}&per_page=10`
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || data.msg || 'Unable to load more posts'
                )
            }

            setPosts(previousPosts => {

                const existingIds = new Set(
                    previousPosts.map(post => post.id)
                )

                const newPosts = (data.posts || []).filter(
                    post => !existingIds.has(post.id)
                )

                return [...previousPosts, ...newPosts]
            })

            setPage(data.page || nextPage)
            setHasMore(Boolean(data.has_more))

        } catch (error) {

            setError(error.message)

        } finally {

            loadingMoreRef.current = false
            setLoadingMore(false)
        }

    }, [token, hasMore, page, apiFetch])


    // AUTOMATIC INFINITE SCROLLING
    useEffect(() => {

        const sentinel = loadMoreSentinelRef.current

        if (
            !sentinel ||
            !token ||
            loading ||
            loadingMore ||
            !hasMore
        ) {
            return
        }

        const observer = new IntersectionObserver(
            (entries) => {

                if (entries[0].isIntersecting) {
                    handleLoadMore()
                }

            },
            {
                root: null,
                rootMargin: '300px 0px',
                threshold: 0
            }
        )

        observer.observe(sentinel)

        return () => {
            observer.disconnect()
        }

    }, [token, loading, loadingMore, hasMore, handleLoadMore])


    // ADD NEW POST TO FEED
    function handlePostCreated(newPost) {

        setPosts(previousPosts => [
            newPost,
            ...previousPosts
        ])
    }


    // UPDATE POST
    function handlePostUpdated(updatedPost) {

        setPosts(previousPosts =>
            previousPosts.map(post =>
                post.id === updatedPost.id
                    ? updatedPost
                    : post
            )
        )
    }


    // DELETE POST
    function handlePostDeleted(postId) {

        setPosts(previousPosts =>
            previousPosts.filter(post =>
                post.id !== postId
            )
        )
    }


    return (

        <div className="dashboard-layout">

            <Sidebar />

            <main className="dashboard-feed">

                {/* FEED HEADING */}

                <div className="feed-heading">

                    <div>
                        <h1>Your Feed</h1>

                        <p>
                            {token
                                ? 'Posts from you and people you follow.'
                                : 'Discover what is happening in your community.'}
                        </p>
                    </div>

                </div>


                {/* CREATE POST */}

                <PostComposer
                    onPostCreated={handlePostCreated}
                />


                {/* FEED POSTS */}

                <div className="feed-posts">

                    {loading && (
                        <p>Loading your feed...</p>
                    )}

                    {error && (
                        <p className="post-error">{error}</p>
                    )}

                    {!loading && !error && posts.length === 0 && (
                        <p>
                            {token
                                ? 'No posts yet. Create a post or follow people to build your feed!'
                                : 'No posts yet. Be the first to share something!'}
                        </p>
                    )}

                    {posts.map(post => (

                        <PostCard
                            key={post.id}
                            post={post}
                            onPostUpdated={handlePostUpdated}
                            onPostDeleted={handlePostDeleted}
                        />

                    ))}

                </div>


                {/* INFINITE SCROLL SENTINEL */}

                {token && hasMore && (

                    <div
                        ref={loadMoreSentinelRef}
                        className="feed-scroll-sentinel"
                        aria-live="polite"
                    >
                        {loadingMore
                            ? 'Loading more posts...'
                            : 'Scroll to discover more posts'}
                    </div>

                )}

                {!loading && !hasMore && posts.length > 0 && (
                    <p className="feed-end-message">
                        You're all caught up!
                    </p>
                )}

            </main>

            <RightSidebar />

        </div>
    )
}

export default Home
