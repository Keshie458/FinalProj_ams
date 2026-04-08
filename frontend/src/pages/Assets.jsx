import React, { useState, useEffect, useCallback } from "react";
import api from "../api";
import Button from "../components/Button";
import Swal from "sweetalert2";
import {
  Plus, Search, Filter, FileDown, Pencil, Trash2, Archive, X,
  UserPlus, RotateCcw, FileText, Activity, Calendar, User, Globe, Info
} from "lucide-react";
import AssetDetailModal from "../components/AssetDetailModal";
import { OFFICE_LOCATIONS, ASSET_CATEGORIES } from "../constants";



export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [users, setUsers] = useState([]); // 🟢 NEW: Active Personnel
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showMyAssets, setShowMyAssets] = useState(false);

  // MODAL STATES
  const [showDisposalModal, setShowDisposalModal] = useState(false);
  const [disposalData, setDisposalData] = useState({ method: "Scrapped", value: "", notes: "" });
  const [assetToDispose, setAssetToDispose] = useState(null);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignData, setAssignData] = useState({ custodian_id: "", location: "", notes: "" });
  const [assetToAssign, setAssetToAssign] = useState(null);

  // FILTERS STATE
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const filterOptions = ["all", "Available", "Assigned", "Maintenance", "Retired"];

  // EDITING STATE
  const [isEditing, setIsEditing] = useState(false);
  const [currentAssetId, setCurrentAssetId] = useState(null);
  const [assetLogs, setAssetLogs] = useState([]);

  // FORM STATE
  const [newItem, setNewItem] = useState({
    name: "", brand: "", model: "", serial_number: "", projected_retirement_date: "",
    purchase_date: "", purchase_cost: "", location: "", custodian_id: "", status: "Available",
    category_id: 1
  });

  const userRole = localStorage.getItem("user_role");
  const isAdmin = userRole === "admin";

  // 🟢 2. CALCULATE FILTERS (Fixed Order)
  const filteredAssets = assets.filter(a => {
    const matchesSearch = (a.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.serial_number || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.asset_tag || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === "all" || a.status === filterStatus;
    const matchesCategory = filterCategory === "all" || a.category_id === parseInt(filterCategory);

    let matchesDate = true;
    if (startDate && a.purchase_date) matchesDate = matchesDate && (a.purchase_date >= startDate);
    if (endDate && a.purchase_date) matchesDate = matchesDate && (a.purchase_date <= endDate);

    return matchesSearch && matchesStatus && matchesCategory && matchesDate;
  });

  // 🟢 3. FETCH DATA
  const fetchAssets = useCallback(async () => {
    try {
      const token = localStorage.getItem("access_token");
      const [assetsRes, usersRes] = await Promise.all([
        api.get("/assets", {
          params: { my_assets: showMyAssets }
        }),
        api.get("/auth/users")
      ]);
      setAssets(assetsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error("Error loading data:", err);
    }
  }, [showMyAssets]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  // Fetch Logs when asset selected
  useEffect(() => {
    if (selectedAsset) {
      const fetchAssetLogs = async (id) => {
        try {
          const res = await api.get(`/assets/${id}/logs`);
          setAssetLogs(res.data);
        } catch (err) { console.error("Error fetching logs", err); }
      };
      fetchAssetLogs(selectedAsset.id);
    }
  }, [selectedAsset]);

  // 🟢 4. HANDLERS (Export, Return, Assign, Dispose, Edit, Delete, Save)
  const handleExport = async (type = 'csv') => {
    if (filteredAssets.length === 0) {
      Swal.fire({ icon: 'warning', title: 'Nothing to Export', text: 'Filters returned 0 assets.' });
      return;
    }
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filterStatus !== 'all') params.append('status', filterStatus);
      if (filterCategory !== 'all') params.append('category', filterCategory);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const endpoint = type === 'pdf'
        ? `/reports/export/pdf?${params.toString()}`
        : `/reports/export?${params.toString()}`;

      const response = await api.get(endpoint, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Asset_Report_${new Date().toISOString().split('T')[0]}.${type}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      Swal.fire({ icon: 'success', title: 'Report Generated', toast: true, position: 'top-end', showConfirmButton: false, timer: 3000 });
    } catch (err) {
      Swal.fire('Error', 'Export failed.', 'error');
    }
  };

  const handleReturn = async (asset, e) => {
    e.stopPropagation();
    const result = await Swal.fire({ title: 'Return Asset?', text: `Confirm return from ${asset.custodian}?`, icon: 'question', showCancelButton: true, confirmButtonText: 'Yes, Check-in' });
    if (result.isConfirmed) {
      try {
        await api.put(`/assets/${asset.id}/return`);
        Swal.fire('Returned!', 'Asset is now Available.', 'success');
        fetchAssets();
        setSelectedAsset(null);
      } catch (err) { Swal.fire('Error', 'Failed', 'error'); }
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("access_token");
      await api.put(`/assets/${assetToAssign.id}/assign`, {
        custodian_id: parseInt(assignData.custodian_id),
        location: assignData.location
      });
      Swal.fire('Assigned!', `Asset successfully handed over.`, 'success');
      fetchAssets();
      setShowAssignModal(false);
    } catch (err) { Swal.fire('Error', 'Failed', 'error'); }
  };

  const handleDisposeSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("access_token");
      await api.put(`/assets/${assetToDispose.id}/dispose`, {
        method: disposalData.method, value: parseFloat(disposalData.value || 0), notes: disposalData.notes
      });
      Swal.fire('Success', 'Asset Retired', 'success');
      fetchAssets();
      setShowDisposalModal(false);
    } catch (err) { Swal.fire('Error', 'Disposal failed', 'error'); }
  };

  const handleEdit = (asset, e) => {
    e.stopPropagation();
    setNewItem({
      name: asset.name || "", brand: asset.brand || "", model: asset.model || "", serial_number: asset.serial_number || "",
      category_id: asset.category_id || 1, purchase_date: asset.purchase_date || "", purchase_cost: asset.purchase_cost || 0,
      projected_retirement_date: asset.projected_retirement_date || "", location: asset.location || "", custodian_id: asset.custodian_id || "", status: asset.status || "Available"
    });
    setCurrentAssetId(asset.id);
    setIsEditing(true);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    const result = await Swal.fire({ title: 'Are you sure?', text: "Permanently delete?", icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'Yes' });
    if (result.isConfirmed) {
      try {
        await api.delete(`/assets/${id}`);
        setAssets(assets.filter(a => a.id !== id));
        Swal.fire('Deleted!', 'Asset removed.', 'success');
      } catch (err) { Swal.fire('Error!', 'Could not delete.', 'error'); }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("access_token");
      let calculatedStatus = newItem.status;
      if (newItem.custodian_id) calculatedStatus = "Assigned";
      else if (newItem.status === "Assigned") calculatedStatus = "Available";

      const payload = {
        ...newItem,
        category_id: parseInt(newItem.category_id || 1),
        custodian_id: newItem.custodian_id ? parseInt(newItem.custodian_id) : null,
        purchase_cost: parseFloat(newItem.purchase_cost || 0),
        status: calculatedStatus,
        purchase_date: newItem.purchase_date || null,
        projected_retirement_date: newItem.projected_retirement_date || null
      };
      if (isEditing) await api.put(`/assets/${currentAssetId}`, payload);
      else await api.post("/assets", payload);

      Swal.fire('Success', isEditing ? 'Asset updated' : 'Asset added', 'success');
      fetchAssets();
      setShowForm(false);
      setIsEditing(false);
      setNewItem({ name: "", brand: "", model: "", serial_number: "", category_id: 1, purchase_date: "", purchase_cost: "", location: "", custodian_id: "", status: "Available" });
    } catch (err) { Swal.fire('Error', 'Operation failed', 'error'); }
  };

  const cycleFilter = () => {
    const currentIndex = filterOptions.indexOf(filterStatus);
    setFilterStatus(filterOptions[(currentIndex + 1) % filterOptions.length]);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
  };

  // 🟢 5. RENDER
  return (
    <div className="animate-in fade-in duration-500">
      {/* HEADER & FILTERS */}
      <div className="mb-6 space-y-4 animate-in slide-in-from-top-4 fade-in duration-500">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">Asset Register</h1>
          <div className="flex gap-3">
            {isAdmin && (
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-1">Switch View</span>
                <button type="button" onClick={() => setShowMyAssets(!showMyAssets)} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all border ${showMyAssets ? "bg-[#58ba47] text-white border-[#58ba47]" : "bg-white text-gray-600 border-slate-500"}`}>
                  {showMyAssets ? <><User size={16} /> Viewing My Assets</> : <><Globe size={16} /> Viewing All Company Assets</>}
                </button>
              </div>
            )}
            {isAdmin && (
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-1">Register</span>
                <Button onClick={() => { setIsEditing(false); setShowForm(!showForm); }}><Plus size={18} /> {showForm ? "Close Form" : "New Asset"}</Button>
              </div>
            )}
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="text-[10px] font-bold text-gray-400 uppercase">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input type="text" placeholder="Tag, Name, Serial..." className="w-full pl-9 pr-4 py-2 rounded-lg text-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase">Category</label>
            <select className="w-full text-sm" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="all">All Categories</option>
              {ASSET_CATEGORIES.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase">From Date</label>
            <input type="date" className="w-full p-2 rounded-lg text-sm" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase">To Date</label>
            <input type="date" className="w-full p-2 rounded-lg text-sm" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div className="md:col-span-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Status</label>
            <Button className="w-full justify-center text-xs" variant={filterStatus === "all" ? "secondary" : "primary"} onClick={cycleFilter}>{filterStatus === "all" ? "All" : filterStatus}</Button>
          </div>
          <div className="md:col-span-2 flex gap-1 justify-end">
            <Button variant="secondary" onClick={() => handleExport('csv')} className="px-3"><FileDown size={18} /></Button>
            <Button variant="secondary" onClick={() => handleExport('pdf')} className="bg-red-50 text-red-600 hover:bg-red-100 border-red-200 px-3"><FileDown size={18} /></Button>
          </div>
        </div>
      </div>

      {/* FORM */}
      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-md mb-8 border-t-4 border-[#58ba47] animate-in slide-in-from-top-4 duration-300">
          <h3 className="text-lg font-bold mb-4">{isEditing ? "Edit Asset" : "Register New Asset"}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col col-span-2">
              <label className="text-xs font-bold text-gray-500 mb-1">Asset Category</label>
              <select className="mb-2" value={newItem.category_id} onChange={e => setNewItem({ ...newItem, category_id: e.target.value })}>
                {ASSET_CATEGORIES.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
              </select>
            </div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">Name</label><input required value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} /></div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">Serial</label><input required value={newItem.serial_number} onChange={e => setNewItem({ ...newItem, serial_number: e.target.value })} /></div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">Brand</label><input value={newItem.brand} onChange={e => setNewItem({ ...newItem, brand: e.target.value })} /></div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">Model</label><input value={newItem.model} onChange={e => setNewItem({ ...newItem, model: e.target.value })} /></div>

            <div className="flex flex-col">
              <label className="text-xs font-bold text-gray-500 mb-1">Office Location</label>
              <select className="mb-2" value={OFFICE_LOCATIONS.includes(newItem.location) ? newItem.location : "Other..."} onChange={(e) => {
                const val = e.target.value;
                setNewItem({ ...newItem, location: val === "Other..." ? "" : val });
              }}>
                <option value="" disabled>Select Location</option>
                {OFFICE_LOCATIONS.map(loc => (<option key={loc} value={loc}>{loc}</option>))}
                {!OFFICE_LOCATIONS.includes(newItem.location) && newItem.location !== "" && (<option value={newItem.location}>{newItem.location}</option>)}
              </select>
              {(!OFFICE_LOCATIONS.includes(newItem.location) || newItem.location === "") && (
                <input placeholder="Enter Location..." value={newItem.location} onChange={e => setNewItem({ ...newItem, location: e.target.value })} />
              )}
            </div>

            <div className="flex flex-col">
              <label className="text-xs font-bold text-gray-500 mb-1">Custodian</label>
              <select value={newItem.custodian_id} onChange={e => setNewItem({ ...newItem, custodian_id: e.target.value })}>
                <option value="">Unassigned</option>
                {users.map(u => (<option key={u.id} value={u.id}>{u.username}</option>))}
              </select>
            </div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">Purchase Date</label><input type="date" required value={newItem.purchase_date} onChange={e => setNewItem({ ...newItem, purchase_date: e.target.value })} /></div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">End of Life</label><input type="date" value={newItem.projected_retirement_date} onChange={e => setNewItem({ ...newItem, projected_retirement_date: e.target.value })} /></div>
            <div className="flex flex-col"><label className="text-xs font-bold text-gray-500 mb-1">Cost</label><input type="number" value={newItem.purchase_cost} onChange={e => setNewItem({ ...newItem, purchase_cost: e.target.value })} /></div>

            <div className="col-span-2 mt-4 flex gap-3">
              <Button type="submit">{isEditing ? "Update Asset" : "Save Asset"}</Button>
              <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </div>
      )}
      {/* 🟢 NEW: HELPER INSTRUCTION */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 flex items-center gap-3 text-blue-700 text-sm animate-in fade-in slide-in-from-top-2 shadow-sm">
        <div className="bg-blue-100 p-1.5 rounded-full">
          <Info size={16} className="text-blue-600" />
        </div>
        <span className="font-medium">
          <strong>Tip:</strong> Click on any row below to open the Asset Detail Card, view Risk Analytics, and see the full Audit Trail.
        </span>
      </div>

      {/* TABLE STARTS HERE (Your existing code) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200..."></div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in slide-in-from-bottom-8 fade-in duration-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="p-4">Tag ID</th><th className="p-4">Asset Name</th><th className="p-4">Serial</th><th className="p-4">Brand/Model</th><th className="p-4">Location</th><th className="p-4">Status</th>{isAdmin && <th className="p-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredAssets.length > 0 ? filteredAssets.map(asset => (
              <tr key={asset.id} onClick={() => setSelectedAsset(asset)} className="group transition-all duration-200 hover:bg-blue-50/60 cursor-pointer border-b border-gray-100 last:border-0 hover:shadow-sm hover:border-blue-200">
                <td className="p-4"><span className="font-mono text-xs font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-300">{asset.asset_tag}</span></td>
                <td className="p-4 font-bold text-gray-700">{asset.name}</td>
                <td className="p-4 font-mono text-gray-500">{asset.serial_number}</td>
                <td className="p-4 text-gray-600">{asset.brand} {asset.model}</td>
                <td className="p-4 text-gray-600">{asset.location}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${asset.status === 'Available' ? 'bg-green-100 text-green-700' :
                    asset.status === 'Retired' ? 'bg-gray-200 text-gray-600' :
                      asset.status === 'Maintenance' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-700'
                    }`}>{asset.status}</span>
                </td>
                {isAdmin && (
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {asset.status !== 'Retired' && asset.status !== 'Disposed' && (
                        <button onClick={(e) => { e.stopPropagation(); setAssetToDispose(asset); setDisposalData({ method: "Scrapped", value: "", notes: "" }); setShowDisposalModal(true); }} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"><Archive size={16} /></button>
                      )}
                      <button onClick={(e) => handleEdit(asset, e)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil size={16} /></button>
                      <button onClick={(e) => handleDelete(asset.id, e)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                    </div>
                  </td>
                )}
              </tr>
            )) : (
              <tr><td colSpan="7" className="p-8 text-center text-gray-400">No assets found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* DISPOSAL MODAL */}
      {showDisposalModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-md animate-in fade-in zoom-in duration-200">
            <h3 className="font-bold mb-4">Dispose Asset</h3>
            <form onSubmit={handleDisposeSubmit} className="space-y-4">
              <select className="w-full p-2 border rounded" value={disposalData.method} onChange={e => setDisposalData({ ...disposalData, method: e.target.value })}>
                <option value="Scrapped">Scrapped</option><option value="Sold">Sold</option><option value="Donated">Donated</option><option value="Lost/Stolen">Lost/Stolen</option>
              </select>
              <input type="number" placeholder="Value (KES)" className="w-full p-2 border rounded" value={disposalData.value} onChange={e => setDisposalData({ ...disposalData, value: e.target.value })} />
              <textarea placeholder="Reason" className="w-full p-2 border rounded" value={disposalData.notes} onChange={e => setDisposalData({ ...disposalData, notes: e.target.value })}></textarea>
              <div className="flex gap-2"><Button onClick={() => setShowDisposalModal(false)} variant="secondary" type="button">Cancel</Button><Button type="submit">Confirm</Button></div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-sm animate-in fade-in zoom-in duration-200">
            <h3 className="font-bold mb-4">Assign Asset</h3>
            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <input placeholder="Location" className="w-full p-2 border rounded" value={assignData.location} onChange={e => setAssignData({ ...assignData, location: e.target.value })} />
              <select className="w-full p-2 border rounded outline-none focus:ring-2 focus:ring-[#58ba47]" value={assignData.custodian_id} onChange={e => setAssignData({ ...assignData, custodian_id: e.target.value })}>
                <option value="" disabled>Select Personnel...</option>
                {users.map(u => (<option key={u.id} value={u.id}>{u.username}</option>))}
              </select>
              <div className="flex gap-2"><Button onClick={() => setShowAssignModal(false)} variant="secondary" type="button">Cancel</Button><Button type="submit">Assign</Button></div>
            </form>
          </div>
        </div>
      )}

      {/* 🟢 RESTORED: THE COOL DETAIL MODAL */}
      {/* 🟢 OPTIMIZED: Asset Detail Card (Now a separate component) */}
      <AssetDetailModal
        selectedAsset={selectedAsset}
        setSelectedAsset={setSelectedAsset}
        assetLogs={assetLogs}
        isAdmin={isAdmin}
        formatDate={formatDate}
        onAssign={(asset, e) => { openAssignModal(asset, e); setSelectedAsset(null); }}
        onReturn={(asset, e) => { handleReturn(asset, e); setSelectedAsset(null); }}
      />
    </div>
  );
}