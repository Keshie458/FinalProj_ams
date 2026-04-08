import React, { useEffect, useState } from "react";
import {
  CheckCircle, Clock, AlertCircle, Check, X,
  Banknote, Search, History, AlertTriangle
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../api";

export default function MaintenanceList() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 🔍 FILTERS & SEARCH STATE
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // REPAIR MODAL STATE (ADMIN ONLY)
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [repairData, setRepairData] = useState({ cost: "", notes: "" });

  // HISTORY MODAL STATE
  const [selectedHistoryAsset, setSelectedHistoryAsset] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const userRole = localStorage.getItem("user_role");

  // 🟢 FIX: Read the key that Login.jsx has been using all along ('user_name')
  const username = localStorage.getItem("user_name");

  const isAdmin = userRole === "admin";

  // 1. FETCH RECORDS
  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    try {
      const response = await api.get("/api/maintenance/");
      const data = response.data;
      const finalData = Array.isArray(data) ? data : (data.records || []);
      setRecords(finalData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 2. FETCH HISTORY
  const handleViewHistory = async (assetId) => {
    setHistoryLoading(true);
    try {
      const response = await api.get(`/api/maintenance/history/${assetId}`);
      setSelectedHistoryAsset(response.data);
    } catch (error) {
      Swal.fire("Error", "Could not load asset history", "error");
      setSelectedHistoryAsset(null);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenComplete = (record) => {
    setSelectedRecord(record);
    setRepairData({ cost: "", notes: "" });
    setShowCompleteModal(true);
  };

  const submitRepair = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;

    try {
      const response = await api.put(
        `/api/maintenance/${selectedRecord.id}/complete`,
        {
          cost: parseFloat(repairData.cost || 0),
          notes: repairData.notes
        }
      );

      const data = response.data;
      Swal.fire({
        icon: 'success',
        title: 'Maintenance Completed!',
        text: `Asset has been restored to "${data.asset_status}" status.`,
        confirmButtonColor: '#10b981',
      });

      const today = new Date().toISOString().split('T')[0];

      setRecords(records.map(rec =>
        rec.id === selectedRecord.id
          ? { ...rec, status: "Completed", cost: parseFloat(repairData.cost || 0), completion_date: today }
          : rec
      ));
      setShowCompleteModal(false);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: err.response?.data?.msg || err.message,
        confirmButtonColor: '#ef4444',
      });
    }
  };

  // --- 🔍 SMART FILTER LOGIC (SAFE VERSION) ---
  const filteredRecords = records.filter(rec => {

    // 🟢 1. Role Privacy Check
    if (!isAdmin && username) {
      const reporterName = (rec.reported_by || "").toLowerCase();
      const custodianName = (rec.custodian || "").toLowerCase();
      const currentName = (username || "").toLowerCase();

      // If backend data is missing, fail safe (show nothing or everything? Safest is show nothing specific)
      if (reporterName === "" && custodianName === "") {
        return false;
      }

      // Strict Check: You must be the reporter OR the custodian
      if (reporterName !== currentName && custodianName !== currentName) {
        return false;
      }
    }

    // 2. Status Filter
    let matchesStatus = true;
    if (statusFilter === "Pending") {
      matchesStatus = rec.status !== "Completed";
    } else if (statusFilter !== "all") {
      matchesStatus = rec.status === statusFilter;
    }

    // 3. Search Filter
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      (rec.asset_name || "").toLowerCase().includes(searchLower) ||
      (rec.asset_tag || "").toLowerCase().includes(searchLower) ||
      (rec.issue || "").toLowerCase().includes(searchLower);

    return matchesStatus && matchesSearch;
  });

  // --- 📊 CALCULATE STATS ---
  const totalCost = filteredRecords.reduce((sum, rec) => sum + (rec.cost || 0), 0);
  const pendingCount = filteredRecords.filter(rec => rec.status !== "Completed").length;
  const completedCount = filteredRecords.filter(rec => rec.status === "Completed").length;

  // --- 🧩 SORTED GROUPING LOGIC ---
  const getGroupedRecords = () => {
    const groups = {};

    filteredRecords.forEach(record => {
      const key = record.asset_id || 'unknown';

      if (!groups[key]) {
        groups[key] = {
          asset_id: record.asset_id,
          asset_name: record.asset_name || 'Unknown Asset',
          asset_tag: record.asset_tag || 'N/A',
          serial_number: record.serial_number || 'N/A',
          total_cost: 0,
          pending_count: 0,
          history: []
        };
      }

      groups[key].total_cost += (record.cost || 0);

      const isCompleted = record.status === 'Completed';
      const isDisposed = record.issue && record.issue.toLowerCase().includes("disposed");

      if (!isCompleted && !isDisposed) {
        groups[key].pending_count += 1;
      }

      groups[key].history.push(record);
    });

    const results = Object.values(groups);

    // 🟢 REPLACEMENT SORT LOGIC
    results.sort((a, b) => {
      // Helper: Find the most recent date (Reported OR Completed) in the group
      const getLatestActivity = (group) => {
        return group.history.reduce((max, item) => {
          let activityDate = item.report_date;

          // If the record is completed, the completion date might be newer than the report date
          if (item.completion_date && item.completion_date !== "Pending") {
            if (item.completion_date > activityDate) {
              activityDate = item.completion_date;
            }
          }

          return activityDate > max ? activityDate : max;
        }, '0000-00-00');
      };

      const dateA = getLatestActivity(a);
      const dateB = getLatestActivity(b);

      // Sort Descending (Newest dates first)
      if (dateA < dateB) return 1;
      if (dateA > dateB) return -1;
      return 0;
    });

    return results;
  };

  const groupedAssets = getGroupedRecords();

  if (loading) return <div className="p-8 text-center text-gray-500">Loading logs...</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-top-4 fade-in duration-500">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-red-100 rounded-full text-red-600">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-bold uppercase">Pending Repairs</p>
            <h3 className="text-2xl font-bold text-gray-800">{pendingCount}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-green-100 rounded-full text-green-600">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-bold uppercase">Completed</p>
            <h3 className="text-2xl font-bold text-gray-800">{completedCount}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-blue-100 rounded-full text-blue-600">
            <Banknote size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-bold uppercase">Total Cost</p>
            <h3 className="text-2xl font-bold text-gray-800">KES {totalCost.toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden animate-in slide-in-from-bottom-8 fade-in duration-700">

        <div className="p-6 border-b bg-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
            <Clock className="text-blue-600" /> Maintenance Log
          </h2>

          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search Tag, Serial, Issue..."
                className="w-full pl-9 pr-4 py-2 rounded-lg text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="text-sm cursor-pointer"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="Pending">Active (Pending)</option>
              <option value="Completed">Completed Only</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-100 text-xs uppercase text-gray-500">
                <th className="p-4">Asset Details</th>
                <th className="p-4">Status Summary</th>
                <th className="p-4">Total Cost</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {groupedAssets.map((assetGroup, idx) => (
                <tr key={assetGroup.asset_id || idx} className="hover:bg-blue-50/30 text-gray-700 transition-colors">

                  <td className="p-4">
                    <div className="font-bold text-gray-900">{assetGroup.asset_name}</div>
                    <div className="text-xs text-gray-500 font-mono mt-0.5 flex gap-2">
                      <span>{assetGroup.asset_tag}</span>
                      <span className="text-gray-300">|</span>
                      <span>{assetGroup.serial_number}</span>
                    </div>
                  </td>

                  <td className="p-4">
                    {assetGroup.pending_count > 0 ? (
                      <span className="bg-red-100 text-red-600 text-xs font-bold px-3 py-1 rounded-full flex w-fit items-center gap-1">
                        <AlertTriangle size={12} /> {assetGroup.pending_count} Active Issue{assetGroup.pending_count > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="bg-green-100 text-green-600 text-xs font-bold px-3 py-1 rounded-full flex w-fit items-center gap-1">
                        <CheckCircle size={12} /> All Good
                      </span>
                    )}
                  </td>

                  <td className="p-4 text-sm font-mono text-gray-600">
                    KES {assetGroup.total_cost.toLocaleString()}
                  </td>

                  <td className="p-4 text-right">
                    <button
                      onClick={() => handleViewHistory(assetGroup.asset_id)}
                      className="flex items-center gap-2 ml-auto text-blue-600 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors font-medium text-sm"
                    >
                      <History size={16} /> View History ({assetGroup.history.length})
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {groupedAssets.length === 0 && (
            <div className="p-12 text-center text-gray-400">
              {username ? "No records found matching your filters." : "Warning: No username found. Please log in again."}
            </div>
          )}
        </div>
      </div>

      {/* COMPLETION MODAL */}
      {isAdmin && showCompleteModal && selectedRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">

            <div className="bg-green-600 p-4 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg">Finalize Repair</h3>
                <p className="text-green-100 text-xs">{selectedRecord.asset_name} ({selectedRecord.asset_tag})</p>
              </div>
              <button onClick={() => setShowCompleteModal(false)} className="hover:rotate-90 transition-transform">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={submitRepair} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Actual Repair Cost (KES)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-gray-400 text-sm font-bold">KES</span>
                  <input
                    type="number"
                    required
                    className="w-full pl-12"
                    placeholder="0.00"
                    value={repairData.cost}
                    onChange={e => setRepairData({ ...repairData, cost: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Technician Notes</label>
                <textarea
                  required
                  className="w-full text-sm"
                  rows="3"
                  placeholder="Describe what was fixed..."
                  value={repairData.notes}
                  onChange={e => setRepairData({ ...repairData, notes: e.target.value })}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 transition-all shadow-md active:scale-95"
              >
                Confirm & Restore Asset to Service
              </button>
            </form>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {selectedHistoryAsset && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 relative animate-in fade-in zoom-in duration-200">

            <div className="flex justify-between items-start mb-6 border-b pb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Asset History</h2>
                <p className="text-gray-500 text-sm">Timeline for <span className="text-[#8cc751] font-bold">{selectedHistoryAsset.name}</span> ({selectedHistoryAsset.asset_tag})</p>
              </div>
              <button onClick={() => setSelectedHistoryAsset(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={24} className="text-gray-500" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto pr-2">
              {selectedHistoryAsset.history && selectedHistoryAsset.history.length > 0 ? (
                <div className="space-y-4">
                  {selectedHistoryAsset.history.map((record, index) => (
                    <div key={index} className="flex gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-blue-200 transition-colors group">
                      <div className="mt-1">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${record.status === 'Completed' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                          }`}>
                          {record.status === 'Completed' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                        </div>
                      </div>

                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-gray-800">{record.issue}</h4>
                          <span className="text-xs font-mono text-gray-400">{record.date}</span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">Technician Note: <span className="italic">{record.notes || "N/A"}</span></p>
                        <div className="mt-2 text-xs font-bold text-gray-500 uppercase">
                          Cost: KES {record.cost ? record.cost.toLocaleString() : '0'}
                        </div>
                      </div>

                      {isAdmin && record.status !== 'Completed' && (
                        <button
                          onClick={() => {
                            setSelectedHistoryAsset(null);
                            handleOpenComplete(record);
                          }}
                          className="self-center p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-600 hover:text-white transition-all shadow-sm opacity-100 md:opacity-0 group-hover:opacity-100"
                          title="Mark Issue as Fixed"
                        >
                          <Check size={18} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-gray-400">No history found.</div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button onClick={() => setSelectedHistoryAsset(null)} className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg">
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}