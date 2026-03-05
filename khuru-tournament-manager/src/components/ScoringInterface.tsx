import React, { useState, useEffect } from "react";
import { ArrowLeft, Save, Plus, Minus, User, Users, Target, Lock } from "lucide-react";
import { Match, Range, Team, IndividualScore, TeamPerformance, Member } from "../types";

interface ScoringInterfaceProps {
  match: Match;
  range: Range;
  onBack: () => void;
}

export default function ScoringInterface({ match, range, onBack }: ScoringInterfaceProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string | number | undefined>(range.teams?.[0]?.id);
  const [individualScores, setIndividualScores] = useState<IndividualScore[]>([]);
  const [teamPerformances, setTeamPerformances] = useState<TeamPerformance[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedTeam = range.teams?.find(t => t.id === selectedTeamId);

  useEffect(() => {
    if (range?.id) {
      fetchScores();
    }
  }, [range?.id]);

  const fetchScores = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ranges/${range.id}/scores`);
      const data = await res.json();
      setIndividualScores(data.individual || []);
      setTeamPerformances(data.team || []);
    } catch (err) {
      console.error("Failed to fetch scores", err);
    } finally {
      setLoading(false);
    }
  };

  const getMemberScore = (memberId: string | number) => {
    return individualScores.find(s => s.member_id === memberId) || {
      k: 0, kk: 0, kb: 0, kkb: 0, kkbb: 0
    };
  };

  const updateIndividualScore = async (memberId: string | number, category: keyof Omit<IndividualScore, 'id' | 'range_id' | 'member_id'>, delta: number) => {
    if (match.isLocked) return;
    const current = getMemberScore(memberId);
    const newValue = Math.max(0, (current as any)[category] + delta);
    
    const updatedScore = {
      ...current,
      [category]: newValue,
      range_id: range.id,
      member_id: memberId
    };

    // Optimistic update
    setIndividualScores(prev => {
      const index = prev.findIndex(s => s.member_id === memberId);
      if (index >= 0) {
        const next = [...prev];
        next[index] = { ...next[index], ...updatedScore } as IndividualScore;
        return next;
      }
      return [...prev, updatedScore as IndividualScore];
    });

    // Save to server
    try {
      await fetch("/api/scores/individual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedScore),
      });
    } catch (err) {
      console.error("Failed to save individual score", err);
    }
  };

  const getTeamPerformance = (teamId: string | number) => {
    return teamPerformances.find(tp => tp.team_id === teamId) || { total_score: 0 };
  };

  const updateTeamScore = async (teamId: string | number, delta: number) => {
    if (match.isLocked) return;
    const current = getTeamPerformance(teamId);
    const newValue = Math.max(0, current.total_score + delta);

    const updatedPerf = {
      range_id: range.id,
      team_id: teamId,
      total_score: newValue
    };

    // Optimistic update
    setTeamPerformances(prev => {
      const index = prev.findIndex(tp => tp.team_id === teamId);
      if (index >= 0) {
        const next = [...prev];
        next[index] = { ...next[index], ...updatedPerf } as TeamPerformance;
        return next;
      }
      return [...prev, updatedPerf as TeamPerformance];
    });

    // Save to server
    try {
      await fetch("/api/scores/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPerf),
      });
    } catch (err) {
      console.error("Failed to save team score", err);
    }
  };

  if (!match || !range) return <div className="p-12 text-center font-serif italic">Invalid match or range data.</div>;
  if (loading) return <div className="p-12 text-center font-serif italic">Loading range data...</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-[#141414]/60 hover:text-[#141414] transition-all font-bold"
        >
          <ArrowLeft size={20} /> Back to Matches
        </button>
        <div className="text-right">
          <div className="flex items-center justify-end gap-2">
            {match.isLocked && <Lock size={16} className="text-red-500" />}
            <h2 className="text-3xl font-serif font-bold">{match.name}</h2>
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#141414]/40">
            Range {range.range_number} {match.isLocked && "(LOCKED)"}
          </p>
        </div>
      </div>

      {/* Team Selection Tabs */}
      <div className="flex gap-4 mb-8">
        {range.teams?.map((team) => (
          <button
            key={team.id}
            onClick={() => setSelectedTeamId(team.id)}
            className={`flex-1 p-4 rounded-2xl border transition-all text-left ${
              selectedTeamId === team.id
                ? "bg-[#141414] text-white border-[#141414] shadow-lg"
                : "bg-white text-[#141414] border-[#141414]/5 hover:border-[#141414]/20"
            }`}
          >
            <div className="text-xs font-bold uppercase tracking-widest opacity-50 mb-1">Team</div>
            <div className="font-bold text-lg truncate">{team.name}</div>
            <div className="mt-2 text-xl font-mono font-bold">
              {getTeamPerformance(team.id).total_score} pts
            </div>
          </button>
        ))}
      </div>

      {selectedTeamId ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Team Score Control */}
          <div className="lg:col-span-1">
            <div className="bg-white p-8 rounded-3xl border border-[#141414]/5 shadow-sm sticky top-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-[#141414] text-white rounded-xl flex items-center justify-center">
                  <Users size={20} />
                </div>
                <h3 className="text-xl font-bold">Team Performance</h3>
              </div>
              
              <div className="text-center py-8 bg-[#F5F5F0] rounded-2xl mb-6">
                <div className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 mb-2">Total Team Score</div>
                <div className="text-6xl font-serif font-bold">{getTeamPerformance(selectedTeamId).total_score}</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => updateTeamScore(selectedTeamId, 1)}
                  disabled={match.isLocked}
                  className="bg-[#141414] text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                >
                  <Plus size={20} /> Add Point
                </button>
                <button 
                  onClick={() => updateTeamScore(selectedTeamId, -1)}
                  disabled={match.isLocked}
                  className="bg-white border border-[#141414]/10 text-[#141414] py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                >
                  <Minus size={20} /> Subtract
                </button>
              </div>
            </div>
          </div>

          {/* Individual Scores */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <User size={20} /> Player Hits
              </h3>
              <span className="text-xs font-bold text-[#141414]/40 uppercase tracking-widest">Hits per category</span>
            </div>

            {!selectedTeam?.members || selectedTeam.members.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-dashed border-[#141414]/10 text-center">
                <p className="text-[#141414]/40 font-medium">No members registered for this team.</p>
              </div>
            ) : (
              selectedTeam.members.map((member) => (
                <div key={member.id} className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="font-bold text-lg">{member.name}</h4>
                    <div className="px-3 py-1 bg-[#F5F5F0] rounded-full text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">
                      Total Hits: {(() => {
                        const s = getMemberScore(member.id);
                        return (s.k || 0) + 2*(s.kk || 0) + (s.kb || 0) + 2*(s.kkb || 0) + 2*(s.kkbb || 0);
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    {(['k', 'kk', 'kb', 'kkb', 'kkbb'] as const).map((cat) => (
                      <div key={cat} className="flex flex-col items-center">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 mb-2">{cat}</div>
                        <div className="flex items-center gap-2 w-full">
                          <button 
                            onClick={() => updateIndividualScore(member.id, cat, -1)}
                            disabled={match.isLocked}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#F5F5F0] text-[#141414]/40 hover:text-red-500 transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                          >
                            <Minus size={14} />
                          </button>
                          <div className="flex-grow text-center font-mono font-bold text-xl">
                            {(getMemberScore(member.id) as any)[cat]}
                          </div>
                          <button 
                            onClick={() => updateIndividualScore(member.id, cat, 1)}
                            disabled={match.isLocked}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#141414] text-white hover:opacity-80 transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 rounded-3xl border border-dashed border-[#141414]/10 text-center">
          <p className="text-[#141414]/40 font-medium">Please select a team to start scoring.</p>
        </div>
      )}
    </div>
  );
}
