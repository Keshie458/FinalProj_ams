import React, { useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { User, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post("http://127.0.0.1:5000/auth/login", {
        email: email,
        password: password
      });

      if (response.status === 200) {
        // 1. Handle the data structure (works for both old and new backend)
        const access_token = response.data.access_token;

        // This logic handles your specific backend response structure
        const user = response.data.user || {
          role: response.data.role,
          name: response.data.username || "Admin",
          id: "1"
        };

        // 2. Save to LocalStorage
        localStorage.setItem("access_token", access_token);
        localStorage.setItem("user_role", user.role);
        localStorage.setItem("user_name", user.name);
        localStorage.setItem("user_id", user.id);

        // 3. Success Alert
        Swal.fire({
          icon: 'success',
          title: `Welcome, ${user.name}!`,
          text: 'Login successful',
          timer: 1500,
          showConfirmButton: false
        });

        // 4. FORCE REDIRECT (This ensures Sidebar updates!)
        setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 1500);
      }

    } catch (err) {
      console.error(err);
      setError("Invalid email or password.");
      Swal.fire({
        icon: 'error',
        title: 'Login Failed',
        text: 'Invalid email or password',
        confirmButtonColor: '#d33'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100 animate-in fade-in zoom-in duration-300">

        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 p-2 shadow-xl border border-gray-100 overflow-hidden">
            <img src="/logo.jpg" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div className="bg-[#8cc751] w-auto px-6 py-2 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg text-white font-bold text-2xl">
            ICT DEPARTMENT
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Welcome</h2>
          <p className="text-gray-500 text-sm">Sign in to manage ICT Assets</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm text-center border border-red-100 flex items-center justify-center gap-2">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Email Address</label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="email"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-lg"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type={showPassword ? "text" : "password"}
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-lg"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 bg-transparent hover:bg-transparent focus:outline-none"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#8cc751] hover:bg-green-600 text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg active:scale-95"
          >
            {loading ? "Signing in..." : <>Sign In <ArrowRight size={18} /></>}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-400">County Government of Nyeri • ICT Department</p>
        </div>
      </div>
    </div>
  );
}