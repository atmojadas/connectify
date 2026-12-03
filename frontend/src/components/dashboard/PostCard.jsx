
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { Link } from 'react-router-dom'

function PostCard({
    post,
    onPostUpdated,
    onPostDeleted,
    onPostUnsaved
}) {

    const { token, user, apiFetch } = useAuth()

    // POST EDITING STATE
    const [isEditing, setIsEditing] = useState(false)
    const [editedContent, setEditedContent] = useState(post.content)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // COMMENTS STATE
    const [comments, setComments] = useState([])
    const [showComments, setShowComments] = useState(false)
    const [commentsLoaded, setCommentsLoaded] = useState(false)
    const [commentContent, setCommentContent] = useState('')
    const [commentsLoading, setCommentsLoading] = useState(false)
    const [commentSubmitting, setCommentSubmitting] = useState(false)
    const [commentsError, setCommentsError] = useState('')
    const [editingCommentId, setEditingCommentId] = useState(null)
    const [editedCommentContent, setEditedCommentContent] = useState('')
    const [commentActionLoading, setCommentActionLoading] = useState(false)

    // LIKES STATE
    const [likeCount, setLikeCount] = useState(0)
    const [likedByUser, setLikedByUser] = useState(false)
    const [likesLoading, setLikesLoading] = useState(true)
    const [likesError, setLikesError] = useState('')

    // SAVED POSTS STATE
    const [isSaved, setIsSaved] = useState(false)
    const [saveLoading, setSaveLoading] = useState(false)
    const [saveError, setSaveError] = useState('')


    // FETCH LIKES
    useEffect(() => {

        let cancelled = false

        async function fetchLikes() {

            setLikesLoading(true)
            setLikesError('')

            try {

                const response = await apiFetch(
                    `http://127.0.0.1:5000/api/posts/${post.id}/likes`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to load likes'
                    )
                }

                if (!cancelled) {
                    setLikeCount(data.like_count)
                    setLikedByUser(data.liked_by_user)
                }

            } catch (error) {

                if (!cancelled) {
                    setLikesError(error.message)
                }

            } finally {

                if (!cancelled) {
                    setLikesLoading(false)
                }
            }
        }

        fetchLikes()

        return () => {
            cancelled = true
        }

    }, [post.id, apiFetch])


    // FETCH SAVED POST STATUS
    useEffect(() => {

        let cancelled = false

        async function fetchSaveStatus() {

            if (!token) {
                setIsSaved(false)
                return
            }

            try {

                const response = await apiFetch(
                    `http://127.0.0.1:5000/api/posts/${post.id}/save-status`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to check saved status'
                    )
                }

                if (!cancelled) {
                    setIsSaved(data.is_saved)
                    setSaveError('')
                }

            } catch (error) {

                if (!cancelled) {
                    setSaveError(error.message)
                }
            }
        }

        fetchSaveStatus()

        return () => {
            cancelled = true
        }

    }, [post.id, token])


    // LIKE / UNLIKE A POST
    async function handleToggleLike() {

        if (!token) {
            setLikesError('Please log in to like a post')
            return
        }

        setLikesLoading(true)
        setLikesError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/posts/${post.id}/likes`,
                {
                    method: likedByUser ? 'DELETE' : 'POST'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update like'
                )
            }

            setLikedByUser(!likedByUser)

            setLikeCount(previousCount =>
                likedByUser
                    ? Math.max(previousCount - 1, 0)
                    : previousCount + 1
            )

        } catch (error) {

            setLikesError(error.message)

        } finally {

            setLikesLoading(false)
        }
    }


    // SAVE OR UNSAVE A POST
    async function handleToggleSave() {

        if (!token) {
            setSaveError('Please log in to save posts')
            return
        }

        const wasSaved = isSaved

        setSaveLoading(true)
        setSaveError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/posts/${post.id}/save`,
                {
                    method: wasSaved ? 'DELETE' : 'POST'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update saved post'
                )
            }

            setIsSaved(!wasSaved)

            // Remove the post from Saved Posts page after unsaving
            if (wasSaved && onPostUnsaved) {
                onPostUnsaved(post.id)
            }

        } catch (error) {

            setSaveError(error.message)

        } finally {

            setSaveLoading(false)
        }
    }


    // FETCH COMMENTS
    async function handleToggleComments() {

        const nextState = !showComments

        setShowComments(nextState)

        if (nextState && !commentsLoaded) {

            setCommentsLoading(true)
            setCommentsError('')

            try {

                const response = await apiFetch(
                    `http://127.0.0.1:5000/api/posts/${post.id}/comments`
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to load comments'
                    )
                }

                setComments(data.comments)
                setCommentsLoaded(true)

            } catch (error) {

                setCommentsError(error.message)

            } finally {

                setCommentsLoading(false)
            }
        }
    }


    // ADD COMMENT
    async function handleAddComment(event) {

        event.preventDefault()

        if (!commentContent.trim()) {
            setCommentsError('Comment cannot be empty')
            return
        }

        if (!token) {
            setCommentsError('Please log in to comment')
            return
        }

        setCommentSubmitting(true)
        setCommentsError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/posts/${post.id}/comments`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        content: commentContent
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to add comment'
                )
            }

            setComments(previousComments => [
                ...previousComments,
                data.comment
            ])

            setCommentContent('')

        } catch (error) {

            setCommentsError(error.message)

        } finally {

            setCommentSubmitting(false)
        }
    }


    // DELETE COMMENT
    async function handleDeleteComment(commentId) {

        const confirmed = window.confirm(
            'Are you sure you want to delete this comment?'
        )

        if (!confirmed) return

        if (!token) {
            setCommentsError('Please log in to delete a comment')
            return
        }

        setCommentActionLoading(true)
        setCommentsError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/comments/${commentId}`,
                {
                    method: 'DELETE'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to delete comment'
                )
            }

            setComments(previousComments =>
                previousComments.filter(
                    comment => comment.id !== commentId
                )
            )

        } catch (error) {

            setCommentsError(error.message)

        } finally {

            setCommentActionLoading(false)
        }
    }


    // CHECK POST OWNERSHIP
    const isOwner = user &&
        Number(user.id) === Number(post.user_id)


    // UPDATE POST
    async function handleUpdate() {

        if (!editedContent.trim()) {
            setError('Post content cannot be empty')
            return
        }

        setLoading(true)
        setError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/posts/${post.id}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        content: editedContent
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update post'
                )
            }

            onPostUpdated(data.post)
            setIsEditing(false)

        } catch (error) {

            setError(error.message)

        } finally {

            setLoading(false)
        }
    }

    // RENDER CLICKABLE HASHTAGS
