import { useState, useEffect } from "react";
import api from "../api";
import { Archive, Search, FileDown, RefreshCw } from "lucide-react";
import Swal from "sweetalert2";
import Button from "../components/Button";

export default function Archives() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchRetiredAssets();
  }, []);

  const fetchRetiredAssets = async () => {
    try {
      const response = await api.get("/assets");

      // 🟢 FIX: Filter for BOTH 'Retired' AND 'Disposed'
      const retiredOnly = response.data.filter(a =>
        a.status === 'Retired' || a.status === 'Disposed'
      );

      setAssets(retiredOnly);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };
  const handleRestore = async (id) => {
    const result = await Swal.fire({
      title: 'Restore Asset?',
      text: "Move this asset back to the active inventory?",
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#58ba47',
      confirmButtonText: 'Yes, restore it!'
    });

    if (result.isConfirmed) {
      try {
        await api.put(`/assets/${id}/restore`);

        Swal.fire({
          title: 'Restored!',
          text: 'Asset is now back in the Register.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false
        });

        setAssets(prev => prev.filter(a => a.id !== id));
      } catch (err) {
        Swal.fire('Error', 'Unauthorized action.', 'error');
      }
    }
  };

  // --- FILTERING ---
  const filteredAssets = assets.filter(a => {
    return (a.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.asset_tag || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.serial_number || "").toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Archives...</div>;

  const totalRecovered = assets.reduce((sum, a) => sum + (parseFloat(a.purchase_cost) || 0), 0); // Note: We'll link this to disposal value soon
  const totalAssetsDisposed = assets.length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* 🟢 PROFESSIONAL HEADER WITH STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 animate-in slide-in-from-top-4 fade-in duration-500">
        <div className="bg-white p-4 rounded-xl border-l-4 border-[#58ba47] shadow-sm">
          <p className="text-gray-500 text-xs font-bold uppercase">Total Retired Assets</p>
          <p className="text-2xl font-bold text-gray-800">{totalAssetsDisposed}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border-l-4 border-green-500 shadow-sm">
          <p className="text-gray-500 text-xs font-bold uppercase">Total Capital Recovery</p>
          <p className="text-2xl font-bold text-green-600 underline decoration-green-200">
            KES {totalRecovered.toLocaleString()}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border-l-4 border-blue-500 shadow-sm text-center flex items-center justify-center">
          <p className="text-gray-400 text-sm italic italic">Audit-Ready Disposal Log</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-center gap-4 animate-in slide-in-from-bottom-4 fade-in duration-700">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Archive className="text-[#58ba47]" /> Disposal Archives
          </h1>
        </div>

        <div className="relative flex-1 md:w-64">
          <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search retired assets..."
            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in slide-in-from-bottom-8 fade-in duration-1000">
        <table className="w-full text-left text-sm">
          <thead className="bg-green-50 border-b border-green-100 text-[#58ba47] uppercase tracking-wider">
            <tr>
              <th className="p-4">Asset Tag</th>
              <th className="p-4">Asset Name</th>
              <th className="p-4">Serial Number</th>
              <th className="p-4">Category</th>
              <th className="p-4">Disposal Status</th>
              <th className="p-4 text-right" >Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredAssets.length > 0 ? (
              filteredAssets.map((asset) => (
                <tr key={asset.id} className="hover:bg-gray-50">
                  <td className="p-4">
                    <span className="font-mono text-xs font-bold bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      {asset.asset_tag}
                    </span>
                  </td>
                  <td className="p-4 font-bold text-gray-700">{asset.name}</td>
                  <td className="p-4 font-mono text-gray-500">{asset.serial_number}</td>
                  <td className="p-4 text-gray-600">{asset.brand} {asset.model}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                      Retired / Disposed
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => handleRestore(asset.id)}
                      className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-3 py-1 rounded border border-blue-200 transition-colors"
                    >
                      Restore to Active
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="p-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <Archive size={40} className="text-gray-200" />
                  <p>No retired assets found.</p>
                </td>
              </tr>

            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}