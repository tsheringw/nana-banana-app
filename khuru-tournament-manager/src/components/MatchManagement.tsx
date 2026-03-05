import React, { useState, useEffect } from "react";
import { Plus, Calendar, Target, ChevronRight, Trash2, Edit2, X, Check, Lock, Unlock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Match, Range, Team } from "../types";

export default function MatchManagement({ onStartScoring, userRole }: { onStartScoring: (m: Match, r: Range) => void, userRole: string }) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [newMatchName, setNewMatchName] = useState("");
  const [newMatchDate, setNewMatchDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedMatchId, setSelectedMatchId] = useState<string | number | null>(null);
  const [ranges, setRanges] = useState<Range[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<(string | number)[]>([]);
  
  const [editingMatchId, setEditingMatchId] = useState<string | number | null>(null);
  const [editMatchName, setEditMatchName] = useState("");
  const [editMatchDate, setEditMatchDate] = useState("");

  const [editingRangeId, setEditingRangeId] = useState<string | number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rangeToDelete, setRangeToDelete] = useState<string | number | null>(null);
  const [matchToDelete, setMatchToDelete] = useState<string | number | null>(null);

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  useEffect(() => {
    fetchMatches();
    fetchTeams();
  }, []);

  useEffect(() => {
    if (selectedMatchId) {
      fetchRanges(selectedMatchId);
    }
  }, [selectedMatchId]);

  const fetchMatches = async () => {
    const res = await fetch("/api/matches");
    const data = await res.json();
    setMatches(data);
  };

  const fetchTeams = async () => {
    const res = await fetch("/api/teams");
    const data = await res.json();
    setTeams(data);
  };

  const fetchRanges = async (matchId: string | number) => {
    const res = await fetch(`/api/matches/${matchId}/ranges`);
    const data = await res.json();
    setRanges(data);
  };

  const addMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatchName.trim()) return;
    const res = await fetch("/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newMatchName, date: newMatchDate }),
    });
    if (res.ok) {
      setNewMatchName("");
      fetchMatches();
    }
  };

  const updateMatch = async () => {
    if (!editingMatchId || !editMatchName.trim()) return;
    const res = await fetch(`/api/matches/${editingMatchId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editMatchName, date: editMatchDate }),
    });
    if (res.ok) {
      setEditingMatchId(null);
      fetchMatches();
    }
  };

  const toggleMatchLock = async (match: Match) => {
    const newLockedStatus = !match.isLocked;
    const res = await fetch(`/api/matches/${match.id}/lock`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isLocked: newLockedStatus }),
    });
    if (res.ok) {
      fetchMatches();
    }
  };

  const deleteMatch = async (id: string | number) => {
    try {
      const res = await fetch(`/api/matches/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setErrorMessage(data.error || "Failed to delete match.");
        return;
      }
      if (selectedMatchId === id) setSelectedMatchId(null);
      setMatchToDelete(null);
      fetchMatches();
    } catch (err) {
      setErrorMessage("Network error: Could not reach the server.");
    }
  };

  const addRange = async () => {
    if (!selectedMatchId || selectedTeams.length < 2 || selectedTeams.length > 3) {
      alert("Please select 2 or 3 teams for a range.");
      return;
    }

    // Validation: Check if teams are already in another range
    const alreadyAssigned = ranges.some(r => r.teams.some(t => selectedTeams.includes(t.id)));
    if (alreadyAssigned) {
      alert("One or more selected teams are already assigned to a range in this match.");
      return;
    }

    const res = await fetch("/api/ranges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        match_id: selectedMatchId,
        range_number: ranges.length + 1,
        team_ids: selectedTeams,
      }),
    });
    if (res.ok) {
      setSelectedTeams([]);
      fetchRanges(selectedMatchId);
    }
  };

  const updateRange = async () => {
    if (!editingRangeId || selectedTeams.length < 2 || selectedTeams.length > 3) {
      alert("Please select 2 or 3 teams for the range.");
      return;
    }

    // Validation: Check if teams are already in another range (excluding the one being edited)
    const alreadyAssigned = ranges.some(r => r.id !== editingRangeId && r.teams.some(t => selectedTeams.includes(t.id)));
    if (alreadyAssigned) {
      alert("One or more selected teams are already assigned to another range in this match.");
      return;
    }

    const res = await fetch(`/api/ranges/${editingRangeId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ team_ids: selectedTeams }),
    });
    if (res.ok) {
      setEditingRangeId(null);
      setSelectedTeams([]);
      if (selectedMatchId) fetchRanges(selectedMatchId);
    }
  };

  const deleteRange = async (id: string | number) => {
    try {
      const res = await fetch(`/api/ranges/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setErrorMessage(data.error || "Failed to delete range.");
        return;
      }
      setRangeToDelete(null);
      if (selectedMatchId) fetchRanges(selectedMatchId);
    } catch (err) {
      setErrorMessage("Network error: Could not reach the server.");
    }
  };

  const startEditingRange = (range: Range) => {
    setEditingRangeId(range.id);
    setSelectedTeams(range.teams.map(t => t.id));
  };

  const toggleTeamSelection = (teamId: string | number) => {
    if (selectedTeams.includes(teamId)) {
      setSelectedTeams(selectedTeams.filter(id => id !== teamId));
    } else if (selectedTeams.length < 3) {
      setSelectedTeams([...selectedTeams, teamId]);
    }
  };

  return (
    <div className="max-w-6xl mx-auto relative">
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
        <p className="text-[#141414]/50 font-serif italic mb-2 uppercase tracking-widest text-xs">Schedule</p>
        <h2 className="text-4xl font-serif font-bold tracking-tight">Matches & Ranges</h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Matches List */}
        <div className="lg:col-span-1 space-y-4">
          {userRole === 'admin' && (
            <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm mb-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Plus size={18} /> New Match
              </h3>
              <form onSubmit={addMatch} className="space-y-4">
                <input
                  type="text"
                  value={newMatchName}
                  onChange={(e) => setNewMatchName(e.target.value)}
                  placeholder="Match Name (e.g. Match 1)"
                  className="w-full bg-[#F5F5F0] border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#141414]"
                />
                <input
                  type="date"
                  value={newMatchDate}
                  onChange={(e) => setNewMatchDate(e.target.value)}
                  className="w-full bg-[#F5F5F0] border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#141414]"
                />
                <button className="w-full bg-[#141414] text-white font-bold py-2 rounded-xl text-sm hover:opacity-90 transition-all">
                  Create Match
                </button>
              </form>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-2">Select Match</label>
            {matches.map((match) => (
              <div key={match.id} className="group relative">
                <button
                  onClick={() => setSelectedMatchId(match.id)}
                  className={`w-full text-left p-4 rounded-2xl transition-all border ${
                    selectedMatchId === match.id 
                      ? "bg-[#141414] text-white border-[#141414] shadow-lg shadow-[#141414]/20" 
                      : "bg-white text-[#141414] border-[#141414]/5 hover:border-[#141414]/20"
                  }`}
                >
                  <div className="font-bold pr-8 flex items-center gap-2">
                    {match.name}
                    {match.isLocked && <Lock size={12} className="text-white/40" />}
                  </div>
                  <div className={`text-xs ${selectedMatchId === match.id ? "text-white/60" : "text-[#141414]/40"}`}>
                    {new Date(match.date).toLocaleDateString()}
                  </div>
                </button>
                {userRole === 'admin' && (
                  <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMatchLock(match);
                      }}
                      className={`p-1 rounded-md ${selectedMatchId === match.id ? "hover:bg-white/20 text-white" : "hover:bg-black/5 text-black/40"}`}
                      title={match.isLocked ? "Unlock Match" : "Lock Match"}
                    >
                      {match.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingMatchId(match.id);
                        setEditMatchName(match.name);
                        setEditMatchDate(match.date);
                      }}
                      className={`p-1 rounded-md ${selectedMatchId === match.id ? "hover:bg-white/20 text-white" : "hover:bg-black/5 text-black/40"}`}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setMatchToDelete(match.id);
                      }}
                      className={`p-1 rounded-md ${selectedMatchId === match.id ? "hover:bg-white/20 text-white" : "hover:bg-black/5 text-black/40"}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}

                {matchToDelete === match.id && (
                  <div className="absolute inset-0 z-10 bg-red-500 rounded-2xl flex flex-col items-center justify-center p-2 text-white text-center">
                    <p className="text-[10px] font-bold uppercase mb-2">Delete Match?</p>
                    <div className="flex gap-2">
                      <button onClick={() => deleteMatch(match.id)} className="bg-white text-red-500 px-3 py-1 rounded-lg text-[10px] font-bold">Yes</button>
                      <button onClick={() => setMatchToDelete(null)} className="bg-white/20 text-white px-3 py-1 rounded-lg text-[10px] font-bold">No</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Ranges for Selected Match */}
        <div className="lg:col-span-3">
          {editingMatchId ? (
            <div className="bg-white p-8 rounded-3xl border border-[#141414]/5 shadow-sm">
              <h3 className="text-2xl font-serif font-bold mb-6">Edit Match</h3>
              <div className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-2">Match Name</label>
                  <input
                    type="text"
                    value={editMatchName}
                    onChange={(e) => setEditMatchName(e.target.value)}
                    className="w-full bg-[#F5F5F0] border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#141414]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-2">Date</label>
                  <input
                    type="date"
                    value={editMatchDate}
                    onChange={(e) => setEditMatchDate(e.target.value)}
                    className="w-full bg-[#F5F5F0] border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#141414]"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={updateMatch}
                    className="flex-1 bg-[#141414] text-white font-bold py-3 rounded-xl hover:opacity-90 transition-all flex items-center justify-center gap-2"
                  >
                    <Check size={18} /> Save Changes
                  </button>
                  <button 
                    onClick={() => setEditingMatchId(null)}
                    className="flex-1 bg-[#F5F5F0] text-[#141414] font-bold py-3 rounded-xl hover:bg-[#141414]/5 transition-all flex items-center justify-center gap-2"
                  >
                    <X size={18} /> Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : !selectedMatchId ? (
            <div className="h-full flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-[#141414]/10 p-12 text-center">
              <Calendar className="text-[#141414]/10 mb-4" size={64} />
              <p className="text-[#141414]/40 font-medium max-w-xs">Select a match from the sidebar to manage its ranges and start scoring.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Add/Edit Range Section */}
              {userRole === 'admin' && (
                <div className="bg-white p-8 rounded-3xl border border-[#141414]/5 shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-serif font-bold">
                      {editingRangeId ? "Edit Range" : `Add Range to ${matches.find(m => m.id === selectedMatchId)?.name}`}
                    </h3>
                    <div className="px-4 py-2 bg-[#141414]/5 rounded-full text-xs font-bold uppercase tracking-widest">
                      {selectedTeams.length} / 3 Teams Selected (Min 2)
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
                    {teams.map((team) => {
                      const isAssignedElsewhere = ranges.some(r => r.id !== editingRangeId && r.teams.some(t => t.id === team.id));
                      return (
                        <button
                          key={team.id}
                          onClick={() => !isAssignedElsewhere && toggleTeamSelection(team.id)}
                          disabled={isAssignedElsewhere}
                          className={`p-4 rounded-2xl border transition-all text-left relative ${
                            selectedTeams.includes(team.id)
                              ? "bg-[#141414] text-white border-[#141414] shadow-md"
                              : isAssignedElsewhere
                              ? "bg-gray-100 text-gray-400 border-transparent cursor-not-allowed"
                              : "bg-[#F5F5F0] text-[#141414] border-transparent hover:border-[#141414]/20"
                          }`}
                        >
                          <div className="font-bold truncate">{team.name}</div>
                          <div className={`text-xs ${selectedTeams.includes(team.id) ? "text-white/60" : isAssignedElsewhere ? "text-gray-400" : "text-[#141414]/40"}`}>
                            {isAssignedElsewhere ? "Assigned elsewhere" : `${team.members.length} Members`}
                          </div>
                          {selectedTeams.includes(team.id) && (
                            <div className="absolute top-2 right-2 w-5 h-5 bg-white text-[#141414] rounded-full flex items-center justify-center text-[10px] font-bold">
                              {selectedTeams.indexOf(team.id) + 1}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-3">
                    {editingRangeId ? (
                      <>
                        <button
                          onClick={updateRange}
                          disabled={selectedTeams.length < 2 || selectedTeams.length > 3}
                          className="flex-1 bg-[#141414] text-white font-bold py-4 rounded-2xl disabled:opacity-20 disabled:cursor-not-allowed hover:opacity-90 transition-all flex items-center justify-center gap-2"
                        >
                          <Check size={20} /> Update Range
                        </button>
                        <button
                          onClick={() => {
                            setEditingRangeId(null);
                            setSelectedTeams([]);
                          }}
                          className="flex-1 bg-[#F5F5F0] text-[#141414] font-bold py-4 rounded-2xl hover:bg-[#141414]/5 transition-all flex items-center justify-center gap-2"
                        >
                          <X size={20} /> Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={addRange}
                        disabled={selectedTeams.length < 2 || selectedTeams.length > 3}
                        className="w-full bg-[#141414] text-white font-bold py-4 rounded-2xl disabled:opacity-20 disabled:cursor-not-allowed hover:opacity-90 transition-all flex items-center justify-center gap-2"
                      >
                        <Plus size={20} /> Create Range Session
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Ranges List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {ranges.map((range) => (
                  <div key={range.id} className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm hover:shadow-md transition-all relative group">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#141414] text-white rounded-xl flex items-center justify-center font-bold">
                          {range.range_number}
                        </div>
                        <h4 className="font-bold text-lg">Range {range.range_number}</h4>
                      </div>
                      <div className="flex gap-2">
                        {userRole === 'admin' && (
                          <>
                            <button 
                              onClick={() => startEditingRange(range)}
                              className="p-2 rounded-xl bg-[#F5F5F0] text-[#141414]/40 hover:text-[#141414] transition-all"
                              title="Edit Range Teams"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button 
                              onClick={() => setRangeToDelete(range.id)}
                              className="p-2 rounded-xl bg-[#F5F5F0] text-[#141414]/40 hover:text-red-500 transition-all"
                              title="Delete Range"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                        <button 
                          onClick={() => {
                            const match = matches.find(m => m.id === selectedMatchId);
                            if (match) {
                              onStartScoring(match, range);
                            } else {
                              console.error("Match not found for ID:", selectedMatchId);
                            }
                          }}
                          className="bg-[#141414] text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-all"
                        >
                          Score <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#141414]/40">Competing Teams</p>
                      {range.teams.map((team, idx) => (
                        <div key={team.id} className="flex items-center gap-3 p-3 bg-[#F5F5F0] rounded-xl">
                          <span className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-[10px] font-bold text-[#141414]/40">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-sm">{team.name}</span>
                        </div>
                      ))}
                    </div>

                    {rangeToDelete === range.id && (
                      <div className="absolute inset-0 z-20 bg-red-500/95 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center p-6 text-white text-center">
                        <Trash2 size={32} className="mb-4" />
                        <h4 className="text-xl font-bold mb-2">Delete Range {range.range_number}?</h4>
                        <p className="text-sm text-white/80 mb-6">This action cannot be undone.</p>
                        <div className="flex gap-4 w-full">
                          <button 
                            onClick={() => deleteRange(range.id)} 
                            className="flex-1 bg-white text-red-500 font-bold py-3 rounded-xl hover:bg-red-50 transition-all"
                          >
                            Delete
                          </button>
                          <button 
                            onClick={() => setRangeToDelete(null)} 
                            className="flex-1 bg-white/20 text-white font-bold py-3 rounded-xl hover:bg-white/30 transition-all"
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
          )}
        </div>
      </div>
    </div>
  );
}
