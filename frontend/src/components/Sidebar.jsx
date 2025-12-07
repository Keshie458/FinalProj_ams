import { Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, Box, ShoppingCart, Settings, LogOut } from "lucide-react";

export default function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    // 1. Remove the "Badge" (Token)
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    
    // 2. Kick user back to Login
    navigate("/");
  };

  return (
    <aside className="flex h-screen w-64 flex-col bg-slate-900 text-white shadow-xl">
      {/* Logo Area */}
      <div className="flex h-16 items-center justify-center border-b border-slate-800">
        <h1 className="text-xl font-bold tracking-wider text-blue-400">CGN ASSETS</h1>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-2 p-4">
        <Link to="/dashboard" className="flex items-center gap-3 rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </Link>
        
        <Link to="/assets" className="flex items-center gap-3 rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
          <Box size={20} />
          <span>Asset Register</span>
        </Link>
        
        <Link to="/procurement" className="flex items-center gap-3 rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
          <ShoppingCart size={20} />
          <span>Procurement</span>
        </Link>
        
        <Link to="/settings" className="flex items-center gap-3 rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
          <Settings size={20} />
          <span>Settings</span>
        </Link>
      </nav>

      {/* Bottom Section */}
      <div className="border-t border-slate-800 p-4">
        <button 
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-red-400 hover:bg-slate-800 hover:text-red-300 transition-colors"
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}