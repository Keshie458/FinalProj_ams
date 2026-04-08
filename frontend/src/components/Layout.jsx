import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { LayoutDashboard, Package, Settings, LogOut, Monitor, ShoppingCart } from "lucide-react";

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    navigate("/");
  };

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Asset Register", path: "/assets", icon: Package },
    { name: "Procurement", path: "/procurement", icon: ShoppingCart }, // <--- ADDED BACK
    { name: "Settings", path: "/settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-64 bg-gray-900 text-white flex flex-col shadow-xl">
        <div className="h-20 flex items-center justify-center border-b border-gray-800 gap-2">
          <Monitor className="text-[#58ba47] w-6 h-6" />
          <h1 className="text-xl font-bold tracking-wider">
            <span className="text-[#58ba47]">IT</span> DEPT
          </h1>
        </div>

        <nav className="flex-1 py-6 space-y-2 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-200 group ${
                  isActive(item.path)
                    ? "bg-[#58ba47] text-white shadow-lg shadow-green-900/20"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`}
              >
                <Icon className={`w-5 h-5 transition-opacity ${isActive(item.path) ? "opacity-100" : "opacity-70 group-hover:opacity-100"}`} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button onClick={handleLogout} className="flex items-center gap-3 text-gray-400 hover:text-red-400 transition-colors w-full px-4 py-3">
            <LogOut className="w-5 h-5" />
            <span className="font-bold text-sm">Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}