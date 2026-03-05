import { useState, useEffect } from "react";
import { Trophy, User, Users, Target, BarChart3, ChevronRight, ChevronDown, Download } from "lucide-react";
import { MemberStats, TeamStats } from "../types";
import * as XLSX from "xlsx";

export default function Leaderboard() {
  const [memberStats, setMemberStats] = useState<MemberStats[]>([]);
  const [teamStats, setTeamStats] = useState<TeamStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"teams" | "members">("teams");

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [mRes, tRes] = await Promise.all([
        fetch("/api/stats/members"),
        fetch("/api/stats/teams")
      ]);
      const mData = await mRes.json();
      const tData = await tRes.json();
      setMemberStats(mData);
      setTeamStats(tData);
    } catch (err) {
      console.error("Failed to fetch stats", err);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();
    
    // Team Stats Sheet
    const teamData = teamStats
      .sort((a, b) => b.total_points - a.total_points)
      .map((t, idx) => ({
        Rank: idx + 1,
        Team: t.name,
        "Total Points": t.total_points || 0
      }));
    const teamWs = XLSX.utils.json_to_sheet(teamData);
    XLSX.utils.book_append_sheet(wb, teamWs, "Team Rankings");

    // Member Stats Sheet
    const memberData = memberStats
      .sort((a, b) => {
        const totalA = (a.total_k || 0) + 2*(a.total_kk || 0) + (a.total_kb || 0) + 2*(a.total_kkb || 0) + 2*(a.total_kkbb || 0);
        const totalB = (b.total_k || 0) + 2*(b.total_kk || 0) + (b.total_kb || 0) + 2*(b.total_kkb || 0) + 2*(b.total_kkbb || 0);
        return totalB - totalA;
      })
      .map((m, idx) => ({
        Rank: idx + 1,
        Player: m.name,
        Team: m.team_name,
        K: m.total_k || 0,
        KK: m.total_kk || 0,
        KB: m.total_kb || 0,
        KKB: m.total_kkb || 0,
        KKBB: m.total_kkbb || 0,
        "Total Hits": (m.total_k || 0) + 2*(m.total_kk || 0) + (m.total_kb || 0) + 2*(m.total_kkb || 0) + 2*(m.total_kkbb || 0)
      }));
    const memberWs = XLSX.utils.json_to_sheet(memberData);
    XLSX.utils.book_append_sheet(wb, memberWs, "Individual Stats");

    XLSX.writeFile(wb, "Khuru_Tournament_Standings.xlsx");
  };

  if (loading) return <div className="p-12 text-center font-serif italic">Calculating standings...</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-12">
        <p className="text-[#141414]/50 font-serif italic mb-2 uppercase tracking-widest text-xs">Standings</p>
        <h2 className="text-4xl font-serif font-bold tracking-tight">Tournament Leaderboard</h2>
      </header>

      {/* Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex gap-2 bg-white p-2 rounded-2xl border border-[#141414]/5 w-fit">
          <button
            onClick={() => setActiveTab("teams")}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
              activeTab === "teams" 
                ? "bg-[#141414] text-white shadow-md shadow-[#141414]/20" 
                : "text-[#141414]/40 hover:text-[#141414]"
            }`}
          >
            Team Rankings
          </button>
          <button
            onClick={() => setActiveTab("members")}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
              activeTab === "members" 
                ? "bg-[#141414] text-white shadow-md shadow-[#141414]/20" 
                : "text-[#141414]/40 hover:text-[#141414]"
            }`}
          >
            Individual Stats
          </button>
        </div>

        <button
          onClick={exportToExcel}
          className="flex items-center gap-2 px-6 py-3 bg-white border border-[#141414]/10 rounded-2xl text-sm font-bold hover:bg-[#141414]/5 transition-all"
        >
          <Download size={18} /> Export to Excel
        </button>
      </div>

      {activeTab === "teams" ? (
        <div className="space-y-4">
          {teamStats.sort((a, b) => b.total_points - a.total_points).map((team, idx) => (
            <div key={team.id} className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
              <div className="flex items-center gap-6">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-serif font-bold text-xl ${
                  idx === 0 ? "bg-yellow-100 text-yellow-700" : 
                  idx === 1 ? "bg-slate-100 text-slate-700" : 
                  idx === 2 ? "bg-orange-100 text-orange-700" : "bg-[#F5F5F0] text-[#141414]/40"
                }`}>
                  {idx + 1}
                </div>
                <div>
                  <h4 className="text-xl font-bold">{team.name}</h4>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#141414]/40">Competing Team</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-serif font-bold">{team.total_points || 0}</div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Total Points</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#141414]/[0.02] border-b border-[#141414]/5">
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">Rank</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">Player</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">Team</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">K</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">KK</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">KB</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">KKB</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">KKBB</th>
                  <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/40">Total Hits</th>
                </tr>
              </thead>
              <tbody>
                {memberStats
                  .sort((a, b) => {
                    const totalA = (a.total_k || 0) + 2*(a.total_kk || 0) + (a.total_kb || 0) + 2*(a.total_kkb || 0) + 2*(a.total_kkbb || 0);
                    const totalB = (b.total_k || 0) + 2*(b.total_kk || 0) + (b.total_kb || 0) + 2*(b.total_kkb || 0) + 2*(b.total_kkbb || 0);
                    return totalB - totalA;
                  })
                  .map((member, idx) => {
                    const total = (member.total_k || 0) + 2*(member.total_kk || 0) + (member.total_kb || 0) + 2*(member.total_kkb || 0) + 2*(member.total_kkbb || 0);
                    return (
                      <tr key={member.id} className="border-b border-[#141414]/5 hover:bg-[#141414]/[0.01] transition-all">
                        <td className="p-6 font-serif font-bold italic text-[#141414]/40">{idx + 1}</td>
                        <td className="p-6 font-bold">{member.name}</td>
                        <td className="p-6 text-sm text-[#141414]/60">{member.team_name}</td>
                        <td className="p-6 font-mono text-sm">{member.total_k || 0}</td>
                        <td className="p-6 font-mono text-sm">{member.total_kk || 0}</td>
                        <td className="p-6 font-mono text-sm">{member.total_kb || 0}</td>
                        <td className="p-6 font-mono text-sm">{member.total_kkb || 0}</td>
                        <td className="p-6 font-mono text-sm">{member.total_kkbb || 0}</td>
                        <td className="p-6">
                          <span className="bg-[#141414] text-white px-3 py-1 rounded-full text-xs font-bold">
                            {total}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
