import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ChallengeCard from "@/components/challenges/ChallengeCard";
import CompletionModal from "@/components/challenges/CompletionModal";
import moment from "moment";
import { Calendar, Dumbbell, BookOpen, Brain, Briefcase, Users } from "lucide-react";

const categories = [
  { id: "all", label: "Alle" },
  { id: "fitness", label: "Fitness" },
  { id: "lernen", label: "Lernen" },
  { id: "achtsamkeit", label: "Achtsamkeit" },
  { id: "produktivitaet", label: "Produktivität" },
  { id: "soziales", label: "Soziales" },
];

export default function Challenges() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [completionTarget, setCompletionTarget] = useState(null);
  const [completing, setCompleting] = useState(false);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);
    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const chs = await base44.entities.DailyChallenge.filter({ user_email: u.email }, "-created_date", 50);
    setChallenges(chs);
    setLoading(false);
  };

  const todayChallenges = challenges.filter(c => c.date === today);
  const pastChallenges = challenges.filter(c => c.date !== today);

  const filtered = filter === "all" ? todayChallenges : todayChallenges.filter(c => c.category === filter);

  const handleComplete = async (note) => {
    if (!completionTarget || !profile) return;
    setCompleting(true);

    const ch = completionTarget;
    await base44.entities.DailyChallenge.update(ch.id, {
      status: "completed",
      completed_at: new Date().toISOString(),
      note: note || "",
    });

    const newStreak = (profile.last_completed_date === today)
      ? profile.current_streak
      : (profile.current_streak || 0) + 1;

    await base44.entities.UserProfile.update(profile.id, {
      coin_balance: (profile.coin_balance || 0) + ch.coin_reward,
      total_xp: (profile.total_xp || 0) + ch.xp_reward,
      current_streak: newStreak,
      best_streak: Math.max(newStreak, profile.best_streak || 0),
      last_completed_date: today,
    });

    await base44.entities.Transaction.create({
      user_email: user.email,
      type: "earn",
      amount: ch.coin_reward,
      reason: `Challenge: ${ch.title}`,
      related_id: ch.id,
    });

    setProfile(prev => ({
      ...prev,
      coin_balance: (prev.coin_balance || 0) + ch.coin_reward,
      current_streak: newStreak,
    }));
    setChallenges(prev => prev.map(c => c.id === ch.id ? { ...c, status: "completed" } : c));
    setCompleting(false);
    setCompletionTarget(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Challenges</h1>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setFilter(cat.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              filter === cat.id
                ? "bg-indigo-500 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Today's */}
      <div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Heute
        </h2>
        <div className="space-y-3">
          {filtered.map(ch => (
            <ChallengeCard
              key={ch.id}
              challenge={ch}
              onComplete={() => setCompletionTarget(ch)}
            />
          ))}
          {filtered.length === 0 && (
            <p className="text-center py-8 text-slate-400 text-sm">Keine Challenges in dieser Kategorie.</p>
          )}
        </div>
      </div>

      {/* Past */}
      {pastChallenges.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Vergangene</h2>
          <div className="space-y-2">
            {pastChallenges.slice(0, 10).map(ch => (
              <ChallengeCard key={ch.id} challenge={ch} compact />
            ))}
          </div>
        </div>
      )}

      <CompletionModal
        open={!!completionTarget}
        onClose={() => setCompletionTarget(null)}
        challenge={completionTarget}
        onConfirm={handleComplete}
        loading={completing}
      />
    </div>
  );
}