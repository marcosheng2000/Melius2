import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Coins, ArrowUpRight, ArrowDownRight, RefreshCw, Film } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import moment from "moment";
import { toast } from "sonner";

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
    // Simulate rewarded ad
    await new Promise(r => setTimeout(r, 2000));
    const u = await base44.auth.me();
    const bonus = 5;
    await base44.entities.UserProfile.update(profile.id, {
      coin_balance: (profile.coin_balance || 0) + bonus,
    });
    await base44.entities.Transaction.create({
      user_email: u.email,
      type: "earn",
      amount: bonus,
      reason: "Werbung angesehen",
    });
    setProfile(prev => ({ ...prev, coin_balance: (prev.coin_balance || 0) + bonus }));
    setTransactions(prev => [{ type: "earn", amount: bonus, reason: "Werbung angesehen", created_date: new Date().toISOString() }, ...prev]);
    toast.success(`+${bonus} Coins erhalten!`);
    setWatchingAd(false);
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
      {/* Balance Card */}
      <div className="bg-gradient-to-r from-amber-400 to-orange-400 rounded-2xl p-6 text-white">
        <p className="text-sm opacity-80">Dein Guthaben</p>
        <div className="flex items-center gap-3 mt-2">
          <Coins className="w-8 h-8" />
          <span className="text-4xl font-bold">{profile?.coin_balance || 0}</span>
          <span className="text-lg opacity-80">Coins</span>
        </div>
      </div>

      {/* Rewarded Ad */}
      <Button
        variant="outline"
        className="w-full rounded-xl py-5 border-dashed border-2"
        onClick={handleWatchAd}
        disabled={watchingAd}
      >
        <Film className={`w-5 h-5 mr-2 ${watchingAd ? "animate-pulse" : ""}`} />
        {watchingAd ? "Werbung wird geladen..." : "Werbung ansehen → +5 Coins"}
      </Button>

      {/* Transactions */}
      <div>
        <h2 className="font-semibold text-slate-800 mb-3">Transaktionen</h2>
        <div className="space-y-2">
          {transactions.map((tx, i) => (
            <motion.div
              key={tx.id || i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                tx.type === "earn" ? "bg-emerald-50" : tx.type === "spend" ? "bg-red-50" : "bg-slate-50"
              }`}>
                {tx.type === "earn" ? (
                  <ArrowDownRight className="w-4 h-4 text-emerald-500" />
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-red-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">{tx.reason}</p>
                <p className="text-xs text-slate-400">{moment(tx.created_date).fromNow()}</p>
              </div>
              <span className={`font-bold text-sm ${tx.amount > 0 ? "text-emerald-600" : "text-red-500"}`}>
                {tx.amount > 0 ? "+" : ""}{tx.amount}
              </span>
            </motion.div>
          ))}
          {transactions.length === 0 && (
            <p className="text-center py-8 text-slate-400 text-sm">Noch keine Transaktionen.</p>
          )}
        </div>
      </div>
    </div>
  );
}