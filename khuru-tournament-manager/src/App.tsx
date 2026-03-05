import React, { useState, useEffect } from "react";
import { 
  Trophy, 
  Users, 
  Calendar, 
  Target, 
  BarChart3, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ArrowLeft,
  Save,
  LogOut,
  ShieldCheck
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import TeamManagement from "./components/TeamManagement";
import MatchManagement from "./components/MatchManagement";
import ScoringInterface from "./components/ScoringInterface";
import Leaderboard from "./components/Leaderboard";
import UserManagement from "./components/UserManagement";
import Login from "./components/Login";
import { Match, Range, User } from "./types";

type View = "dashboard" | "teams" | "matches" | "scoring" | "leaderboard" | "users";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [selectedRange, setSelectedRange] = useState<Range | null>(null);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("khuru_user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (u: User) => {
    setUser(u);
    localStorage.setItem("khuru_user", JSON.stringify(u));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("khuru_user");
    setView("dashboard");
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const handleStartScoring = (match: Match, range: Range) => {
    setSelectedMatch(match);
    setSelectedRange(range);
    setView("scoring");
  };

  const handleBackToMatches = () => {
    setView("matches");
    setSelectedRange(null);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans">
      {/* Sidebar / Navigation */}
      <nav className="fixed left-0 top-0 h-full w-64 bg-white border-r border-[#141414]/10 p-6 z-50 hidden md:block">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-[#141414] rounded-lg flex items-center justify-center">
            <Target className="text-white w-6 h-6" />
          </div>
          <h1 className="font-serif italic text-xl font-bold">Khuru Pro</h1>
        </div>

        <div className="space-y-2">
          <NavButton 
            active={view === "dashboard"} 
            onClick={() => setView("dashboard")}
            icon={<Trophy size={20} />}
            label="Dashboard"
          />
          {user.role === 'admin' && (
            <NavButton 
              active={view === "teams"} 
              onClick={() => setView("teams")}
              icon={<Users size={20} />}
              label="Teams"
            />
          )}
          <NavButton 
            active={view === "matches" || view === "scoring"} 
            onClick={() => setView("matches")}
            icon={<Calendar size={20} />}
            label="Matches"
          />
          <NavButton 
            active={view === "leaderboard"} 
            onClick={() => setView("leaderboard")}
            icon={<BarChart3 size={20} />}
            label="Leaderboard"
          />
          {user.role === 'admin' && (
            <NavButton 
              active={view === "users"} 
              onClick={() => setView("users")}
              icon={<ShieldCheck size={20} />}
              label="Users"
            />
          )}
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-all font-medium"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-[#141414]/10 flex justify-around p-4 z-50">
        <button onClick={() => setView("dashboard")} className={view === "dashboard" ? "text-[#141414]" : "text-[#141414]/40"}>
          <Trophy size={24} />
        </button>
        {user.role === 'admin' && (
          <button onClick={() => setView("teams")} className={view === "teams" ? "text-[#141414]" : "text-[#141414]/40"}>
            <Users size={24} />
          </button>
        )}
        <button onClick={() => setView("matches")} className={view === "matches" ? "text-[#141414]" : "text-[#141414]/40"}>
          <Calendar size={24} />
        </button>
        <button onClick={() => setView("leaderboard")} className={view === "leaderboard" ? "text-[#141414]" : "text-[#141414]/40"}>
          <BarChart3 size={24} />
        </button>
        <button onClick={handleLogout} className="text-red-500">
          <LogOut size={24} />
        </button>
      </div>

      {/* Main Content */}
      <main className="md:ml-64 p-6 md:p-12 pb-24 md:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {view === "dashboard" && <Dashboard setView={setView} userRole={user.role} />}
            {view === "teams" && user.role === 'admin' && <TeamManagement />}
            {view === "matches" && <MatchManagement onStartScoring={handleStartScoring} userRole={user.role} />}
            {view === "scoring" && selectedRange && selectedMatch && (
              <ScoringInterface 
                match={selectedMatch} 
                range={selectedRange} 
                onBack={handleBackToMatches} 
              />
            )}
            {view === "leaderboard" && <Leaderboard />}
            {view === "users" && user.role === 'admin' && <UserManagement />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active 
          ? "bg-[#141414] text-white shadow-lg shadow-[#141414]/20" 
          : "text-[#141414]/60 hover:bg-[#141414]/5 hover:text-[#141414]"
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

function Dashboard({ setView, userRole }: { setView: (v: View) => void, userRole: string }) {
  return (
    <div className="max-w-4xl mx-auto">
      <header className="mb-12">
        <p className="text-[#141414]/50 font-serif italic mb-2 uppercase tracking-widest text-xs">Overview</p>
        <h2 className="text-4xl md:text-6xl font-serif font-bold tracking-tight">Tournament Central</h2>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {userRole === 'admin' && (
          <DashboardCard 
            title="Manage Teams" 
            description="Add teams and register members for the tournament."
            icon={<Users className="w-8 h-8" />}
            onClick={() => setView("teams")}
            color="bg-emerald-50 text-emerald-700"
          />
        )}
        {userRole === 'admin' && (
          <DashboardCard 
            title="Matches & Ranges" 
            description="Create matches and assign teams to specific ranges."
            icon={<Calendar className="w-8 h-8" />}
            onClick={() => setView("matches")}
            color="bg-blue-50 text-blue-700"
          />
        )}
        <DashboardCard 
          title="Live Leaderboard" 
          description="Track individual and team performances in real-time."
          icon={<BarChart3 className="w-8 h-8" />}
          onClick={() => setView("leaderboard")}
          color="bg-purple-50 text-purple-700"
        />
        <DashboardCard 
          title={userRole === 'admin' ? "Quick Scoring" : "Record Scores"} 
          description={userRole === 'admin' ? "Jump straight into recording scores for an active match." : "Enter hits for players in your assigned range."}
          icon={<Target className="w-8 h-8" />}
          onClick={() => setView("matches")}
          color="bg-orange-50 text-orange-700"
        />
        {userRole === 'admin' && (
          <DashboardCard 
            title="System Users" 
            description="Manage system access and roles for admins and pointers."
            icon={<ShieldCheck className="w-8 h-8" />}
            onClick={() => setView("users")}
            color="bg-indigo-50 text-indigo-700"
          />
        )}
      </div>

      <div className="mt-12 p-8 bg-white rounded-3xl border border-[#141414]/5 shadow-sm">
        <h3 className="font-serif text-2xl font-bold mb-4">About the Scoring</h3>
        <p className="text-[#141414]/70 leading-relaxed mb-6 font-medium">
          Player hits are categorised as below
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { id: "k", label: "Karey" },
            { id: "kk", label: "Dobji" },
            { id: "kb", label: "Bullseye" },
            { id: "kkb", label: "Dobji with 1 bullseye" },
            { id: "kkbb", label: "Bullseye Dobji" },
          ].map(cat => (
            <div key={cat.id} className="p-4 bg-[#F5F5F0] rounded-2xl border border-[#141414]/5 flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center font-mono font-bold text-[#141414] shadow-sm border border-[#141414]/5">
                {cat.id.toUpperCase()}
              </div>
              <span className="font-bold text-sm text-[#141414]/80">{cat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ title, description, icon, onClick, color }: any) {
  return (
    <button 
      onClick={onClick}
      className="group bg-white p-8 rounded-3xl border border-[#141414]/5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left flex flex-col h-full"
    >
      <div className={`w-14 h-14 ${color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-2">{title}</h3>
      <p className="text-[#141414]/50 text-sm leading-relaxed mb-6 flex-grow">{description}</p>
      <div className="flex items-center gap-2 text-sm font-bold group-hover:gap-4 transition-all">
        Open <ChevronRight size={16} />
      </div>
    </button>
  );
}
