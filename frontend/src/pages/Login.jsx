import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
// Keep your existing icon imports
import eyeOpen from "../assets/icons/eye-open.png";
import eyeClosed from "../assets/icons/eye-closed.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors

    try {
      const response = await fetch("http://127.0.0.1:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Save token and role
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("role", data.role);
        // Redirect to dashboard
        navigate("/dashboard");
      } else {
        setError(data.message || "Invalid credentials");
      }
    } catch (err) {
      setError("Failed to connect to server");
    }
  };

  return (
    // 1. OUTER CONTAINER: Light gray background for contrast
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">

      {/* 2. CARD: White box with Green Top Border */}
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 border-t-4 border-[#58ba47]">

        {/* Brand Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-800">IT Department</h1>
          <p className="text-[#58ba47] font-semibold tracking-wide uppercase text-xs mt-1">
            Asset Management Portal
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          
          {/* Email Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="admin@cgn.com"
              // Updated focus colors to Green [#58ba47]
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#58ba47] focus:border-[#58ba47] outline-none transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Password Input with Eye Icon */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                // Updated focus colors to Green [#58ba47]
                className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#58ba47] focus:border-[#58ba47] outline-none transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              {/* Eye Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-3 flex items-center"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <img
                  src={showPassword ? eyeClosed : eyeOpen}
                  alt=""
                  className="w-5 h-5 opacity-70 hover:opacity-100 transition"
                />
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              // Updated background to Green [#58ba47] and darker green on hover
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-[#58ba47] hover:bg-[#469539] transition-colors"
            >
              Sign In
            </button>
          </div>
        </form>

        {/* Forgot Password Link */}
        <div className="mt-6 text-center">
          <button 
            type="button"
            className="text-sm text-gray-500 hover:text-[#58ba47] transition-colors underline decoration-dotted"
            onClick={() => alert("This feature will be implemented in the next module.")}
          >
            Forgot your password?
          </button>
        </div>
      </div>
    </div>
  );
}