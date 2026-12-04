
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useLocation } from 'react-router-dom'

const API_BASE = 'http://127.0.0.1:5000/api'

function Messages() {
    const { user, apiFetch } = useAuth()
    const location = useLocation()

    const [conversations, setConversations] = useState([])
    const [selectedUser, setSelectedUser] = useState(location.state?.selectedUser || null)
    const [messages, setMessages] = useState([])
    const [newMessage, setNewMessage] = useState('')
    const [loadingConversations, setLoadingConversations] = useState(true)
    const [loadingMessages, setLoadingMessages] = useState(false)
    const [sending, setSending] = useState(false)
    const [error, setError] = useState('')

    const messagesEndRef = useRef(null)

    useEffect(() => {
        if (location.state?.selectedUser) {
            setSelectedUser(location.state.selectedUser)
        }
    }, [location.state])


    const loadConversations = useCallback(async (showError = true) => {
        try {
            const response = await apiFetch(`${API_BASE}/conversations`)
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load conversations')
            }

            setConversations(data.conversations || [])
        } catch (err) {
            if (showError) setError(err.message)
        } finally {
            setLoadingConversations(false)
        }
    }, [apiFetch])

    const loadMessages = useCallback(async (userId, showLoading = true) => {
        if (showLoading) setLoadingMessages(true)

        try {
            const response = await apiFetch(`${API_BASE}/messages/${userId}`)
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load messages')
            }

            setMessages(data.messages || [])

            const readResponse = await apiFetch(
                `${API_BASE}/messages/${userId}/read`,
                { method: 'PATCH' }
            )

            if (!readResponse.ok) {
                throw new Error('Unable to update message read status')
            }

            setConversations(previous =>
                previous.map(conversation =>
                    Number(conversation.user.id) === Number(userId)
                        ? { ...conversation, unread_count: 0 }
                        : conversation
                )
            )
        } catch (err) {
            if (showLoading) setError(err.message)
        } finally {
            if (showLoading) setLoadingMessages(false)
        }
    }, [apiFetch])

    useEffect(() => {
        loadConversations()

        const intervalId = window.setInterval(() => {
            loadConversations(false)
        }, 15000)

        return () => window.clearInterval(intervalId)
    }, [loadConversations])

    useEffect(() => {
        if (!selectedUser) return

        loadMessages(selectedUser.id)

        const intervalId = window.setInterval(() => {
            loadMessages(selectedUser.id, false)
        }, 5000)

        return () => window.clearInterval(intervalId)
    }, [selectedUser, loadMessages])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth'
        })
    }, [messages])

    async function handleSendMessage(event) {
        event.preventDefault()

        const content = newMessage.trim()

        if (!content || !selectedUser || sending) return

        setSending(true)
        setError('')

        try {
            const response = await apiFetch(
                `${API_BASE}/messages/${selectedUser.id}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ content })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Failed to send message')
            }

            setNewMessage('')

            await loadMessages(selectedUser.id, false)
            await loadConversations(false)
        } catch (err) {
            setError(err.message)
        } finally {
            setSending(false)
        }
    }

    function formatTime(dateString) {
        if (!dateString) return ''

        return new Date(dateString).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    return (
        <main className="messages-page">
            <div className="messages-container">

                <aside className="messages-sidebar">
                    <div className="messages-sidebar-header">
                        <h1>Messages</h1>
                        <p>Your conversations</p>
                    </div>

                    {loadingConversations ? (
                        <p className="messages-status">
                            Loading conversations...
                        </p>
                    ) : conversations.length === 0 ? (
                        <div className="messages-empty">
                            <span>✉</span>
                            <h3>No conversations yet</h3>
                            <p>Start a conversation with someone on Connectify.</p>
                        </div>
                    ) : (
                        <div className="conversation-list">
                            {conversations.map(conversation => {
                                const otherUser = conversation.user

                                return (
                                    <button
                                        key={otherUser.id}
                                        className={`conversation-item ${
                                            Number(selectedUser?.id) === Number(otherUser.id)
                                                ? 'selected'
                                                : ''
                                        }`}
                                        onClick={() => {
                                            setSelectedUser(otherUser)
                                            setMessages([])
                                            setError('')
                                        }}
                                    >
                                        <div className="conversation-avatar">
                                            {otherUser.username?.charAt(0).toUpperCase()}
                                        </div>

                                        <div className="conversation-info">
                                            <div className="conversation-top">
                                                <strong>{otherUser.username}</strong>

                                                {conversation.unread_count > 0 && (
                                                    <span className="unread-badge">
                                                        {conversation.unread_count}
                                                    </span>
                                                )}
                                            </div>

                                            <p>
                                                {conversation.last_message?.content || 'Start chatting'}
                                            </p>
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </aside>

                <section className="messages-chat">
                    {!selectedUser ? (
                        <div className="messages-welcome">
                            <div className="messages-welcome-icon">✉</div>
                            <h2>Your messages</h2>
                            <p>Select a conversation to start chatting.</p>
                        </div>
                    ) : (
                        <>
                            <header className="chat-header">
                                <div className="conversation-avatar">
                                    {selectedUser.username?.charAt(0).toUpperCase()}
                                </div>

                                <div>
                                    <h2>{selectedUser.username}</h2>
                                    <p>Connectify conversation</p>
                                </div>
                            </header>

                            <div className="chat-messages">
                                {loadingMessages ? (
                                    <p className="messages-status">
                                        Loading messages...
                                    </p>
                                ) : messages.length === 0 ? (
                                    <div className="chat-empty">
                                        <h3>Say hello!</h3>
                                        <p>This is the beginning of your conversation.</p>
                                    </div>
                                ) : (
                                    messages.map(message => {
                                        const isOwnMessage =
                                            Number(message.sender_id) === Number(user?.id)

                                        return (
                                            <div
                                                key={message.id}
                                                className={`message-row ${
                                                    isOwnMessage ? 'own-message' : 'received-message'
                                                }`}
                                            >
                                                <div className="message-bubble">
                                                    <p>{message.content}</p>
                                                    <span>{formatTime(message.created_at)}</span>
                                                </div>
                                            </div>
                                        )
                                    })
                                )}

                                <div ref={messagesEndRef} />
                            </div>

                            {error && (
                                <p className="messages-error">{error}</p>
                            )}

                            <form className="message-form" onSubmit={handleSendMessage}>
                                <input
                                    type="text"
                                    placeholder="Write a message..."
                                    value={newMessage}
                                    onChange={event => setNewMessage(event.target.value)}
                                    maxLength={5000}
                                />

                                <button
                                    type="submit"
                                    disabled={!newMessage.trim() || sending}
                                >
                                    {sending ? 'Sending...' : 'Send'}
                                </button>
                            </form>
                        </>
                    )}
                </section>

            </div>
        </main>
    )
}

export default Messages