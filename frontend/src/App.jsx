import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

function DashboardPlaceholder() {
  return <h1 className="text-3xl text-center mt-10">🎉 Welcome to the Dashboard!</h1>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route goes to Login */}
        <Route path="/" element={<Login />} />
        
        {/* We will build the real Dashboard tomorrow */}
        <Route path="/dashboard" element={<Dashboard/>} />
      </Routes>
    </BrowserRouter>
  );
}