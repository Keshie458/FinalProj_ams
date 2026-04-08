import { useState, useEffect } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import Button from "../components/Button";
import { Plus, Upload, Download, ClipboardCheck, Search, Filter, FileDown } from "lucide-react";

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // NEW: Filter State ('all', 'Available', 'Assigned')
  const [filterStatus, setFilterStatus] = useState("all");

  const [newItem, setNewItem] = useState({
    name: "", brand: "", model: "", serial_number: "", category_id: 1,
    purchase_date: "", purchase_cost: "", location: "", custodian: ""
  });

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.get("http://127.0.0.1:5000/assets", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssets(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = () => {
    // Direct link to the backend CSV route
    window.open("http://127.0.0.1:5000/reports/export", "_blank");
  };

  const cycleFilter = () => {
    if (filterStatus === "all") setFilterStatus("Available");
    else if (filterStatus === "Available") setFilterStatus("Assigned");
    else setFilterStatus("all");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("access_token");
      const today = new Date().toISOString().split('T')[0];

      const payload = {
        ...newItem,
        category_id: parseInt(newItem.category_id) || 1,
        purchase_cost: parseFloat(newItem.purchase_cost) || 0,
        purchase_date: newItem.purchase_date ? newItem.purchase_date : today
      };

      await axios.post("http://127.0.0.1:5000/assets", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("Asset Added Successfully!");
      setShowForm(false);
      fetchAssets();
      setNewItem({
        name: "", brand: "", model: "", serial_number: "", category_id: 1,
        purchase_date: "", purchase_cost: "", location: "", custodian: ""
      });
    } catch (err) {
      alert(`Error: ${JSON.stringify(err.response?.data?.errors || "Failed to add asset")}`);
    }
  };

  // --- UPDATED SMART FILTER LOGIC ---
  const filteredAssets = assets.filter(a => {
    // 1. Check Search Term (Name or Serial)
    const matchesSearch = (a.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.serial_number || "").toLowerCase().includes(searchTerm.toLowerCase());

    // 2. Check Status Filter
    let matchesStatus = true; // Default to showing everything

    if (filterStatus === "Available") {
      // Show things explicitly marked available
      matchesStatus = (a.status === "Available");
    } else if (filterStatus === "Assigned") {
      // FIX: Show things marked 'Assigned' OR the old 'in_use' tag
      // This makes it compatible with your old AND new data!
      matchesStatus = (a.status === "Assigned" || a.status === "in_use");
    }

    return matchesSearch && matchesStatus;
  });
  const closeView = () => setSelectedAsset(null);

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Asset Register</h1>

        <div className="flex flex-wrap gap-3 bg-white p-4 rounded-xl shadow-sm border border-gray-200 items-center">
          <Button onClick={() => setShowForm(!showForm)}> <Plus size={18} /> New Asset </Button>

          {/* NEW: Export Button */}
          <Button variant="secondary" onClick={handleExport}> <FileDown size={18} /> Export CSV </Button>

          <div className="ml-auto flex gap-2 items-center">
            {/* Filter Status Badge */}
            {filterStatus !== "all" && (
              <span className="text-xs font-bold text-green-600 bg-green-100 px-2 py-1 rounded-md">
                Showing: {filterStatus}
              </span>
            )}

            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input type="text" placeholder="Search..." className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#58ba47] outline-none"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            {/* NEW: Working Filter Button */}
            <Button
              variant={filterStatus === "all" ? "secondary" : "primary"}
              onClick={cycleFilter}
            >
              <Filter size={18} /> Filter
            </Button>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-md mb-8 border-t-4 border-[#58ba47]">
          <h3 className="text-lg font-bold mb-4">Register Asset</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <input placeholder="Asset Name" className="p-2 border rounded" value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} />
            <input placeholder="Serial Number" className="p-2 border rounded" value={newItem.serial_number} onChange={e => setNewItem({ ...newItem, serial_number: e.target.value })} />
            <input placeholder="Brand (e.g. Dell)" className="p-2 border rounded" value={newItem.brand} onChange={e => setNewItem({ ...newItem, brand: e.target.value })} />
            <input placeholder="Model (e.g. Latitude)" className="p-2 border rounded" value={newItem.model} onChange={e => setNewItem({ ...newItem, model: e.target.value })} />
            <input placeholder="Office Location" className="p-2 border rounded" value={newItem.location} onChange={e => setNewItem({ ...newItem, location: e.target.value })} />
            <input placeholder="Custodian (Assigned To)" className="p-2 border rounded" value={newItem.custodian} onChange={e => setNewItem({ ...newItem, custodian: e.target.value })} />
            <div className="flex flex-col">
              <label className="text-xs font-bold text-gray-500 mb-1">Purchase Date *</label>
              <input type="date" required className="p-2 border rounded" value={newItem.purchase_date} onChange={e => setNewItem({ ...newItem, purchase_date: e.target.value })} />
            </div>
            <div className="flex flex-col">
              <label className="text-xs font-bold text-gray-500 mb-1">Cost (KSH) *</label>
              <input type="number" placeholder="0.00" className="p-2 border rounded" value={newItem.purchase_cost} onChange={e => setNewItem({ ...newItem, purchase_cost: e.target.value })} />
            </div>
            <div className="col-span-2 mt-4">
              <Button type="submit">Save Asset</Button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="p-4">Asset Name</th>
              <th className="p-4">Serial</th>
              <th className="p-4">Brand/Model</th>
              <th className="p-4">Office</th>
              <th className="p-4">Custodian</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredAssets.length > 0 ? (
              filteredAssets.map((asset) => (
                <tr key={asset.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedAsset(asset)}>
                  <td className="p-4 font-bold text-gray-700">{asset.name}</td>
                  <td className="p-4 font-mono text-gray-500">{asset.serial_number}</td>
                  <td className="p-4 text-gray-600">{asset.brand || "Generic"} / {asset.model || "Unknown"}</td>
                  <td className="p-4 text-gray-600">{asset.location}</td>
                  <td className="p-4 text-gray-500 italic">{asset.custodian || "Unassigned"}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${asset.status === 'Available' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {asset.status || "Active"}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="p-8 text-center text-gray-400">
                  {filterStatus !== "all" ? `No assets found with status: ${filterStatus}` : "No assets found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* VIEW DETAILS MODAL */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">

            {/* Header */}
            <div className="bg-[#58ba47] p-6 text-white flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">{selectedAsset.name}</h2>
                <p className="text-green-100 text-sm">{selectedAsset.serial_number}</p>
              </div>
              <button onClick={closeView} className="text-white hover:text-green-100 font-bold text-xl">×</button>
            </div>

            {/* Body */}
            <div className="p-6 grid grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Brand / Model</label>
                <p className="text-gray-800 font-medium">{selectedAsset.brand} {selectedAsset.model}</p>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Category</label>
                <p className="text-gray-800 font-medium">Hardware (ID: {selectedAsset.category_id})</p>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Location</label>
                <p className="text-gray-800 font-medium">{selectedAsset.location}</p>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Current Custodian</label>
                <p className="text-blue-600 font-medium">{selectedAsset.custodian || "None"}</p>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Purchase Cost</label>
                <p className="text-gray-800 font-medium">KSH {parseFloat(selectedAsset.purchase_cost).toLocaleString()}</p>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Purchase Date</label>
                <p className="text-gray-800 font-medium">{selectedAsset.purchase_date}</p>
              </div>
              {/* Add this block right after "Purchase Date" */}
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Est. End of Life (+5 Yrs)</label>
                <p className="text-red-500 font-medium">
                  {selectedAsset.purchase_date ?
                    (() => {
                      const date = new Date(selectedAsset.purchase_date);
                      date.setFullYear(date.getFullYear() + 5); // Adds 5 Years
                      return date.toISOString().split('T')[0];
                    })()
                    : "N/A"
                  }
                </p>
              </div>

              <div className="col-span-2 pt-4 border-t border-gray-100">
                <label className="text-xs font-bold text-gray-400 uppercase">System Status</label>
                <div className="mt-1">
                  <span className={`px-3 py-1 rounded-full text-sm font-bold ${selectedAsset.status === 'Available' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                    {selectedAsset.status}
                  </span>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 p-4 flex justify-end">
              <Button onClick={closeView} variant="secondary">Close</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}