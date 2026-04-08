import React, { useState, useEffect } from "react";
import api from "../api";
import { AlertTriangle, Search, Check, X } from "lucide-react";
import Swal from "sweetalert2";
import Button from "./Button"; // Ensure this path is correct

export default function ReportIssueForm() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  // FORM STATE
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [description, setDescription] = useState("");

  // SEARCHABLE DROPDOWN STATE
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const response = await api.get("/assets");
      setAssets(response.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAsset) {
      Swal.fire({
        icon: "warning",
        title: "No Asset Selected",
        text: "Please search for and select an asset before reporting an issue.",
        confirmButtonColor: "#f59e0b", // Amber-500
      });
      return;
    }

    try {
      await api.post("/api/maintenance/report",
        {
          asset_id: selectedAsset.id,
          issue_description: description
        }
      );

      Swal.fire({
        icon: "success",
        title: "Report Submitted!",
        text: `Issue reported successfully for ${selectedAsset.name}.`,
        confirmButtonColor: "#10b981", // Green-500
        timer: 3000,
      });
      // Reset Form
      setSelectedAsset(null);
      setSearchTerm("");
      setDescription("");
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: "Something went wrong while reporting the issue. Please try again.",
        confirmButtonColor: "#ef4444", // Red-500
      });
    }
  };

  // --- SMART FILTER LOGIC ---
  // Filter assets based on what the user types
  const filteredAssets = assets.filter(asset => {
    if (!searchTerm) return true;
    const lowerSearch = searchTerm.toLowerCase();
    return (
      asset.name.toLowerCase().includes(lowerSearch) ||
      asset.asset_tag.toLowerCase().includes(lowerSearch) ||
      asset.serial_number.toLowerCase().includes(lowerSearch)
    );
  });

  // Handle clicking an item in the list
  const handleSelect = (asset) => {
    setSelectedAsset(asset);
    setSearchTerm(asset.name); // Fill the box with the name
    setShowDropdown(false); // Hide the list
  };

  // Handle clearing the selection
  const clearSelection = () => {
    setSelectedAsset(null);
    setSearchTerm("");
    setShowDropdown(true);
  };

  return (
    <div className="max-w-2xl mx-auto mt-10 p-6 bg-white rounded-xl shadow-lg border border-gray-100 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 animate-in slide-in-from-top-4 fade-in duration-500">
        <div className="p-3 bg-amber-100 text-amber-600 rounded-full">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">Report an Issue</h2>
          <p className="text-sm text-gray-500">Search for an asset and describe the problem.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-700">

        {/* --- SMART SEARCHABLE INPUT --- */}
        <div className="relative">
          <label className="block text-sm font-bold text-gray-700 mb-2">
            Select Asset
          </label>

          <div className="relative">
            {/* The Input Box */}
            <div className="relative">
              <Search className="absolute left-3 top-3 text-gray-400 " size={18} />
              <input
                type="text"
                placeholder="Type name, tag, or serial..."
                className={`w-full pl-10 pr-10 py-3 rounded-lg ${selectedAsset ? "border-green-500 bg-green-50" : ""
                  }`}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedAsset(null); // Reset selection if they type new text
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
              />

              {/* Clear Button (X) */}
              {searchTerm && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* The Dropdown List (Only shows when needed) */}
            {showDropdown && searchTerm && (
              <div className="absolute z-10 w-full bg-white mt-1 border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto animate-in fade-in zoom-in duration-200">
                {filteredAssets.length > 0 ? (
                  filteredAssets.map(asset => (
                    <div
                      key={asset.id}
                      onClick={() => handleSelect(asset)}
                      className="p-3 hover:bg-amber-50 cursor-pointer border-b border-gray-50 last:border-0 flex justify-between items-center group"
                    >
                      <div>
                        <div className="font-bold text-gray-800">{asset.name}</div>
                        <div className="text-xs text-gray-500 font-mono">
                          {asset.asset_tag} • {asset.serial_number}
                        </div>
                      </div>
                      <div className="hidden group-hover:block text-amber-500 text-xs font-bold">
                        Select
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-gray-400 text-sm">
                    No assets found matching "{searchTerm}"
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Selection Confirmation Message */}
          {selectedAsset && (
            <div className="mt-2 text-sm text-green-600 flex items-center gap-1 font-medium animate-pulse">
              <Check size={14} /> Selected: {selectedAsset.name} ({selectedAsset.asset_tag})
            </div>
          )}
        </div>

        {/* --- DESCRIPTION --- */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">
            Issue Description
          </label>
          <textarea
            required
            className="w-full h-32"
            placeholder="e.g. Screen flickering, won't turn on..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            className={`flex items-center gap-2 font-bold py-3 px-6 rounded-lg transition-all text-white shadow-md
                    ${selectedAsset && description
                ? "bg-amber-500 hover:bg-amber-600 transform hover:-translate-y-1"
                : "bg-gray-300 cursor-not-allowed"
              }`}
            disabled={!selectedAsset || !description}
          >
            Submit Report
          </button>
        </div>

      </form>
    </div>
  );
}