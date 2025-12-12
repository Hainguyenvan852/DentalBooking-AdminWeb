import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import UserPage from './pages/UserPage';
import ProductPage from './pages/ProductPage';
import FacilityPage from './pages/FacilityPage';
import ReviewPage from './pages/ReviewPage';
import DashboardPage from './pages/DashboardPage'; // <--- Đảm bảo import dòng này

function App() {
  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 overflow-y-auto min-h-screen">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/users" element={<UserPage />} />
          <Route path="/products" element={<ProductPage />} />
          <Route path="/facilities" element={<FacilityPage />} />
          <Route path="/reviews" element={<ReviewPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;