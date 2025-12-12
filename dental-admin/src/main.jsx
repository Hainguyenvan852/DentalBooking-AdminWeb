import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' // <--- Dòng này quan trọng nhất
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter> {/* <--- Phải có cái này bao bọc App thì mới chạy được */}
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)