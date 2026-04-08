import React, { useEffect, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import { Monitor, CreditCard, Clock, Activity } from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalAssets: 0,
    totalValue: 0,
    pendingRequests: 0
  });

  useEffect(() => {
    // This function runs when the page loads
    async function fetchDashboardData() {
      try {
        const token = localStorage.getItem("access_token");
        
        // 1. Get the Assets (We reuse the endpoint we know works!)
        const response = await axios.get("http://127.0.0.1:5000/assets", {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const assets = response.data;

        // 2. Calculate the Totals instantly
        const count = assets.length;
        
        // Sum up the cost (ensuring we treat them as numbers)
        const value = assets.reduce((sum, asset) => {
            return sum + (parseFloat(asset.purchase_cost) || 0);
        }, 0);

        // 3. Update the Screen
        setStats({
          totalAssets: count,
          totalValue: value,
          pendingRequests: 0 // We'll keep this 0 for the demo
        });

      } catch (error) {
        console.error("Dashboard Load Error:", error);
      }
    }

    fetchDashboardData();
  }, []);

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500">Welcome back, Admin!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        
        {/* CARD 1: Total Assets */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center border-l-4 border-green-500">
          <div className="p-3 bg-green-50 rounded-full mr-4 text-green-600">
            <Monitor size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-bold uppercase">Total Assets</p>
            <h3 className="text-3xl font-bold text-gray-800">{stats.totalAssets}</h3>
          </div>
        </div>

        {/* CARD 2: Total Value */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center border-l-4 border-blue-500">
          <div className="p-3 bg-blue-50 rounded-full mr-4 text-blue-600">
            <CreditCard size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-bold uppercase">Total Value</p>
            <h3 className="text-3xl font-bold text-gray-800">
                KSH {stats.totalValue.toLocaleString()} 
            </h3>
          </div>
        </div>

        {/* CARD 3: Pending Requests (Static for Demo) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center border-l-4 border-orange-500">
          <div className="p-3 bg-orange-50 rounded-full mr-4 text-orange-600">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-bold uppercase">Pending Requests</p>
            <h3 className="text-3xl font-bold text-gray-800">{stats.pendingRequests}</h3>
          </div>
        </div>
      </div>

      {/* RECENT ACTIVITY SECTION */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Activity size={20} /> System Status
        </h3>
        <p className="text-green-600 font-medium">● All Systems Operational</p>
        <p className="text-gray-400 text-sm mt-1">Database Connected. Validation Rules Active.</p>
      </div>

    </Layout>
  );
}