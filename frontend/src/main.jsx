import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import App from './App'
import './styles.css'
import SnackbarProvider from './contexts/SnackbarContext'
import { AuthProvider } from './contexts/AuthContext'
import reloadOnStaleChunk from './utils/reloadOnStaleChunk'

reloadOnStaleChunk()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <SnackbarProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </SnackbarProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)
