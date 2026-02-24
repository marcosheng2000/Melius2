import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Settings, Coins, Ticket, Package, Crown, LogOut, ChevronRight, Shield, Edit2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);
    const [profiles, ords, inv] = await Promise.all([
      base44.entities.UserProfile.filter({ created_by: u.email }),
      base44.entities.Order.filter({ user_email: u.email }, "-created_date", 10),
      base44.entities.Inventory.filter({ user_email: u.email }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setOrders(ords);
    setInventory(inv);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const menuItems = [
    { icon: Coins, label: "Wallet", desc: "Coins & Transaktionen", page: "Wallet" },
    { icon: Ticket, label: "Gutscheine", desc: "Deine Coupons", page: "Coupons" },
    { icon: Crown, label: "Premium", desc: profile?.is_premium ? "Aktiv" : "Upgraden", page: "Premium" },
  ];

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-slate-100 p-6"
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center">
            <User className="w-8 h-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{profile?.display_name || user?.full_name}</h2>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <div className="flex items-center gap-2 mt-1">
              {profile?.is_premium && (
                <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                  <Crown className="w-3 h-3 mr-1" /> Premium
                </Badge>
              )}
              <Badge variant="secondary">Level {profile?.level || 1}</Badge>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Menu Items */}
      <div className="space-y-2">
        {menuItems.map((item, i) => (
          <Link
            key={i}
            to={createPageUrl(item.page)}
            className="flex items-center gap-4 bg-white rounded-xl border border-slate-100 p-4 hover:border-slate-200 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center">
              <item.icon className="w-5 h-5 text-slate-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-700">{item.label}</p>
              <p className="text-xs text-slate-400">{item.desc}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300" />
          </Link>
        ))}
      </div>

      {/* Inventory */}
      {inventory.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-800 mb-3">Dein Inventar</h3>
          <div className="grid grid-cols-3 gap-2">
            {inventory.map(inv => (
              <div key={inv.id} className="bg-white rounded-xl border border-slate-100 p-3 text-center">
                <p className="text-sm font-medium text-slate-700 truncate">{inv.item_name}</p>
                <p className="text-xs text-slate-400">x{inv.quantity}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders */}
      {orders.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-800 mb-3">Bestellungen</h3>
          <div className="space-y-2">
            {orders.map(order => (
              <div key={order.id} className="bg-white rounded-xl border border-slate-100 p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    {order.items?.[0]?.title || "Bestellung"}
                  </p>
                  <p className="text-xs text-slate-400">{order.total_amount?.toFixed(2)} €</p>
                </div>
                <Badge variant="secondary" className={
                  order.status === "delivered" ? "bg-emerald-50 text-emerald-700" :
                  order.status === "shipped" ? "bg-blue-50 text-blue-700" :
                  "bg-slate-50 text-slate-700"
                }>
                  {order.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Settings & Logout */}
      <div className="space-y-2 pt-4">
        <p className="text-xs text-slate-400 text-center">Datenschutz · Nutzungsbedingungen · Daten-Export</p>
        <Button
          variant="outline"
          className="w-full rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50"
          onClick={() => base44.auth.logout()}
        >
          <LogOut className="w-4 h-4 mr-2" /> Abmelden
        </Button>
      </div>
    </div>
  );
}