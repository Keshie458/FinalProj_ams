import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

// Import Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Assets from "./pages/Assets";
import ReportIssueForm from "./components/ReportIssueForm";
import MaintenanceList from "./pages/MaintenanceList";
import Layout from "./components/Layout"; // This handles the Sidebar
import Archives from "./pages/Archives";
import Users from "./pages/Users";
import Analytics from "./pages/Analytics"; // 🟢 Your new page
import Settings from "./pages/Settings"; // 🟢 Added Settings page

// 🔒 This component handles the Security Logic
function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 1. AXIOS INTERCEPTOR: Watch for 401 (Unauthorized) errors
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          localStorage.clear();
          navigate("/login", { replace: true });
        }
        return Promise.reject(error);
      }
    );

    // 2. TOKEN CHECK
    const publicPaths = ["/", "/login"];
    const token = localStorage.getItem("access_token");

    if (!token && !publicPaths.includes(location.pathname)) {
      navigate("/login", { replace: true });
    }

    return () => axios.interceptors.response.eject(interceptor);
  }, [navigate, location]);

  return (
    <Routes>
      {/* 🌍 PUBLIC ROUTES */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />

      {/* 🔐 PROTECTED ROUTES (Sidebar + Navbar are applied here) */}
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/maintenance" element={<MaintenanceList />} />
        <Route path="/report-issue" element={<ReportIssueForm />} />
        <Route path="/archives" element={<Archives />} />
        <Route path="/users" element={<Users />} />

        {/* 🟢 FIXED: No extra Layout wrapper needed here */}
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/settings" element={<Settings />} />
        {/* 🟢 ALSO FIXED: If you stuck with Reports, uncomment below */}
        {/* <Route path="/reports" element={<Reports />} /> */}
      </Route>
    </Routes>
  );
}

// 🚀 Main Entry Point
export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}