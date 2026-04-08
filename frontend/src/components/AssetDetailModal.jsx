import React from "react";
import { X, Activity, UserPlus, RotateCcw, FileText } from "lucide-react";

export default function AssetDetailModal({
    selectedAsset,
    setSelectedAsset,
    assetLogs,
    isAdmin,
    onAssign,
    onReturn,
    formatDate
}) {
    if (!selectedAsset) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-8 w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-300 relative">
                {/* HEADER */}
                <div className="flex justify-between items-center mb-6 border-b pb-4">
                    <div>
                        <h3 className="text-xl font-bold text-gray-900">{selectedAsset.name}</h3>
                        <p className="text-sm text-gray-500 font-mono">{selectedAsset.asset_tag}</p>
                    </div>
                    <button
                        onClick={() => setSelectedAsset(null)}
                        className="text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex flex-col md:flex-row gap-8 flex-1 overflow-hidden">
                    {/* LEFT COLUMN: DETAILS */}
                    <div className="w-full md:w-1/2 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                        <div className="bg-gray-50 p-5 rounded-xl border border-gray-100">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Current Status</p>
                            <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-full text-sm font-bold ${selectedAsset.status === 'Available' ? 'bg-green-100 text-green-700' :
                                        selectedAsset.status === 'Assigned' ? 'bg-orange-100 text-orange-700' :
                                            'bg-gray-100 text-gray-600'
                                    }`}>
                                    {selectedAsset.status}
                                </span>
                                {selectedAsset.custodian_name && selectedAsset.custodian_name !== 'Unassigned' && (
                                    <span className="text-sm font-semibold text-gray-700">to {selectedAsset.custodian_name}</span>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <span className="font-semibold text-gray-400 block uppercase text-[10px]">Serial Number</span>
                                <p className="text-gray-800 font-medium">{selectedAsset.serial_number}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-400 block uppercase text-[10px]">Brand / Model</span>
                                <p className="text-gray-800 font-medium">{selectedAsset.brand} {selectedAsset.model}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-400 block uppercase text-[10px]">Category</span>
                                <p className="text-gray-800 font-medium">{selectedAsset.category_name || "Standard"}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-400 block uppercase text-[10px]">Location</span>
                                <p className="text-gray-800 font-medium">{selectedAsset.location}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-400 block uppercase text-[10px]">Purchase Cost</span>
                                <p className="text-gray-800 font-medium">KES {parseFloat(selectedAsset.purchase_cost || 0).toLocaleString()}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-400 block uppercase text-[10px]">Purchase Date</span>
                                <p className="text-gray-800 font-medium">{formatDate(selectedAsset.purchase_date)}</p>
                            </div>
                        </div>

                        {/* RISK ASSESSMENT CARD */}
                        <div className="pt-4 border-t border-gray-100 bg-slate-50 p-5 rounded-2xl shadow-inner border border-slate-200">
                            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Activity size={14} className="text-indigo-500" /> Algorithmic Risk Assessment
                            </h4>
                            <div className="flex items-center gap-6">
                                <div className="relative w-20 h-20 flex items-center justify-center">
                                    <svg className="w-full h-full transform -rotate-90">
                                        <circle cx="40" cy="40" r="34" stroke="#e2e8f0" strokeWidth="8" fill="transparent" />
                                        <circle
                                            cx="40" cy="40" r="34"
                                            stroke={selectedAsset.predictive_risk_score > 75 ? "#ef4444" : selectedAsset.predictive_risk_score > 40 ? "#f97316" : "#22c55e"}
                                            strokeWidth="8" fill="transparent"
                                            strokeDasharray="213.6"
                                            strokeDashoffset={213.6 - (213.6 * (selectedAsset.predictive_risk_score || 0)) / 100}
                                            strokeLinecap="round"
                                            className="transition-all duration-1000 ease-out"
                                        />
                                    </svg>
                                    <span className="absolute text-lg font-black text-slate-800 leading-none">
                                        {Math.round(selectedAsset.predictive_risk_score || 0)}
                                        <span className="text-[10px]">%</span>
                                    </span>
                                </div>
                                <div className="flex-1">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Failure Probability</p>
                                    <p className={`text-lg font-black ${selectedAsset.predictive_risk_score > 75 ? "text-red-600" :
                                            selectedAsset.predictive_risk_score > 40 ? "text-orange-500" :
                                                "text-green-600"
                                        }`}>
                                        {selectedAsset.predictive_risk_score > 75 ? "CRITICAL" :
                                            selectedAsset.predictive_risk_score > 40 ? "MODERATE" : "STABLE"}
                                    </p>
                                    <p className="text-[10px] text-slate-500 mt-1 leading-tight">
                                        Predicted replacement recommended within 6 months.
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 pt-4 border-t border-slate-200 flex justify-between items-center">
                                <div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Current Book Value</p>
                                    <p className="font-mono font-bold text-slate-700 text-base">KES {(selectedAsset.current_value || 0).toLocaleString()}</p>
                                </div>
                                <div className="text-right">
                                    <span className={`text-[10px] px-2 py-1 rounded-md font-bold ${(selectedAsset.current_value / selectedAsset.purchase_cost) < 0.3 ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'
                                        }`}>
                                        {selectedAsset.purchase_cost ? ((1 - (selectedAsset.current_value / selectedAsset.purchase_cost)) * 100).toFixed(0) : 0}% Life Used
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* OPERATIONS BUTTONS */}
                        {isAdmin && (
                            <div className="pt-2">
                                {selectedAsset.status === 'Available' ? (
                                    <button
                                        onClick={(e) => onAssign(selectedAsset, e)}
                                        className="w-full py-4 bg-[#58ba47] hover:bg-green-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-green-200/50 transition-all transform hover:-translate-y-1"
                                    >
                                        <UserPlus size={20} /> Check-Out / Assign Asset
                                    </button>
                                ) : selectedAsset.status === 'Assigned' ? (
                                    <button
                                        onClick={(e) => onReturn(selectedAsset, e)}
                                        className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-orange-200/50 transition-all transform hover:-translate-y-1"
                                    >
                                        <RotateCcw size={20} /> Return to Inventory
                                    </button>
                                ) : (
                                    <div className="p-4 bg-gray-100 rounded-xl border border-gray-200 text-center">
                                        <p className="text-gray-400 text-xs font-bold uppercase tracking-widest italic">Inventory Locked (Status: {selectedAsset.status})</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: AUDIT TRAIL */}
                    <div className="w-full md:w-1/2 border-l border-gray-100 pl-0 md:pl-8 flex flex-col h-full bg-slate-50/50 p-6 rounded-2xl">
                        <h4 className="font-black text-gray-900 mb-6 flex items-center gap-3 text-lg uppercase tracking-tight">
                            <FileText size={22} className="text-blue-500" /> Audit Trail
                        </h4>
                        <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                            {assetLogs.length > 0 ? assetLogs.map((log) => (
                                <div key={log.id} className="relative pl-6 border-l-2 border-slate-200 pb-2 group last:border-0">
                                    <div className={`absolute -left-[7px] top-1.5 w-3 h-3 rounded-full border-2 border-white shadow-sm transition-transform group-hover:scale-125 ${log.action.includes('Check-out') || log.action.includes('Assigned') ? 'bg-green-500' :
                                            log.action.includes('Check-in') || log.action.includes('Returned') ? 'bg-orange-500' :
                                                log.action.includes('Modified') ? 'bg-blue-500' : 'bg-slate-400'
                                        }`}></div>
                                    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 group-hover:border-blue-100 transition-colors">
                                        <div className="flex justify-between items-center mb-1">
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{log.timestamp}</p>
                                            <p className="text-[10px] text-blue-500 font-bold">@ {log.user}</p>
                                        </div>
                                        <p className="text-sm font-black text-slate-800">{log.action}</p>
                                        {log.details && (
                                            <p className="text-xs text-slate-500 mt-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                                                "{log.details}"
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-20 text-gray-400 flex flex-col items-center opacity-40">
                                    <FileText size={48} className="mb-4" />
                                    <p className="font-bold text-sm tracking-widest uppercase">No Log Availability</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
