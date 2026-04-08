import React, { useState, useEffect } from "react";
import api from "../api";
import Swal from "sweetalert2";
import {
  UserPlus, Trash2, Key, Users as UsersIcon, RefreshCw, X,
  Monitor, Search, Filter
} from "lucide-react";

export default function Users() {
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "staff" });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // 🟢 NEW: Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");

  const [selectedUser, setSelectedUser] = useState(null);
  const [userAssets, setUserAssets] = useState([]);

  // 1. Fetch Users
  const fetchUsers = async () => {
    try {
      const response = await api.get("/auth/users");
      setUsers(response.data);
    } catch (err) {
      console.error("Failed to fetch users");
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // 🟢 NEW: Filtering Logic
  const filteredUsers = users.filter(user => {
    const matchesSearch = (user.username || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === "all" || user.role === filterRole;

    return matchesSearch && matchesRole;
  });

  // Fetch Assets for specific user
  const handleRowClick = async (user) => {
    setSelectedUser(user);
    setUserAssets([]);

    try {
      const res = await api.get("/assets");

      const theirAssets = res.data.filter(a =>
        a.custodian_id === user.id
      );
      setUserAssets(theirAssets);

    } catch (err) {
      console.error("Could not load user assets");
    }
  };

  // 2. Add User
  const handleAddUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      const payload = {
        username: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role
      };

      await api.post("/auth/register", payload);

      Swal.fire("Success", `User ${formData.name} added.`, "success");
      setFormData({ name: "", email: "", password: "", role: "staff" });
      fetchUsers();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to add user";
      Swal.fire("Error", msg, "error");
    } finally {
      setLoading(false);
    }
  };

  // 3. Reset Password
  const handleResetPassword = async (userId, userName, e) => {
    e.stopPropagation();
    Swal.fire({
      title: `Reset Password for ${userName}?`,
      text: "This will set their password to 'ChangeMe123!'",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Reset It'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.post("/auth/reset-password", { user_id: userId });
          Swal.fire("Reset!", "Temporary password is: ChangeMe123!", "success");
        } catch (err) {
          Swal.fire("Error", "Could not reset password", "error");
        }
      }
    });
  };

  // 4. Delete User
  const handleDeleteUser = async (userId, userName, assetCount, e) => {
    e.stopPropagation();

    if (assetCount > 0) {
      Swal.fire({
        icon: 'error',
        title: 'Action Blocked',
        text: `Cannot remove ${userName}. They are currently holding ${assetCount} assets. Please 'Return' these items in the Asset Register first.`
      });
      return;
    }

    Swal.fire({
      title: `Delete ${userName}?`,
      text: "This action cannot be undone.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, Delete User'
    }).then(async (confirmResult) => { // Renamed result to confirmResult to avoid conflict with the snippet's result.value
      if (confirmResult.isConfirmed) {
        try {
          const res = await api.delete(`/auth/delete-user/${userId}`);
          Swal.fire("Deleted!", res.data.message, "success");
          fetchUsers();
        } catch (err) {
          const msg = err.response?.data?.error || "Could not delete user";
          Swal.fire("Error", msg, "error");
        }
      }
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">

      {/* HEADER */}
      <div className="flex justify-between items-center animate-in slide-in-from-top-4 fade-in duration-500">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
          <UsersIcon className="text-[#8cc751]" size={32} />User Management
        </h1>
        <button onClick={fetchUsers} className="text-sm text-gray-500 flex items-center gap-1 hover:text-[#8cc751]">
          <RefreshCw size={16} /> Refresh List
        </button>
      </div>

      {/* 1. ADD USER FORM */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 animate-in slide-in-from-bottom-4 fade-in duration-700">
        <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2 border-b pb-2">
          <UserPlus size={20} /> Provision New Account
        </h3>

        <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Full Name</label>
            <input
              required
              className="w-full"
              placeholder="e.g. Jane Smith"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Email</label>
            <input
              required type="email"
              className="w-full"
              placeholder="Email Address"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Role</label>
            <select
              className="w-full"
              value={formData.role}
              onChange={e => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="staff">Staff</option>
              <option value="admin">System Admin</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Password</label>
            <input
              required type="text"
              className="w-full font-mono text-sm"
              placeholder="Password..."
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
          <button disabled={loading} className="md:col-span-4 bg-[#8cc751] text-white font-bold py-3 rounded-lg hover:bg-green-600 transition-all shadow-md mt-2">
            {loading ? "Creating..." : "Create User Account"}
          </button>
        </form>
      </div>

      {/* 🟢 NEW: SEARCH & FILTER BAR */}
      <div className="flex flex-col md:flex-row gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Find user by Name or Email..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#8cc751] outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full md:w-64 relative">
          <Filter className="absolute left-3 top-3 text-gray-400" size={18} />
          <select
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#8cc751] outline-none appearance-none bg-white"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="admin">Admins Only</option>
            <option value="staff">Staff Only</option>
          </select>
        </div>
      </div>

      {/* 2. USER LIST TABLE (Now uses filteredUsers) */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in slide-in-from-bottom-8 fade-in duration-1000">
        <div className="p-6 border-b border-gray-100">
          <h3 className="font-bold text-gray-700">Registered Personnel ({filteredUsers.length})</h3>
          <p className="text-xs text-gray-400 mt-1">Click on a user to view their assigned assets.</p>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="p-4 font-semibold">Name</th>
              <th className="p-4 font-semibold">Role</th>
              <th className="p-4 font-semibold">Assigned Assets</th>
              <th className="p-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredUsers.length > 0 ? filteredUsers.map((user) => (
              <tr
                key={user.id}
                className="hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => handleRowClick(user)}
              >
                <td className="p-4">
                  <div className="font-bold text-gray-800">{user.username}</div>
                  <div className="text-xs text-gray-400">{user.email}</div>
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${user.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                    }`}>
                    {user.role.toUpperCase()}
                  </span>
                </td>
                <td className="p-4">
                  {user.asset_count > 0 ? (
                    <span className="text-amber-600 font-bold bg-amber-50 px-3 py-1 rounded-lg text-xs">
                      {user.asset_count} Devices
                    </span>
                  ) : (
                    <span className="text-gray-400 text-xs">No assets</span>
                  )}
                </td>
                <td className="p-4 flex justify-end gap-2">
                  <button
                    onClick={(e) => handleResetPassword(user.id, user.username, e)}
                    className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                    title="Reset Password"
                  >
                    <Key size={18} />
                  </button>
                  <button
                    onClick={(e) => handleDeleteUser(user.id, user.username, user.asset_count, e)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    title="Offboard User"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan="4" className="p-8 text-center text-gray-400">
                  No users found matching "{searchTerm}"
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 3. USER DETAILS MODAL (UNCHANGED) */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] animate-in fade-in zoom-in duration-200">

            {/* Header */}
            <div className="flex justify-between items-start mb-6 border-b pb-4">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg
                   ${selectedUser.role === 'admin' ? 'bg-purple-600' : 'bg-blue-600'}`}>
                  {selectedUser.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedUser.username}</h3>
                  <p className="text-sm text-gray-500">{selectedUser.email}</p>
                </div>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full">
                <X size={20} />
              </button>
            </div>

            {/* Asset List Content */}
            <div className="flex-1 overflow-y-auto pr-2">
              <h4 className="text-sm font-bold text-gray-700 uppercase mb-3 flex items-center gap-2">
                <Monitor size={16} /> Currently Assigned Assets
              </h4>

              {userAssets.length > 0 ? (
                <div className="space-y-3">
                  {userAssets.map(asset => (
                    <div key={asset.id} className="p-3 border border-gray-200 rounded-lg bg-gray-50 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-gray-800 text-sm">{asset.brand} {asset.model}</p>
                        <p className="text-xs text-gray-500 font-mono">{asset.asset_tag}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-1 rounded">
                          {asset.location}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-1">Assigned: {asset.updated_at || "Recent"}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                  <p className="text-gray-400 text-sm">No assets currently assigned.</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t flex justify-end">
              <button onClick={() => setSelectedUser(null)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg">
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}