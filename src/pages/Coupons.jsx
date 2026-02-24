import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Ticket, Copy, Check, Clock, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { toast } from "sonner";
import moment from "moment";

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const userCoupons = await base44.entities.UserCoupon.filter({ user_email: u.email }, "-created_date");
    setCoupons(userCoupons);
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeCoupons = coupons.filter(c => c.status === "active");
  const usedCoupons = coupons.filter(c => c.status !== "active");

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Gutscheine</h1>
        <p className="text-slate-500 text-sm mt-1">Verdiene Coupons durch Streak-Meilensteine</p>
      </div>

      {/* Milestones */}
      <div className="bg-gradient-to-r from-violet-50 to-indigo-50 rounded-2xl p-4 border border-violet-100">
        <h3 className="text-sm font-semibold text-violet-700 mb-2">Nächste Meilensteine</h3>
        <div className="flex gap-3">
          {[{ days: 7, reward: "5%" }, { days: 30, reward: "10%" }, { days: 60, reward: "15%" }].map(m => (
            <div key={m.days} className="flex-1 bg-white rounded-xl p-3 text-center border border-violet-50">
              <p className="text-lg font-bold text-violet-600">{m.days}d</p>
              <p className="text-xs text-slate-500">{m.reward} Rabatt</p>
            </div>
          ))}
        </div>
      </div>

      {/* Active coupons */}
      {activeCoupons.length > 0 && (
        <div>
          <h2 className="font-semibold text-slate-800 mb-3">Aktive Gutscheine</h2>
          <div className="space-y-3">
            {activeCoupons.map((coupon, i) => (
              <motion.div
                key={coupon.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white rounded-2xl border border-slate-100 p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                      <Ticket className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800">{coupon.title}</h3>
                      <p className="text-sm text-slate-500 mt-1">{coupon.description}</p>
                      {coupon.expires_at && (
                        <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Gültig bis {moment(coupon.expires_at).format("DD.MM.YYYY")}
                        </p>
                      )}
                    </div>
                  </div>
                  {coupon.discount_percent && (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0">
                      -{coupon.discount_percent}%
                    </Badge>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <code className="flex-1 bg-slate-50 rounded-lg px-3 py-2 text-sm font-mono text-slate-700">
                    {coupon.code}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg"
                    onClick={() => copyCode(coupon)}
                  >
                    {copiedId === coupon.id ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {activeCoupons.length === 0 && usedCoupons.length === 0 && (
        <div className="text-center py-16">
          <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Noch keine Gutscheine.</p>
          <p className="text-sm text-slate-400 mt-1">Halte deine Streak für Meilenstein-Coupons!</p>
        </div>
      )}

      {usedCoupons.length > 0 && (
        <div>
          <h2 className="font-semibold text-slate-500 mb-3 text-sm">Eingelöst / Abgelaufen</h2>
          <div className="space-y-2 opacity-60">
            {usedCoupons.map(c => (
              <div key={c.id} className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3">
                <Ticket className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-500 line-through">{c.title}</span>
                <Badge variant="secondary" className="ml-auto text-xs">{c.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}