import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Ticket, Copy, Check, Clock, Flame } from "lucide-react";
import { toast } from "sonner";
import moment from "moment";
import "moment/locale/de";
moment.locale("de");

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const [userCoupons, profiles] = await Promise.all([
      base44.entities.UserCoupon.filter({ user_email: u.email }, "-created_date"),
      base44.entities.UserProfile.filter({ created_by: u.email }),
    ]);
    setCoupons(userCoupons);
    if (profiles.length > 0) setProfile(profiles[0]);
    setLoading(false);
  };

  const copyCode = (coupon) => {
    navigator.clipboard.writeText(coupon.code);
    setCopiedId(coupon.id);
    toast.success("Code kopiert!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeCoupons = coupons.filter(c => c.status === "active");
  const usedCoupons = coupons.filter(c => c.status !== "active");

  const streak = profile?.current_streak || 0;
  const milestones = [
    { days: 7, label: "5% Rabatt", reached: streak >= 7 },
    { days: 30, label: "10% Rabatt", reached: streak >= 30 },
    { days: 60, label: "15% Rabatt", reached: streak >= 60 },
    { days: 100, label: "20% Rabatt", reached: streak >= 100 },
  ];

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Belohnungen</p>
        <h1 className="text-2xl font-bold text-slate-800 mt-1">Gutscheine</h1>
      </div>

      {/* Milestone card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="w-4 h-4 text-orange-400" />
          <p className="text-sm font-bold text-slate-700">Streak-Meilensteine</p>
          <span className="ml-auto text-xs font-semibold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">
            {streak} Tage
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {milestones.map(m => (
            <div
              key={m.days}
              className={`rounded-xl p-2.5 text-center border transition-all ${
                m.reached
                  ? "bg-emerald-50 border-emerald-200"
                  : streak < m.days
                  ? "bg-slate-50 border-slate-100"
                  : "bg-amber-50 border-amber-100"
              }`}
            >
              <p className={`text-lg font-bold ${m.reached ? "text-emerald-500" : "text-slate-400"}`}>{m.days}d</p>
              <p className="text-[9px] font-semibold text-slate-400 mt-0.5">{m.label}</p>
              {m.reached && <Check className="w-3 h-3 text-emerald-500 mx-auto mt-1" strokeWidth={3} />}
            </div>
          ))}
        </div>
        {!milestones[0].reached && (
          <p className="text-xs text-center text-slate-400 mt-3">
            Noch {7 - Math.min(streak, 7)} Tage bis zum ersten Coupon!
          </p>
        )}
      </div>

      {/* Active coupons */}
      {activeCoupons.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Aktiv</p>
          <div className="space-y-3">
            {activeCoupons.map((coupon, i) => (
              <motion.div
                key={coupon.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
              >
                {/* Dashed border top stripe */}
                <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-teal-400" />
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                        <Ticket className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm">{coupon.title}</h3>
                        {coupon.expires_at && (
                          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            bis {moment(coupon.expires_at).format("D. MMM YYYY")}
                          </p>
                        )}
                      </div>
                    </div>
                    {coupon.discount_percent && (
                      <span className="text-2xl font-black text-emerald-500">
                        -{coupon.discount_percent}%
                      </span>
                    )}
                  </div>
                  {coupon.description && (
                    <p className="text-xs text-slate-500 mb-3">{coupon.description}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-slate-50 rounded-xl px-3 py-2.5 text-sm font-mono font-bold text-slate-700 tracking-wider text-center">
                      {coupon.code}
                    </code>
                    <button
                      onClick={() => copyCode(coupon)}
                      className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
                    >
                      {copiedId === coupon.id
                        ? <Check className="w-4 h-4 text-emerald-500" />
                        : <Copy className="w-4 h-4 text-slate-500" />
                      }
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {activeCoupons.length === 0 && usedCoupons.length === 0 && (
        <div className="text-center py-16 space-y-2">
          <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto">
            <Ticket className="w-8 h-8 text-slate-300" />
          </div>
          <p className="text-sm font-semibold text-slate-400">Noch keine Gutscheine</p>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xs mx-auto">
            Halte eine 7-Tage-Streak aufrecht, um deinen ersten Coupon zu erhalten.
          </p>
        </div>
      )}

      {usedCoupons.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">Eingelöst / Abgelaufen</p>
          <div className="space-y-2 opacity-50">
            {usedCoupons.map(c => (
              <div key={c.id} className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3">
                <Ticket className="w-4 h-4 text-slate-300" />
                <span className="text-sm text-slate-400 line-through flex-1">{c.title}</span>
                <span className="text-[10px] font-semibold bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full">{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}