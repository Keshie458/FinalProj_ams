import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-white">
      {/* 🚀 FIXED SIDEBAR COMPONENT */}
      <Sidebar />

      {/* 🍏 MAIN CONTENT AREA */}
      <main className="flex-1 ml-64 min-h-screen overflow-x-hidden">
        {/* TOP SPACING / DECORATION (Optional) */}
        <div className="h-4 bg-[#58ba47]/5 border-b border-[#58ba47]/10 w-full mb-4"></div>

        <div className="p-8 pt-4">
          <Outlet />
        </div>

        {/* FOOTER SPACING */}
        <div className="h-10"></div>
      </main>

      {/* 🟢 DECO BACKGROUND GRADIENT (Subtle) */}
      <div className="fixed top-0 right-0 w-[50vw] h-[50vh] bg-[#58ba47]/5 blur-[120px] -z-10 pointer-events-none rounded-full translate-x-1/2 -translate-y-1/2"></div>
      <div className="fixed bottom-0 left-64 w-[30vw] h-[30vh] bg-blue-500/5 blur-[100px] -z-10 pointer-events-none rounded-full -translate-x-1/3 translate-y-1/3"></div>
    </div>
  );
}