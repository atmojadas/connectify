
import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Explore() {
  const API_BASE = 'http://127.0.0.1:5000/api'
  const { apiFetch, token } = useAuth()
  const [searchParams] = useSearchParams()

  const [searchType, setSearchType] = useState('users')
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState([])
  const [suggestedUsers, setSuggestedUsers] = useState([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const [trendingHashtags, setTrendingHashtags] = useState([])
  const [trendingLoading, setTrendingLoading] = useState(true)

  // FETCH SUGGESTED USERS
  const fetchSuggestedUsers = async () => {
    try {
      setSuggestionsLoading(true)

      const response = await apiFetch(
        `${API_BASE}/explore/suggested-users`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load suggestions')
      }

      setSuggestedUsers(data.users || [])
    } catch (err) {
      setError(err.message || 'Could not load suggestions')
    } finally {
      setSuggestionsLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchSuggestedUsers()
    }
  }, [token])

  // FETCH TRENDING HASHTAGS
useEffect(() => {
  const fetchTrendingHashtags = async () => {
    try {
      const response = await apiFetch(
        `${API_BASE}/explore/trending-hashtags`
      )

      const data = await response.json()

      if (response.ok) {
        setTrendingHashtags(data.hashtags || [])
      }
    } catch (err) {
      console.error('Could not load trending hashtags:', err)
    } finally {
      setTrendingLoading(false)
    }
  }

  fetchTrendingHashtags()
}, [])

  // NORMAL SEARCH
  const handleSearch = async (e) => {
    e.preventDefault()

    const searchTerm = query.trim()

    if (!searchTerm) return

    try {
      setLoading(true)
      setError('')
      setSearched(false)

      const endpoint =
        searchType === 'users'
          ? `${API_BASE}/search/users?q=${encodeURIComponent(searchTerm)}&per_page=20`
          : `${API_BASE}/search/posts?q=${encodeURIComponent(searchTerm)}&per_page=20`

      const response = await apiFetch(endpoint)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Search failed')
      }

      if (searchType === 'users') {
        setUsers(data.users || [])
      } else {
        setPosts(data.posts || [])
      }

      setSearched(true)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  // AUTOMATIC HASHTAG SEARCH
  useEffect(() => {
    const type = searchParams.get('type')
    const term = searchParams.get('q')

    if (type !== 'posts' || !term) return

    setSearchType('posts')
    setQuery(term)
    setLoading(true)
    setError('')
    setSearched(false)

    let cancelled = false

    async function searchHashtag() {
      try {
        const response = await apiFetch(
          `${API_BASE}/search/posts?q=${encodeURIComponent(term)}&per_page=20`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Search failed')
        }

        if (!cancelled) {
          setPosts(data.posts || [])
          setSearched(true)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Something went wrong')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    searchHashtag()

    return () => {
      cancelled = true
    }
  }, [searchParams, apiFetch])

  // CHANGE SEARCH TYPE
  const changeSearchType = (type) => {
    setSearchType(type)
    setUsers([])
    setPosts([])
    setSearched(false)
    setError('')
  }

  return (
    <div className="explore-page">
      <h2>Explore</h2>
      <p>Discover people and posts on Connectify.</p>

      <div className="explore-tabs">
        <button
          className={searchType === 'users' ? 'active' : ''}
          onClick={() => changeSearchType('users')}
        >
          People
        </button>

        <button
          className={searchType === 'posts' ? 'active' : ''}
          onClick={() => changeSearchType('posts')}
        >
          Posts
        </button>
      </div>

      <form onSubmit={handleSearch} className="explore-search-form">
        <input
          type="text"
          placeholder={
            searchType === 'users'
              ? 'Search users by username...'
              : 'Search posts by keywords...'
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={searchType === 'users' ? 50 : 200}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <p className="explore-error">{error}</p>}

      {/* TRENDING HASHTAGS */}
<div className="explore-results trending-hashtags">
  <h3>Trending Hashtags</h3>

  {trendingLoading ? (
    <p>Loading trending hashtags...</p>
  ) : trendingHashtags.length === 0 ? (
    <p>No trending hashtags yet.</p>
  ) : (
    <div className="trending-hashtag-list">
      {trendingHashtags.map((item) => (
        <Link
          key={item.hashtag}
          to={`/explore?type=posts&q=${encodeURIComponent(item.hashtag)}`}
          className="trending-hashtag"
        >
          <strong>{item.hashtag}</strong>
          <span>{item.post_count} posts</span>
        </Link>
      ))}
    </div>
  )}
</div>

      {/* SUGGESTED PEOPLE */}
      {searchType === 'users' && !searched && (
        <div className="explore-results">
          <h3>Suggested People</h3>

          {suggestionsLoading ? (
            <p>Loading suggestions...</p>
          ) : suggestedUsers.length === 0 ? (
            <p>No suggestions available right now.</p>
          ) : (
            suggestedUsers.map((user) => (
              <div key={user.id} className="explore-user">
                <strong>@{user.username}</strong>

                <Link to={`/users/${user.id}`}>
                  View Profile
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {/* USER SEARCH RESULTS */}
      {searched && !loading && searchType === 'users' && (
        <div className="explore-results">
          <h3>People ({users.length})</h3>

          {users.length === 0 ? (
            <p>No users found.</p>
          ) : (
            users.map((user) => (
              <div key={user.id} className="explore-user">
                <strong>@{user.username}</strong>

                <Link to={`/users/${user.id}`}>
                  View Profile
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {/* POST SEARCH RESULTS */}
      {searched && !loading && searchType === 'posts' && (
        <div className="explore-results">
          <h3>Posts ({posts.length})</h3>

          {posts.length === 0 ? (
            <p>No posts found.</p>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="explore-post">
                <div className="explore-post-header">
                  <Link to={`/users/${post.user_id}`}>
                    @{post.username}
                  </Link>

                  <span>
                    {post.created_at
                      ? new Date(post.created_at).toLocaleDateString()
                      : ''}
                  </span>
                </div>

                <p>{post.content}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default Explore
