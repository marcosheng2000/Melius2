import React from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from "recharts";
import { Star, Flame, Trophy, Zap } from "lucide-react";

export default function ComparisonCharts({ myProfile, friendProfile, friendName }) {
  // Stats comparison data
  const stats = [
    { name: "Level", me: myProfile?.level || 1, friend: friendProfile?.level || 1, icon: Star, color: "#a78bfa" },
    { name: "Streak", me: myProfile?.current_streak || 0, friend: friendProfile?.current_streak || 0, icon: Flame, color: "#fb923c" },
    { name: "Best", me: myProfile?.best_streak || 0, friend: friendProfile?.best_streak || 0, icon: Trophy, color: "#fbbf24" },
  ];

  const barData = [
    { name: "Du", Level: myProfile?.level || 1, Streak: myProfile?.current_streak || 0, Best: myProfile?.best_streak || 0 },
    { name: friendName?.split(" ")[0] || "Freund", Level: friendProfile?.level || 1, Streak: friendProfile?.current_streak || 0, Best: friendProfile?.best_streak || 0 },
  ];

  const xpData = [
    { name: "XP Total", me: myProfile?.total_xp || 0, friend: friendProfile?.total_xp || 0 },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Vergleich</p>
        
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2">
          {stats.map(({ name, me, friend, icon: Icon, color }) => {
            const iWin = me > friend;
            return (
              <div key={name} className="bg-background rounded-xl p-2.5">
                <div className="flex items-center gap-1.5 mb-2">
                  <Icon className="w-3.5 h-3.5" style={{ color }} />
                  <span className="text-[10px] font-bold text-muted-foreground">{name}</span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className={iWin ? "text-violet-300" : "text-muted-foreground"}>{me}</span>
                    <span className={!iWin ? "text-amber-300" : "text-muted-foreground"}>{friend}</span>
                  </div>
                  <div className="flex gap-0.5 h-1.5">
                    <div className="flex-1 bg-white/10 rounded-full overflow-hidden flex justify-end">
                      <div className={`h-full rounded-full transition-all ${iWin ? "bg-violet-500" : "bg-white/20"}`}
                        style={{ width: `${Math.min(100, (me / Math.max(me, friend || 1)) * 100)}%` }} />
                    </div>
                    <div className="flex-1 bg-white/10 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${!iWin ? "bg-amber-500" : "bg-white/20"}`}
                        style={{ width: `${Math.min(100, (friend / Math.max(me, friend || 1)) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-background rounded-xl p-3">
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Übersicht</p>
        <ResponsiveContainer width="100%" height={150}>
          <BarChart data={barData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
            <Tooltip 
              contentStyle={{ background: "#1a1f35", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8 }}
              labelStyle={{ color: "#e2e8f0" }}
              cursor={{ fill: "rgba(139,92,246,0.1)" }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Level" fill="#a78bfa" radius={[4,4,0,0]} />
            <Bar dataKey="Streak" fill="#fb923c" radius={[4,4,0,0]} />
            <Bar dataKey="Best" fill="#fbbf24" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* XP Comparison */}
      <div className="bg-background rounded-xl p-3">
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Gesamt XP</p>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-violet-300">{(myProfile?.total_xp || 0).toLocaleString()}</span>
            <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-violet-500 transition-all"
                style={{ width: `${Math.min(100, ((myProfile?.total_xp || 0) / Math.max(myProfile?.total_xp || 1, friendProfile?.total_xp || 1)) * 100)}%` }} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-amber-300">{(friendProfile?.total_xp || 0).toLocaleString()}</span>
            <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${Math.min(100, ((friendProfile?.total_xp || 0) / Math.max(myProfile?.total_xp || 1, friendProfile?.total_xp || 1)) * 100)}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}