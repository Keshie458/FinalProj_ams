import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Server, ArrowRight, Lock } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex flex-col items-center justify-center text-white px-4 relative overflow-hidden">

      {/* Background Decor (Optional Subtle Glow) */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#8cc751] opacity-10 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600 opacity-10 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Hero Section */}
      <div className="text-center max-w-3xl z-10 animate-in fade-in slide-in-from-bottom-10 duration-700">

        {/* Logo / Icon */}
        <div className="flex justify-center mb-8">
          <div className="bg-[#8cc751]/20 p-6 rounded-3xl backdrop-blur-sm border border-[#8cc751]/30 shadow-[0_0_30px_rgba(140,199,81,0.2)]">
            <img src="/logo.jpg" alt="Logo" className="w-16 h-16 object-contain" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-5xl md:text-6xl font-bold mb-6 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
          CGN Asset Manager
        </h1>

        {/* Subtitle */}
        <p className="text-gray-400 text-lg md:text-xl mb-10 leading-relaxed max-w-2xl mx-auto">
          The official <span className="text-white font-semibold">County Government of Nyeri ICT Department</span> ICT Asset Lifecycle Management System.
          Secure tracking, automated audits, and predictive maintenance.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-5 justify-center items-center">
          <Link
            to="/login"
            className="group bg-[#8cc751] hover:bg-green-600 text-white px-8 py-4 rounded-xl font-bold transition-all flex items-center gap-3 shadow-lg shadow-green-900/50 hover:scale-105"
          >
            Access Secure Portal <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </Link>

          <div className="flex items-center gap-2 text-gray-500 text-sm font-mono border border-gray-700 px-4 py-3 rounded-xl bg-gray-900/50 backdrop-blur">
            <Lock size={14} /> Authorized Personnel Only
          </div>
        </div>

        {/* Features Grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-gray-400 text-sm border-t border-gray-800 pt-10">
          <div className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-800/50 transition-colors">
            <Server className="text-blue-400 mb-1" size={24} />
            <span className="font-semibold text-gray-300">Centralized Register</span>
            <span className="text-xs text-gray-500">Track all hardware assets</span>
          </div>
          <div className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-800/50 transition-colors">
            <ShieldCheck className="text-green-400 mb-1" size={24} />
            <span className="font-semibold text-gray-300">RBAC Security</span>
            <span className="text-xs text-gray-500">Admin & Staff Roles</span>
          </div>
          <div className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-800/50 transition-colors">
            <div className="font-mono text-xs border border-purple-500 text-purple-400 px-2 py-1 rounded bg-purple-500/10">v2.0</div>
            <span className="font-semibold text-gray-300">Audit Logs</span>
            <span className="text-xs text-gray-500">Full history tracking</span>
          </div>
        </div>
      </div>

      <footer className="absolute bottom-6 text-gray-600 text-xs font-mono">
        &copy; 2026 County Government of Nyeri • ICT Department
      </footer>
    </div>
  );
}