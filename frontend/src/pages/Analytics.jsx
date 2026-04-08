import React, { useEffect, useState } from "react";
import api from "../api";
import {
   TrendingDown, AlertTriangle, Download,
   RefreshCw, DollarSign, Activity, Calendar,
   Archive, CheckCircle
} from "lucide-react";
import Swal from "sweetalert2";

export default function Analytics() {
   const [assets, setAssets] = useState([]);
   const [loading, setLoading] = useState(true);

   // Stats State
   const [metrics, setMetrics] = useState({
      totalCost: 0,
      currentValue: 0,
      depreciationLoss: 0,
      assetsAtRisk: 0,
      replacementBudget: 0
   });

   useEffect(() => {
      fetchData();
   }, []);

   const fetchData = async () => {
      try {
         const response = await api.get("/assets");
         const data = response.data;

         calculateMetrics(data);
         setAssets(data);
      } catch (error) {
         console.error("Analytics Load Error", error);
      } finally {
         setLoading(false);
      }
   };

   // 🧠 THE BRAIN: Calculate Financial & Risk Metrics
   const calculateMetrics = (data) => {
      let cost = 0;
      let value = 0;
      let riskCount = 0;
      let budgetNeeded = 0;

      data.forEach(asset => {
         const pCost = parseFloat(asset.purchase_cost) || 0;
         const cValue = parseFloat(asset.current_value) || 0;

         // Only count ACTIVE assets for value
         if (asset.status !== 'Retired' && asset.status !== 'Disposed') {
            cost += pCost;
            value += cValue;

            // 🔍 AI Logic: If Risk Score > 70 OR Value is < 20% of Cost
            const isHighRisk = (asset.predictive_risk_score > 70) || (cValue < (pCost * 0.2));

            if (isHighRisk) {
               riskCount++;
               budgetNeeded += pCost;
            }
         }
      });

      setMetrics({
         totalCost: cost,
         currentValue: value,
         depreciationLoss: cost - value,
         assetsAtRisk: riskCount,
         replacementBudget: budgetNeeded
      });
   };

   // 📄 Keep Reports alive as a utility function
   const downloadReport = async () => {
      try {
         const response = await api.get("/reports/analytics/pdf", {
            responseType: 'blob'
         });
         const url = window.URL.createObjectURL(new Blob([response.data]));
         const link = document.createElement('a');
         link.href = url;
         link.setAttribute('download', `Analytics_Report_${new Date().toISOString().split('T')[0]}.pdf`);
         document.body.appendChild(link);
         link.click();
         link.parentNode.removeChild(link);
         Swal.fire({ icon: "success", title: "Report generated successfully!", text: "Financial summary downloaded successfully." });
      } catch (err) {
         Swal.fire({ icon: "error", title: "Export failed", text: "Failed to generate report." });
      }
   };

   if (loading) return <div className="p-8 text-center text-gray-500">Running Financial Algorithms...</div>;

   return (
      <div className="flex-1 p-8 overflow-auto animate-in fade-in duration-500">

         {/* HEADER */}
         <div className="flex justify-between items-end mb-8 animate-in slide-in-from-top-4 fade-in duration-500">
            <div>
               <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                  <Activity className="text-purple-600" size={32} /> Lifecycle Analytics
               </h1>
               <p className="text-gray-500 text-sm mt-1">
                  Real-time financial depreciation and risk modeling.
               </p>
            </div>
            <button
               onClick={downloadReport}
               className="bg-gray-900 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-800 transition-all text-sm font-bold shadow-lg"
            >
               <Download size={16} /> Export PDF Report
            </button>
         </div>

         {/* 🟢 TOP ROW: FINANCIAL HEALTH */}
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-in slide-in-from-bottom-4 fade-in duration-700">

            {/* 1. DEPRECIATION LOSS CARD */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group">
               <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <TrendingDown size={100} className="text-red-600" />
               </div>
               <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Value Lost</p>
               <h3 className="text-3xl font-bold text-red-600 mt-1">
                  - KES {metrics.depreciationLoss.toLocaleString()}
               </h3>
               <p className="text-xs text-gray-400 mt-2">
                  Calculated via Double Declining Balance
               </p>
            </div>

            {/* 2. CURRENT ASSET VALUE CARD */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group">
               <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <DollarSign size={100} className="text-green-600" />
               </div>
               <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Active Book Value</p>
               <h3 className="text-3xl font-bold text-green-600 mt-1">
                  KES {metrics.currentValue.toLocaleString()}
               </h3>
               <div className="w-full bg-gray-100 h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                     className="bg-green-500 h-full rounded-full"
                     style={{ width: `${(metrics.currentValue / metrics.totalCost) * 100}%` }}
                  ></div>
               </div>
            </div>

            {/* 3. REPLACEMENT FORECAST CARD */}
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
               <div className="absolute right-0 top-0 p-4 opacity-10">
                  <RefreshCw size={100} className="text-white" />
               </div>
               <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Forecasted Budget</p>
               <h3 className="text-3xl font-bold text-white mt-1">
                  KES {metrics.replacementBudget.toLocaleString()}
               </h3>
               <div className="flex items-center gap-2 mt-2 text-orange-300 text-xs font-bold">
                  <AlertTriangle size={14} />
                  <span>{metrics.assetsAtRisk} Active Assets Critical</span>
               </div>
            </div>
         </div>

         {/* 🟢 BOTTOM ROW: ASSET HEALTH MATRIX */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in slide-in-from-bottom-8 fade-in duration-1000">

            {/* LEFT COLUMN: LISTS */}
            <div className="lg:col-span-2 space-y-6">

               {/* 1. ACTIVE RISKS LIST */}
               <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                     <AlertTriangle size={18} className="text-orange-500" /> Critical Replacement Forecast
                  </h3>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left">
                        <thead>
                           <tr className="text-xs text-gray-400 uppercase border-b">
                              <th className="pb-3 pl-2">Asset</th>
                              <th className="pb-3">Health Score</th>
                              <th className="pb-3 text-right">Current Value</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                           {assets
                              .filter(a =>
                                 (a.status !== 'Retired' && a.status !== 'Disposed') &&
                                 (a.predictive_risk_score > 60 || (a.current_value < a.purchase_cost * 0.2))
                              )
                              .sort((a, b) => b.predictive_risk_score - a.predictive_risk_score)
                              .slice(0, 5)
                              .map(asset => (
                                 <tr key={asset.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="py-3 pl-2">
                                       <p className="text-sm font-bold text-gray-800">{asset.name}</p>
                                       <p className="text-xs text-gray-400 font-mono">{asset.asset_tag}</p>
                                    </td>
                                    <td className="py-3">
                                       <div className="flex items-center gap-2">
                                          <div className="w-16 bg-gray-200 h-1.5 rounded-full overflow-hidden">
                                             <div
                                                className={`h-full ${asset.predictive_risk_score > 80 ? 'bg-red-500' : 'bg-orange-400'}`}
                                                style={{ width: `${asset.predictive_risk_score}%` }}
                                             ></div>
                                          </div>
                                          <span className="text-xs font-bold text-gray-600">{asset.predictive_risk_score}% Risk</span>
                                       </div>
                                    </td>
                                    <td className="py-3 text-right text-sm font-mono text-gray-600">
                                       KES {asset.current_value.toLocaleString()}
                                    </td>
                                 </tr>
                              ))}
                           {metrics.assetsAtRisk === 0 && (
                              <tr><td colSpan="3" className="text-center py-6 text-gray-400 text-sm">System Healthy. No active risks.</td></tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>

               {/* 2. 🟢 NEW: RETIRED / DISPOSED HISTORY */}
               <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6 opacity-90">
                  <h3 className="font-bold text-gray-600 mb-4 flex items-center gap-2">
                     <Archive size={18} className="text-gray-500" /> Recent Disposals / History
                  </h3>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left">
                        <tbody className="divide-y divide-gray-200">
                           {assets
                              .filter(a => a.status === 'Retired' || a.status === 'Disposed')
                              .slice(0, 3) // Show last 3 disposed items
                              .map(asset => (
                                 <tr key={asset.id} className="hover:bg-gray-100 transition-colors">
                                    <td className="py-3 pl-2">
                                       <p className="text-sm font-bold text-gray-500 line-through decoration-gray-400">{asset.name}</p>
                                       <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full font-bold uppercase">
                                          {asset.status}
                                       </span>
                                    </td>
                                    <td className="py-3 text-right">
                                       <p className="text-xs text-gray-400 italic">
                                          Removed from Register
                                       </p>
                                    </td>
                                 </tr>
                              ))}
                           {assets.filter(a => a.status === 'Retired' || a.status === 'Disposed').length === 0 && (
                              <tr><td colSpan="2" className="text-center py-4 text-gray-400 text-xs">No disposal history found.</td></tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>

            </div>

            {/* RIGHT COLUMN: EXPLAINER */}
            <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100 flex flex-col justify-center h-fit">
               <div className="mb-4 bg-white w-12 h-12 rounded-xl flex items-center justify-center shadow-sm text-blue-600">
                  <Calendar size={24} />
               </div>
               <h3 className="font-bold text-blue-900 text-lg">Fiscal Year End</h3>
               <p className="text-sm text-blue-700 mt-2 leading-relaxed">
                  Based on current depreciation curves, your active asset portfolio will lose an additional
                  <span className="font-bold"> KES {(metrics.currentValue * 0.2).toLocaleString()} </span>
                  in value by the end of this fiscal year.
               </p>
               <div className="mt-6 pt-6 border-t border-blue-200">
                  <p className="text-xs font-bold text-blue-400 uppercase mb-2">System Note</p>
                  <div className="flex gap-2 items-start">
                     <CheckCircle size={14} className="text-blue-500 mt-0.5" />
                     <p className="text-xs text-blue-600">
                        Disposed assets are automatically archived and removed from financial forecasts to ensure budget accuracy.
                     </p>
                  </div>
               </div>
            </div>

         </div>
      </div>
   );
}