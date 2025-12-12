import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Users, 
  Package, 
  Star, 
  LayoutDashboard, 
  Building 
} from 'lucide-react';

const Sidebar = () => {
  // Danh sách menu
  const menuItems = [
    { icon: LayoutDashboard, label: 'Tổng quan', to: '/' },
    { icon: Users, label: 'Quản lý nhân sự', to: '/users' },
    { icon: Building, label: 'Quản lý cơ sở', to: '/facilities' },
    { icon: Package, label: 'Quản lý sản phẩm & Kho', to: '/products' },
    { icon: Star, label: 'Quản lý đánh giá', to: '/reviews' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen fixed left-0 top-0 z-50 shadow-sm">
      {/* Logo Area */}
      <div className="h-20 flex items-center px-8 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-blue-200 shadow-lg">D</div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 leading-tight">Dental<span className="text-blue-600">Admin</span></h1>
            <p className="text-xs text-slate-400">Manage System</p>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item, index) => (
          <NavLink
            key={index}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium
              ${isActive 
                ? 'bg-blue-600 text-white shadow-md shadow-blue-200' 
                : 'text-slate-500 hover:bg-blue-50 hover:text-blue-600'
              }`
            }
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

     
      
    </aside>
  );
};

export default Sidebar;