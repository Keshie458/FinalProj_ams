import React, { useState, useEffect } from "react";
import {
    Settings as SettingsIcon, Building, Calculator,
    ShieldAlert, Moon, Sun, Save, CheckCircle
} from "lucide-react";
import Swal from "sweetalert2";

export default function Settings() {
    const [activeTab, setActiveTab] = useState("system");
    const [darkMode, setDarkMode] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        usefulLifeLaptops: 3,
        usefulLifeServers: 5,
        riskThreshold: 75,
        orgEmail: "ict.support@nyeri.go.ke",
        tagPrefix: "NYERI-ICT-"
    });

    // Check for saved dark mode preference on load
    useEffect(() => {
        const savedTheme = localStorage.getItem("theme");
        if (savedTheme === "dark") {
            setDarkMode(true);
            document.documentElement.classList.add("dark");
        }
    }, []);

    const handleToggleDarkMode = () => {
        const newTheme = !darkMode;
        setDarkMode(newTheme);
        if (newTheme) {
            document.documentElement.classList.add("dark");
            localStorage.setItem("theme", "dark");
        } else {
            document.documentElement.classList.remove("dark");
            localStorage.setItem("theme", "light");
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        setIsSaving(true);

        // Simulate an API call to save settings
        setTimeout(() => {
            setIsSaving(false);
            Swal.fire({
                icon: 'success',
                title: 'Settings Saved',
                text: 'System configurations have been updated successfully.',
                confirmButtonColor: '#58ba47',
            });
        }, 1200);
    };

    return (
        <div className="flex-1 p-8 overflow-auto bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors duration-300">

            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                    <SettingsIcon className="text-[#58ba47]" size={32} /> System Settings
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Manage global configurations and preferences for the AMS.
                </p>
            </div>

            <div className="flex flex-col md:flex-row gap-8">
                {/* SIDEBAR TABS */}
                <div className="w-full md:w-64 space-y-2">
                    <button
                        onClick={() => setActiveTab("system")}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all ${activeTab === "system"
                            ? "bg-[#58ba47] text-white shadow-md"
                            : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                            }`}
                    >
                        <Building size={20} /> System Config
                    </button>
                    <button
                        onClick={() => setActiveTab("ui")}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all ${activeTab === "ui"
                            ? "bg-[#58ba47] text-white shadow-md"
                            : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                            }`}
                    >
                        <Moon size={20} /> Preferences (UI/UX)
                    </button>
                </div>

                {/* MAIN CONTENT AREA */}
                <div className="flex-1 bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors duration-300">

                    {/* SYSTEM CONFIGURATION TAB */}
                    {activeTab === "system" && (
                        <form onSubmit={handleSave} className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">

                            {/* Organization Section */}
                            <section>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2">
                                    <Building className="text-gray-400" size={20} /> Organization Details
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 dark:text-gray-400 mb-2">Support Email</label>
                                        <input
                                            type="email"
                                            value={formData.orgEmail}
                                            onChange={(e) => setFormData({ ...formData, orgEmail: e.target.value })}
                                            className="w-full"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 dark:text-gray-400 mb-2">Asset Tag Prefix</label>
                                        <input
                                            type="text"
                                            value={formData.tagPrefix}
                                            onChange={(e) => setFormData({ ...formData, tagPrefix: e.target.value })}
                                            className="w-full font-mono"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Advanced Math Section */}
                            <section>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2">
                                    <Calculator className="text-gray-400" size={20} /> Depreciation Parameters (Years)
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 dark:text-gray-400 mb-2">Default: Laptops/Desktops</label>
                                        <input
                                            type="number"
                                            value={formData.usefulLifeLaptops}
                                            onChange={(e) => setFormData({ ...formData, usefulLifeLaptops: e.target.value })}
                                            className="w-full"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-600 dark:text-gray-400 mb-2">Default: Servers/Network Gear</label>
                                        <input
                                            type="number"
                                            value={formData.usefulLifeServers}
                                            onChange={(e) => setFormData({ ...formData, usefulLifeServers: e.target.value })}
                                            className="w-full"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Risk Section */}
                            <section>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2">
                                    <ShieldAlert className="text-gray-400" size={20} /> Predictive Risk Scoring
                                </h3>
                                <div>
                                    <label className="block text-sm font-bold text-gray-600 dark:text-gray-400 mb-2">
                                        Critical Alert Threshold (Score: {formData.riskThreshold})
                                    </label>
                                    <input
                                        type="range"
                                        min="0" max="100"
                                        value={formData.riskThreshold}
                                        onChange={(e) => setFormData({ ...formData, riskThreshold: e.target.value })}
                                        className="w-full accent-[#58ba47]"
                                    />
                                    <p className="text-xs text-gray-500 mt-2">Assets exceeding this health score will trigger an immediate replacement warning.</p>
                                </div>
                            </section>

                            <div className="pt-4 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="flex items-center gap-2 bg-[#58ba47] text-white px-8 py-3 rounded-lg font-bold hover:bg-green-700 transition-all shadow-md active:scale-95 disabled:opacity-70"
                                >
                                    {isSaving ? "Saving..." : <><Save size={20} /> Save Configuration</>}
                                </button>
                            </div>

                        </form>
                    )}

                    {/* UI/UX PREFERENCES TAB */}
                    {activeTab === "ui" && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <section>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2">
                                    <Moon className="text-gray-400" size={20} /> Display Settings
                                </h3>

                                <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                                    <div>
                                        <h4 className="font-bold text-gray-800 dark:text-white">Dark Theme</h4>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Reduce eye strain for late-night audits.</p>
                                    </div>

                                    {/* Toggle Switch */}
                                    <button
                                        onClick={handleToggleDarkMode}
                                        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#58ba47] focus:ring-offset-2 ${darkMode ? 'bg-[#58ba47]' : 'bg-gray-300'}`}
                                    >
                                        <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${darkMode ? 'translate-x-7' : 'translate-x-1'}`} />
                                    </button>
                                </div>
                            </section>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
