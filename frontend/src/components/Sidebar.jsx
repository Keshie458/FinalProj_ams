import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Box,
  Wrench,
  ClipboardList,
  Archive,
  LogOut,
  Settings,
  UserPlus,
  Monitor,
  FileText
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../api";

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  const userRole = localStorage.getItem("user_role") || "staff";
  const userName = localStorage.getItem("user_name") || "User";

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await api.get("/api/maintenance/count-pending");
      setPendingCount(response.data.count);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  };

  const handleLogout = () => {
    Swal.fire({
      title: 'Sign out?',
      text: "You will be returned to the login screen.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, Log Out'
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.clear();
        navigate("/login");
      }
    });
  };

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    {
      name: "Team Management",
      path: "/users",
      icon: UserPlus,
      adminOnly: true
    },
    { name: "Asset Register", path: "/assets", icon: Box },
    {
      name: "Repair Log",
      path: "/maintenance",
      icon: Wrench,
      badge: pendingCount
    },
    {
      name: "Reports & Analytics",
      path: "/analytics",
      icon: FileText,
      adminOnly: true
    },
    {
      name: "Disposal Archives",
      path: "/archives",
      icon: Archive,
      adminOnly: true
    },
    { name: "Report Issue", path: "/report-issue", icon: ClipboardList },
  ];

  return (
    <div className="w-64 bg-slate-950 h-screen flex flex-col fixed left-0 top-0 z-50 shadow-2xl border-r border-white/5">

      {/* HEADER / LOGO */}
      <div className="p-6 pb-6 flex flex-col items-center gap-3">
        <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center p-2 border border-white/10 shadow-lg group transition-all hover:scale-105 overflow-hidden">
          <img src="/logo.jpg" alt="Logo" className="w-full h-full object-contain" />
        </div>
        <div className="text-center">
          <h2 className="font-black text-white text-base tracking-tighter uppercase italic leading-tight">
            <span className="text-[#58ba47]">ICT ASSET MANAGEMENT SYSTEM</span>
          </h2>
          <h2 className="font-bold text-white text-[12px] tracking-tighter uppercase italic leading-tight">
            <span className="text-gray-400">IT Department</span>
          </h2>
          <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mt-1">County Govt of Nyeri</p>
        </div>
      </div>

      {/* NAVIGATION SECTIONS */}
      <div className="flex-1 px-4 space-y-8 overflow-y-auto custom-scrollbar pb-10">

        {/* MAIN NAV */}
        <div>
          <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-4 ml-4">Main Menu</p>
          <div className="space-y-1">
            {navItems.map((item) => {
              if (item.adminOnly && userRole !== "admin") return null;

              const active = isActive(item.path);
              const Icon = item.icon;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold text-xs group relative ${active
                    ? "bg-[#58ba47] text-white shadow-lg shadow-green-900/40"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                    }`}
                >
                  <Icon size={18} className={`${active ? "opacity-100" : "opacity-50 group-hover:opacity-100 transition-opacity"}`} />
                  {item.name}

                  {item.badge > 0 && (
                    <span className="absolute right-3 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center shadow-lg border border-red-400">
                      {item.badge}
                    </span>
                  )}

                  {active && (
                    <div className="absolute left-[-16px] w-1.5 h-6 bg-white rounded-r-full shadow-[0_0_15px_rgba(255,255,255,0.5)]"></div>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* SYSTEM NAV */}
        <div>
          <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-4 ml-4">System</p>
          <div className="space-y-1">
            <Link to="/settings" className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold text-xs group ${isActive('/settings') ? "bg-[#58ba47] text-white shadow-lg" : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}>
              <Settings size={18} className="opacity-50 group-hover:opacity-100" /> Settings
            </Link>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-red-400 hover:bg-red-500/10 rounded-xl transition-all font-bold text-xs"
            >
              <LogOut size={18} className="opacity-70" /> Sign Out
            </button>
          </div>
        </div>

      </div>

      {/* USER PROFILE SNIPPET */}
      <div className="p-3 m-3 rounded-xl bg-white/5 border border-white/5 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#58ba47] to-[#10b981] flex items-center justify-center text-white font-black text-xs shadow-md shrink-0">
          {userName.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-white truncate uppercase tracking-tight">{userName}</p>
          <p className="text-[9px] text-gray-500 font-bold uppercase truncate leading-none mt-0.5">{userRole}</p>
        </div>
      </div>

    </div>
  );
}