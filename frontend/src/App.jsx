
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'

import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
import SavedPosts from './pages/SavedPosts'
import Explore from './pages/Explore'
import Messages from './pages/Messages'

import './App.css'

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Navbar />

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/users/:userId" element={<Profile />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/saved" element={<SavedPosts />} />
                    <Route path="/explore" element={<Explore />} />
                    <Route path="/messages" element={<Messages />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}

export default App
