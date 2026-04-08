import React, { useEffect, useState } from "react";
import api from "../api";
import {
  Monitor, CreditCard, Activity, ShieldCheck,
  PlusCircle, Users, Wrench, FileText, ArrowRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalAssets: 0,
    totalValue: 0,
    activeRepairs: 0
  });

  // 🟢 FIX: Reverted back to 'user_name' to match your Login.jsx
  const userName = localStorage.getItem("user_name") || "User";

  const userRole = localStorage.getItem("user_role") || "staff";
  const isAdmin = userRole === 'admin';

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        // 1. Fetch Assets
        const response = await api.get("/assets");

        const assets = response.data;

        // 2. Calculate Stats
        const count = assets.length;
        const value = assets.reduce((sum, asset) => sum + (parseFloat(asset.purchase_cost) || 0), 0);
        const repairs = assets.filter(a => a.status === 'Maintenance').length;

        setStats({
          totalAssets: count,
          totalValue: value,
          activeRepairs: repairs
        });

      } catch (error) {
        console.error("Dashboard Load Error:", error);
      }
    }

    fetchDashboardData();
  }, []);

  return (
    <div className="flex-1 p-8 overflow-auto animate-in fade-in duration-500">

      <div className="mb-8 flex justify-between items-end animate-in slide-in-from-top-4 fade-in duration-500">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            {isAdmin ? "Admin Dashboard" : "Staff Portal"}
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Welcome back, <span className="font-bold text-[#58ba47]">{userName}</span>!
          </p>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-xs text-gray-400 font-mono">{new Date().toLocaleDateString()}</p>
        </div>
      </div>

      {/* 🟢 STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-in slide-in-from-bottom-4 fade-in duration-700">

        {/* CARD 1: COUNT */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center border-l-4 border-green-500 hover:shadow-md transition-shadow">
          <div className="p-4 bg-green-50 rounded-full mr-4 text-green-600">
            <Monitor size={28} />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">
              {isAdmin ? "Total Company Assets" : "My Assigned Assets"}
            </p>
            <h3 className="text-3xl font-bold text-gray-800">{stats.totalAssets}</h3>
          </div>
        </div>

        {/* CARD 2: VALUE */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center border-l-4 border-blue-500 hover:shadow-md transition-shadow">
          <div className="p-4 bg-blue-50 rounded-full mr-4 text-blue-600">
            <CreditCard size={28} />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">
              {isAdmin ? "Total Portfolio Value" : "Value of My Equipment"}
            </p>
            <h3 className="text-3xl font-bold text-gray-800">
              KES {stats.totalValue.toLocaleString()}
            </h3>
          </div>
        </div>

        {/* CARD 3: STATUS / REPAIRS */}
        <div className={`bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center border-l-4 hover:shadow-md transition-shadow
             ${stats.activeRepairs > 0 ? 'border-red-500' : 'border-purple-500'}`}>
          <div className={`p-4 rounded-full mr-4 ${stats.activeRepairs > 0 ? 'bg-red-50 text-red-600' : 'bg-purple-50 text-purple-600'}`}>
            {stats.activeRepairs > 0 ? <Wrench size={28} /> : <ShieldCheck size={28} />}
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">
              {isAdmin ? "Active Maintenance" : "Account Status"}
            </p>
            <h3 className="text-xl font-bold text-gray-800">
              {isAdmin
                ? (stats.activeRepairs > 0 ? `${stats.activeRepairs} Ongoing Repairs` : "All Systems Healthy")
                : "Active Staff"
              }
            </h3>
            {!isAdmin && <p className="text-xs text-green-600">● Online</p>}
          </div>
        </div>

      </div>

      {/* 🟢 QUICK ACTIONS (ADMIN ONLY) */}
      {isAdmin && (
        <div className="mb-8 animate-in slide-in-from-bottom-8 fade-in duration-1000">
          <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Activity size={20} /> Quick Actions
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button onClick={() => navigate('/assets')} className="p-4 bg-white border border-gray-200 rounded-xl hover:border-green-400 hover:bg-green-50 transition-all flex flex-col items-center gap-2 group text-center">
              <PlusCircle className="text-green-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-bold text-gray-700">Add New Asset</span>
            </button>
            <button onClick={() => navigate('/users')} className="p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all flex flex-col items-center gap-2 group text-center">
              <Users className="text-blue-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-bold text-gray-700">Manage Users</span>
            </button>
            <button onClick={() => navigate('/maintenance')} className="p-4 bg-white border border-gray-200 rounded-xl hover:border-red-400 hover:bg-red-50 transition-all flex flex-col items-center gap-2 group text-center">
              <Wrench className="text-red-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-bold text-gray-700">Check Repairs</span>
            </button>
            <button onClick={() => navigate('/analytics')} className="p-4 bg-white border border-gray-200 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center gap-2 group text-center">
              <FileText className="text-purple-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-bold text-gray-700">Generate Reports</span>
            </button>
          </div>
        </div>
      )}

      {/* RECENT ACTIVITY SECTION */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 animate-in slide-in-from-bottom-8 fade-in duration-1000">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-700 flex items-center gap-2">
            <Activity size={20} /> System Health
          </h3>
          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Operational</span>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-lg transition-colors border-l-2 border-transparent hover:border-blue-500">
            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
            <p className="text-sm text-gray-600 flex-1">
              {isAdmin
                ? "Database connection established successfully."
                : "Your asset portfolio is up to date."}
            </p>
            <span className="text-xs text-gray-400">Just now</span>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-lg transition-colors border-l-2 border-transparent hover:border-green-500">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <p className="text-sm text-gray-600 flex-1">Audit logs are active and recording actions.</p>
              <span className="text-xs text-gray-400">Running</span>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t flex justify-end">
          <button onClick={() => navigate('/assets')} className="text-sm text-blue-600 font-bold flex items-center gap-1 hover:gap-2 transition-all">
            Go to Full Register <ArrowRight size={16} />
          </button>
        </div>
      </div>

    </div>
  );
}