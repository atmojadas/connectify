
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'

import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'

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
                </Routes>

            </BrowserRouter>
        </AuthProvider>
    )
}

export default App