function renderContentWithHashtags(content) {
    return content.split(/(#[a-zA-Z0-9_]+)/g).map((part, index) => {
        if (part.startsWith('#')) {
            return (
                <Link
                    key={index}
                    to={`/explore?type=posts&q=${encodeURIComponent(part)}`}
                    className="post-hashtag"
                >
                    {part}
                </Link>
            )
        }

        return part
    })
}


    // UPDATE COMMENT
    async function handleUpdateComment(commentId) {

        if (!editedCommentContent.trim()) {
            setCommentsError('Comment cannot be empty')
            return
        }

        if (!token) {
            setCommentsError('Please log in to edit a comment')
            return
        }

        setCommentActionLoading(true)
        setCommentsError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/comments/${commentId}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        content: editedCommentContent
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update comment'
                )
            }

            setComments(previousComments =>
                previousComments.map(comment =>
                    comment.id === commentId
                        ? data.comment
                        : comment
                )
            )

            setEditingCommentId(null)
            setEditedCommentContent('')

        } catch (error) {

            setCommentsError(error.message)

        } finally {

            setCommentActionLoading(false)
        }
    }


    // DELETE POST
    async function handleDelete() {

        const confirmed = window.confirm(
            'Are you sure you want to delete this post?'
        )

        if (!confirmed) return

        setLoading(true)
        setError('')

        try {

            const response = await apiFetch(
                `http://127.0.0.1:5000/api/posts/${post.id}`,
                {
                    method: 'DELETE'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to delete post'
                )
            }

            onPostDeleted(post.id)

        } catch (error) {

            setError(error.message)

        } finally {

            setLoading(false)
        }
    }


    return (

        <article className="post-card">

            {/* POST HEADER */}

            <div className="post-header">

                <div className="post-avatar">
                    {post.username?.charAt(0).toUpperCase() || 'U'}
                </div>

                <div className="post-author">

                    <h3>{post.username}</h3>

                    <span>
                        {post.created_at || 'Just now'}
                    </span>

                </div>


                {/* OWNER ACTIONS */}

                {isOwner && (

                    <div className="post-owner-actions">

                        <button
                            type="button"
                            onClick={() => {
                                setEditedContent(post.content)
                                setIsEditing(!isEditing)
                                setError('')
                            }}
                            disabled={loading}
                        >
                            {isEditing ? 'Cancel' : 'Edit'}
                        </button>

                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={loading}
                        >
                            Delete
                        </button>

                    </div>

                )}

            </div>


            {/* POST CONTENT */}

            <div className="post-content">

                {isEditing ? (

                    <div className="post-edit-form">

                        <textarea
                            className="post-edit-textarea"
                            value={editedContent}
                            onChange={event =>
                                setEditedContent(event.target.value)
                            }
                            rows="4"
                            placeholder="Edit your post..."
                        />

                        <button
                            className="post-edit-button"
                            type="button"
                            onClick={handleUpdate}
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>

                    </div>

                ) : (

                    <p>{renderContentWithHashtags(post.content)}</p>

                )}

            </div>


            {/* POST ERRORS */}

            {error && (
                <p className="post-error">{error}</p>
            )}


            {/* POST ACTIONS */}

            <div className="post-actions">

                {likesError && (
                    <p className="post-error">
                        {likesError}
                    </p>
                )}

                {saveError && (
                    <p className="post-error">
                        {saveError}
                    </p>
                )}


                {/* COMMENT BUTTON */}

                <button
                    type="button"
                    onClick={handleToggleComments}
                >
                    ◯ <span>Comment ({comments.length})</span>
                </button>


                {/* LIKE BUTTON */}

                <button
                    type="button"
                    onClick={handleToggleLike}
                    disabled={likesLoading}
                >
                    {likedByUser ? '♥' : '♡'}

                    <span>
                        {likedByUser ? 'Liked' : 'Like'} ({likeCount})
                    </span>
                </button>


                {/* SHARE BUTTON */}

                <button type="button">
                    ↗ <span>Share</span>
                </button>


                {/* SAVE / UNSAVE BUTTON */}

                {token && (

                    <button
                        type="button"
                        className={`post-save-button ${isSaved ? 'is-saved' : ''}`}
                        onClick={handleToggleSave}
                        disabled={saveLoading}
                        aria-pressed={isSaved}
                    >

                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill={isSaved ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z" />
                        </svg>

                        <span>
                            {saveLoading
                                ? 'Saving...'
                                : isSaved
                                    ? 'Saved'
                                    : 'Save'}
                        </span>

                    </button>

                )}

            </div>


            {/* COMMENTS SECTION */}

            {showComments && (

                <div className="comments-section">

                    <h4>Comments</h4>


                    {commentsLoading && (
                        <p>Loading comments...</p>
                    )}


                    {commentsError && (
                        <p className="post-error">
                            {commentsError}
                        </p>
                    )}


                    {!commentsLoading && comments.length === 0 && (

                        <p>
                            No comments yet. Be the first to comment!
                        </p>

                    )}


                    {/* COMMENTS LIST */}

                    <div className="comments-list">

                        {comments.map(comment => (

                            <div
                                className="comment-item"
                                key={comment.id}
                            >

                                <strong>{comment.username}</strong>


                                {editingCommentId === comment.id ? (

                                    <div className="comment-edit-form">

                                        <textarea
                                            value={editedCommentContent}
                                            onChange={event =>
                                                setEditedCommentContent(
                                                    event.target.value
                                                )
                                            }
                                            rows="2"
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleUpdateComment(comment.id)
                                            }
                                            disabled={commentActionLoading}
                                        >
                                            {commentActionLoading
                                                ? 'Saving...'
                                                : 'Save'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingCommentId(null)
                                                setEditedCommentContent('')
                                                setCommentsError('')
                                            }}
                                            disabled={commentActionLoading}
                                        >
                                            Cancel
                                        </button>

                                    </div>

                                ) : (

                                    <p>{comment.content}</p>

                                )}


                                <small>{comment.created_at}</small>


                                {/* COMMENT OWNER ACTIONS */}

                                {user &&
                                    Number(user.id) === Number(comment.user_id) &&
                                    editingCommentId !== comment.id && (

                                        <div className="comment-owner-actions">

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingCommentId(comment.id)
                                                    setEditedCommentContent(comment.content)
                                                    setCommentsError('')
                                                }}
                                                disabled={commentActionLoading}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDeleteComment(comment.id)
                                                }
                                                disabled={commentActionLoading}
                                            >
                                                Delete
                                            </button>

                                        </div>

                                    )}

                            </div>

                        ))}

                    </div>


                    {/* ADD COMMENT FORM */}

                    <form
                        className="comment-form"
                        onSubmit={handleAddComment}
                    >

                        <input
                            type="text"
                            placeholder="Write a comment..."
                            value={commentContent}
                            onChange={event =>
                                setCommentContent(event.target.value)
                            }
                        />

                        <button
                            type="submit"
                            disabled={commentSubmitting}
                        >
                            {commentSubmitting
                                ? 'Posting...'
                                : 'Post'}
                        </button>

                    </form>

                </div>

            )}

        </article>
    )
}

export default PostCard
