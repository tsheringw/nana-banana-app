import React, { useState, useEffect } from "react";
import { Plus, Trash2, Users, UserPlus, Edit2, Check, X, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Team, Member } from "../types";

export default function TeamManagement() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [newMemberName, setNewMemberName] = useState<{ [key: string | number]: string }>({});
  const [expandedTeams, setExpandedTeams] = useState<Set<string | number>>(new Set());
  
  const [editingTeamId, setEditingTeamId] = useState<string | number | null>(null);
  const [editTeamName, setEditTeamName] = useState("");
  
  const [editingMemberId, setEditingMemberId] = useState<string | number | null>(null);
  const [editMemberName, setEditMemberName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [teamToDelete, setTeamToDelete] = useState<string | number | null>(null);

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    const res = await fetch("/api/teams");
    const data = await res.json();
    setTeams(data);
  };

  const addTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTeamName }),
    });
    if (res.ok) {
      setNewTeamName("");
      fetchTeams();
    }
  };

  const deleteTeam = async (id: string | number) => {
    try {
      const res = await fetch("/api/teams/" + id, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setErrorMessage(data.error || "Failed to delete team.");
        return;
      }
      setTeamToDelete(null);
      fetchTeams();
    } catch (err) {
      setErrorMessage("Network error: Could not reach the server.");
    }
  };

  const updateTeam = async () => {
    if (!editingTeamId || !editTeamName.trim()) return;
    const res = await fetch("/api/teams/" + editingTeamId, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editTeamName }),
    });
    if (res.ok) {
      setEditingTeamId(null);
      fetchTeams();
    }
  };

  const addMember = async (teamId: string | number) => {
    const name = newMemberName[teamId as any];
    if (!name?.trim()) return;
    const res = await fetch("/api/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ team_id: teamId, name }),
    });
    if (res.ok) {
      setNewMemberName({ ...newMemberName, [teamId as any]: "" });
      fetchTeams();
    }
  };

  const deleteMember = async (id: string | number) => {
    const res = await fetch("/api/members/" + id, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setErrorMessage(data.error || "Failed to delete member.");
      return;
    }
    fetchTeams();
  };

  const updateMember = async () => {
    if (!editingMemberId || !editMemberName.trim()) return;
    const res = await fetch("/api/members/" + editingMemberId, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editMemberName }),
    });
    if (res.ok) {
      setEditingMemberId(null);
      fetchTeams();
    }
  };

  const toggleTeamExpansion = (teamId: string | number) => {
    const newExpanded = new Set(expandedTeams);
    if (newExpanded.has(teamId)) {
      newExpanded.delete(teamId);
    } else {
      newExpanded.add(teamId);
    }
    setExpandedTeams(newExpanded);
  };

  return (
    <div className="max-w-5xl mx-auto relative">
      <AnimatePresence>
        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] bg-red-500 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold"
          >
            <X size={20} className="cursor-pointer" onClick={() => setErrorMessage(null)} />
            {errorMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="mb-12">
        <p className="text-[#141414]/50 font-serif italic mb-2 uppercase tracking-widest text-xs">Registry</p>
        <h2 className="text-4xl font-serif font-bold tracking-tight">Teams & Members</h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Add Team Form */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm sticky top-12">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Plus size={20} /> Create New Team
            </h3>
            <form onSubmit={addTeam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-2">Team Name</label>
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g. Thunderbolts"
                  className="w-full bg-[#F5F5F0] border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#141414] transition-all"
                />
              </div>
              <button className="w-full bg-[#141414] text-white font-bold py-3 rounded-xl hover:opacity-90 transition-all">
                Register Team
              </button>
            </form>
          </div>
        </div>

        {/* Teams List */}
        <div className="lg:col-span-2 space-y-6">
          {teams.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-[#141414]/20">
              <Users className="mx-auto text-[#141414]/20 mb-4" size={48} />
              <p className="text-[#141414]/40 font-medium">No teams registered yet.</p>
            </div>
          ) : (
            teams.map((team) => (
              <div key={team.id} className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden">
                <div 
                  className="p-6 border-b border-[#141414]/5 flex items-center justify-between bg-[#141414]/[0.02] cursor-pointer hover:bg-[#141414]/[0.04] transition-all"
                  onClick={() => toggleTeamExpansion(team.id)}
                >
                  {editingTeamId === team.id ? (
                    <div className="flex items-center gap-2 flex-grow mr-4" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editTeamName}
                        onChange={(e) => setEditTeamName(e.target.value)}
                        className="flex-grow bg-white border border-[#141414]/20 rounded-lg px-3 py-1 text-lg font-bold focus:ring-2 focus:ring-[#141414]"
                        autoFocus
                      />
                      <button onClick={updateTeam} className="text-green-600 p-1 hover:bg-green-50 rounded"><Check size={20} /></button>
                      <button onClick={() => setEditingTeamId(null)} className="text-gray-400 p-1 hover:bg-gray-50 rounded"><X size={20} /></button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xl font-bold">{team.name}</h4>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTeamId(team.id);
                            setEditTeamName(team.name);
                          }}
                          className="text-[#141414]/20 hover:text-[#141414] p-1 transition-all"
                        >
                          <Edit2 size={16} />
                        </button>
                      </div>
                      <div className="flex items-center gap-1 text-[#141414]/40 text-xs font-bold uppercase tracking-widest">
                        <Users size={14} /> {team.members.length}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setTeamToDelete(team.id);
                      }}
                      className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="text-[#141414]/20">
                      {expandedTeams.has(team.id) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </div>
                </div>

                {teamToDelete === team.id && (
                  <div className="absolute inset-0 z-20 bg-red-500/95 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center p-6 text-white text-center">
                    <Trash2 size={32} className="mb-4" />
                    <h4 className="text-xl font-bold mb-2">Delete Team {team.name}?</h4>
                    <p className="text-sm text-white/80 mb-6">All members must be deleted first.</p>
                    <div className="flex gap-4 w-full max-w-xs">
                      <button 
                        onClick={() => deleteTeam(team.id)} 
                        className="flex-1 bg-white text-red-500 font-bold py-3 rounded-xl hover:bg-red-50 transition-all"
                      >
                        Delete
                      </button>
                      <button 
                        onClick={() => setTeamToDelete(null)} 
                        className="flex-1 bg-white/20 text-white font-bold py-3 rounded-xl hover:bg-white/30 transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
                
                <AnimatePresence>
                  {expandedTeams.has(team.id) && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-6">
                        <div className="mb-6">
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-4">Members ({team.members.length})</label>
                          <div className="space-y-2">
                            {team.members.map((member) => (
                              <div key={member.id} className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-xl group">
                                {editingMemberId === member.id ? (
                                  <div className="flex items-center gap-2 flex-grow">
                                    <input
                                      type="text"
                                      value={editMemberName}
                                      onChange={(e) => setEditMemberName(e.target.value)}
                                      className="flex-grow bg-white border border-[#141414]/20 rounded-lg px-2 py-0.5 text-sm font-medium focus:ring-2 focus:ring-[#141414]"
                                      autoFocus
                                    />
                                    <button onClick={updateMember} className="text-green-600 p-1 hover:bg-green-50 rounded"><Check size={16} /></button>
                                    <button onClick={() => setEditingMemberId(null)} className="text-gray-400 p-1 hover:bg-gray-50 rounded"><X size={16} /></button>
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex items-center gap-2">
                                      <span className="font-medium">{member.name}</span>
                                      <button 
                                        onClick={() => {
                                          setEditingMemberId(member.id);
                                          setEditMemberName(member.name);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 text-[#141414]/20 hover:text-[#141414] p-1 transition-all"
                                      >
                                        <Edit2 size={14} />
                                      </button>
                                    </div>
                                    <button 
                                      onClick={() => deleteMember(member.id)}
                                      className="opacity-0 group-hover:opacity-100 text-[#141414]/40 hover:text-red-500 transition-all"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newMemberName[team.id] || ""}
                            onChange={(e) => setNewMemberName({ ...newMemberName, [team.id]: e.target.value })}
                            placeholder="Add member name..."
                            className="flex-grow bg-[#F5F5F0] border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#141414] transition-all"
                          />
                          <button 
                            onClick={() => addMember(team.id)}
                            className="bg-[#141414] text-white p-2 rounded-xl hover:opacity-90 transition-all"
                          >
                            <UserPlus size={20} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
