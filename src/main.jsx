import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { clearChunkReloadFlag } from './lib/lazyWithRetry.js'

clearChunkReloadFlag()

createRoot(document.getElementById('root')).render(
  <App />
)
