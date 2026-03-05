import React, { useState, useEffect } from "react";
import { UserPlus, Trash2, Shield, User as UserIcon, AlertCircle, CheckCircle2 } from "lucide-react";
import { User } from "../types";
import { motion, AnimatePresence } from "motion/react";

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<'admin' | 'pointer'>('pointer');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<string | number | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error("Failed to fetch users", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, role }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create user");
      }

      setSuccess(`User ${username} created successfully!`);
      setUsername("");
      setPassword("");
      setRole('pointer');
      fetchUsers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteUser = async (id: string | number) => {
    try {
      await fetch(`/api/users/${id}`, { method: "DELETE" });
      setUserToDelete(null);
      fetchUsers();
    } catch (err) {
      setError("Failed to delete user");
    }
  };

  if (loading) return <div className="p-12 text-center font-serif italic">Loading users...</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-12">
        <p className="text-[#141414]/50 font-serif italic mb-2 uppercase tracking-widest text-xs">Administration</p>
        <h2 className="text-4xl font-serif font-bold tracking-tight">User Management</h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Add User Form */}
        <div className="lg:col-span-1">
          <div className="bg-white p-8 rounded-[2rem] border border-[#141414]/5 shadow-sm sticky top-24">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <UserPlus size={20} /> Create New User
            </h3>

            <form onSubmit={handleAddUser} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 ml-2">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#F5F5F0] border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#141414] transition-all text-sm font-medium"
                  placeholder="Enter username"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 ml-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#F5F5F0] border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-[#141414] transition-all text-sm font-medium"
                  placeholder="Enter password"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 ml-2">Role</label>
                <div className="flex gap-2 bg-[#F5F5F0] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRole('pointer')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                      role === 'pointer' ? "bg-white text-[#141414] shadow-sm" : "text-[#141414]/40"
                    }`}
                  >
                    Pointer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                      role === 'admin' ? "bg-[#141414] text-white shadow-sm" : "text-[#141414]/40"
                    }`}
                  >
                    Admin
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center gap-2 text-red-500 bg-red-50 p-3 rounded-xl text-xs font-medium"
                  >
                    <AlertCircle size={14} />
                    {error}
                  </motion.div>
                )}
                {success && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center gap-2 text-emerald-500 bg-emerald-50 p-3 rounded-xl text-xs font-medium"
                  >
                    <CheckCircle2 size={14} />
                    {success}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                className="w-full bg-[#141414] text-white py-3 rounded-xl font-bold hover:bg-black transition-all shadow-lg shadow-black/10 text-sm mt-4"
              >
                Create User
              </button>
            </form>
          </div>
        </div>

        {/* User List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[2rem] border border-[#141414]/5 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Shield size={20} /> System Users
              </h3>
              <span className="text-xs font-bold text-[#141414]/40 uppercase tracking-widest">{users.length} Total</span>
            </div>

            <div className="divide-y divide-[#141414]/5">
              {users.map((user) => (
                <div key={user.id} className="p-6 flex items-center justify-between hover:bg-[#141414]/[0.01] transition-all relative group">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      user.role === 'admin' ? "bg-indigo-100 text-indigo-600" : "bg-emerald-100 text-emerald-600"
                    }`}>
                      <UserIcon size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{user.username}</h4>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                          user.role === 'admin' ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600"
                        }`}>
                          {user.role}
                        </span>
                        {user.username === 'admin' && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/20">System Default</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {user.username !== 'admin' && (
                    <button
                      onClick={() => setUserToDelete(user.id)}
                      className="p-2 rounded-xl bg-[#F5F5F0] text-[#141414]/40 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}

                  {userToDelete === user.id && (
                    <div className="absolute inset-0 z-10 bg-red-500/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-white text-center">
                      <p className="text-sm font-bold mb-3">Delete user "{user.username}"?</p>
                      <div className="flex gap-3">
                        <button 
                          onClick={() => handleDeleteUser(user.id)} 
                          className="bg-white text-red-500 px-4 py-2 rounded-xl text-xs font-bold"
                        >
                          Delete
                        </button>
                        <button 
                          onClick={() => setUserToDelete(null)} 
                          className="bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
