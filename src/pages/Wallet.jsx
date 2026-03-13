import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Coins, ArrowDownLeft, ArrowUpRight, Film } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import { toast } from "sonner";
moment.locale("de");

export default function Wallet() {
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [watchingAd, setWatchingAd] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const [profiles, txns] = await Promise.all([
      base44.entities.UserProfile.filter({ created_by: u.email }),
      base44.entities.Transaction.filter({ user_email: u.email }, "-created_date", 50),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setTransactions(txns);
    setLoading(false);
  };

  const handleWatchAd = async () => {
    setWatchingAd(true);
    await new Promise(r => setTimeout(r, 2000));
    const u = await base44.auth.me();
    const bonus = 5;
    await base44.entities.UserProfile.update(profile.id, { coin_balance: (profile.coin_balance || 0) + bonus });
    await base44.entities.Transaction.create({ user_email: u.email, type: "earn", amount: bonus, reason: "Werbung angesehen 📺" });
    setProfile(p => ({ ...p, coin_balance: (p.coin_balance || 0) + bonus }));
    setTransactions(prev => [{ type: "earn", amount: bonus, reason: "Werbung angesehen 📺", created_date: new Date().toISOString() }, ...prev]);
    toast.success("+5 Coins erhalten!");
    setWatchingAd(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Dein Guthaben</p>
        <h1 className="text-2xl font-bold text-slate-800 mt-1">Wallet</h1>
      </div>

      {/* Balance hero */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 rounded-3xl p-6 shadow-lg shadow-amber-100 overflow-hidden relative"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-16 translate-x-16" />
        <p className="text-white/80 text-sm font-medium">Gesamtguthaben</p>
        <div className="flex items-end gap-2 mt-1">
          <span className="text-5xl font-bold text-white tabular-nums">{(profile?.coin_balance || 0).toLocaleString()}</span>
          <span className="text-white/70 text-lg mb-1">Coins</span>
        </div>
        <Coins className="absolute bottom-4 right-4 w-20 h-20 text-white/10" />
      </motion.div>

      {/* Watch ad */}
      <button
        onClick={handleWatchAd}
        disabled={watchingAd}
        className="w-full flex items-center justify-between bg-white border border-dashed border-slate-200 rounded-2xl px-4 py-3.5 hover:bg-slate-50 transition-colors disabled:opacity-60 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <Film className={`w-5 h-5 text-slate-500 ${watchingAd ? "animate-pulse" : ""}`} />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-slate-700">{watchingAd ? "Wird geladen..." : "Werbung ansehen"}</p>
            <p className="text-xs text-slate-400">+5 Coins als Belohnung</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1.5 rounded-full">
          <Coins className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-xs font-bold text-amber-600">+5</span>
        </div>
      </button>

      {/* Transaction list */}
      <div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Transaktionen</p>
        <div className="space-y-2">
          {transactions.map((tx, i) => (
            <motion.div
              key={tx.id || i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.025 }}
              className="bg-white rounded-2xl border border-slate-100 p-3.5 flex items-center gap-3 shadow-sm"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                tx.amount > 0 ? "bg-emerald-50" : "bg-red-50"
              }`}>
                {tx.amount > 0
                  ? <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                  : <ArrowUpRight className="w-4 h-4 text-red-400" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">{tx.reason}</p>
                <p className="text-xs text-slate-400 mt-0.5">{moment(tx.created_date).fromNow()}</p>
              </div>
              <span className={`text-sm font-bold tabular-nums ${tx.amount > 0 ? "text-emerald-600" : "text-red-400"}`}>
                {tx.amount > 0 ? "+" : ""}{tx.amount}
              </span>
            </motion.div>
          ))}
          {transactions.length === 0 && (
            <div className="text-center py-12">
              <Coins className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-sm text-slate-400">Noch keine Transaktionen.</p>
              <p className="text-xs text-slate-300 mt-1">Schließe Challenges ab, um Coins zu verdienen.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}