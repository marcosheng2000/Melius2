import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Coins, Zap, Shield, Sparkles, Star, Package, ShoppingBag, X, Check } from "lucide-react";
import { toast } from "sonner";

const typeConfig = {
  booster: { icon: Zap, color: "from-amber-400 to-orange-500", label: "Booster" },
  streak_schutz: { icon: Shield, color: "from-blue-400 to-indigo-500", label: "Schutz" },
  skin: { icon: Sparkles, color: "from-violet-400 to-purple-500", label: "Kosmetik" },
  komfort: { icon: Star, color: "from-teal-400 to-emerald-500", label: "Komfort" },
};

function ItemCard({ item, onBuy, index }) {
  const cfg = typeConfig[item.type] || typeConfig.komfort;
  const Icon = cfg.icon;
  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      onClick={() => onBuy(item)}
      className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-left card-hover w-full"
    >
      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cfg.color} flex items-center justify-center mb-3 shadow-sm`}>
        <Icon className="w-6 h-6 text-white" strokeWidth={1.75} />
      </div>
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{cfg.label}</p>
      <h3 className="font-bold text-slate-800 text-sm mt-1 leading-snug">{item.name}</h3>
      <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{item.description}</p>
      <div className="flex items-center gap-1.5 mt-3">
        <Coins className="w-3.5 h-3.5 text-amber-400" />
        <span className="font-bold text-amber-600 text-sm">{item.price_coins}</span>
      </div>
    </motion.button>
  );
}

export default function Shop() {
  const [virtualItems, setVirtualItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("virtual");
  const [buyingItem, setBuyingItem] = useState(null);
  const [purchasing, setPurchasing] = useState(false);
  const [catFilter, setCatFilter] = useState("all");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const [items, prods, profiles] = await Promise.all([
      base44.entities.VirtualItem.filter({ active: true }),
      base44.entities.Product.filter({ active: true }),
      base44.entities.UserProfile.filter({ created_by: u.email }),
    ]);
    setVirtualItems(items);
    setProducts(prods);
    if (profiles.length > 0) setProfile(profiles[0]);
    setLoading(false);
  };

  const handleBuyVirtual = async () => {
    if (!buyingItem || !profile) return;
    if ((profile.coin_balance || 0) < buyingItem.price_coins) { toast.error("Nicht genug Coins!"); return; }
    setPurchasing(true);
    const u = await base44.auth.me();

    await base44.entities.UserProfile.update(profile.id, { coin_balance: (profile.coin_balance || 0) - buyingItem.price_coins });
    const existing = await base44.entities.Inventory.filter({ user_email: u.email, item_id: buyingItem.id });
    if (existing.length > 0) {
      await base44.entities.Inventory.update(existing[0].id, { quantity: (existing[0].quantity || 0) + 1 });
    } else {
      await base44.entities.Inventory.create({ user_email: u.email, item_id: buyingItem.id, item_name: buyingItem.name, quantity: 1 });
    }
    await base44.entities.Transaction.create({ user_email: u.email, type: "spend", amount: -buyingItem.price_coins, reason: `Shop: ${buyingItem.name}` });

    if (buyingItem.type === "booster") {
      await base44.entities.UserProfile.update(profile.id, { active_booster: "coin_boost", booster_expires: new Date(Date.now() + 86400000).toISOString() });
    } else if (buyingItem.type === "streak_schutz") {
      await base44.entities.UserProfile.update(profile.id, { streak_shield_available: true });
    }

    setProfile(p => ({ ...p, coin_balance: (p.coin_balance || 0) - buyingItem.price_coins }));
    toast.success(`${buyingItem.name} gekauft! 🎉`);
    setPurchasing(false);
    setBuyingItem(null);
  };

  const prodCats = ["all", ...new Set(products.map(p => p.category))];
  const filteredProds = catFilter === "all" ? products : products.filter(p => p.category === catFilter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Belohnungen</p>
            <h1 className="text-2xl font-bold text-slate-800 mt-1">Shop</h1>
          </div>
          <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-2 rounded-xl border border-amber-100">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-bold text-amber-600 tabular-nums">{(profile?.coin_balance || 0).toLocaleString()}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 rounded-2xl p-1 gap-1">
          {[{ key: "virtual", label: "Virtuell" }, { key: "products", label: "Produkte" }].map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === t.key ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Virtual items grid */}
        {activeTab === "virtual" && (
          <div className="grid grid-cols-2 gap-3">
            {virtualItems.map((item, i) => (
              <ItemCard key={item.id} item={item} onBuy={setBuyingItem} index={i} />
            ))}
            {virtualItems.length === 0 && (
              <div className="col-span-2 text-center py-12">
                <ShoppingBag className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm text-slate-400">Keine Items verfügbar.</p>
              </div>
            )}
          </div>
        )}

        {/* Products */}
        {activeTab === "products" && (
          <div className="space-y-4">
            {/* Category chips */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {prodCats.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    catFilter === cat ? "bg-violet-500 text-white" : "bg-white border border-slate-100 text-slate-500"
                  }`}
                >
                  {cat === "all" ? "Alle" : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredProds.map((product, i) => (
                <motion.div key={product.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link
                    to={`${createPageUrl("ProductDetail")}?id=${product.id}`}
                    className="flex gap-4 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 card-hover block"
                  >
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.title} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                        <Package className="w-7 h-7 text-slate-300" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-400 uppercase">{product.category}</p>
                      <h3 className="font-bold text-slate-800 text-sm mt-0.5 leading-snug">{product.title}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{product.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-bold text-slate-800">{product.price_eur?.toFixed(2)} €</span>
                        {product.rating && (
                          <span className="text-xs bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full font-medium">
                            ★ {product.rating}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
              {filteredProds.length === 0 && (
                <p className="text-center py-12 text-sm text-slate-400">Keine Produkte in dieser Kategorie.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Buy drawer */}
      {buyingItem && (
        <div className="fixed inset-0 z-50" onClick={() => !purchasing && setBuyingItem(null)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 max-w-lg mx-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-6" />
            <div className="flex items-center gap-4 mb-5">
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${typeConfig[buyingItem.type]?.color || "from-violet-400 to-indigo-500"} flex items-center justify-center`}>
                {React.createElement(typeConfig[buyingItem.type]?.icon || Sparkles, { className: "w-7 h-7 text-white", strokeWidth: 1.75 })}
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-800">{buyingItem.name}</h3>
                <p className="text-sm text-slate-400">{typeConfig[buyingItem.type]?.label}</p>
              </div>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed mb-5">{buyingItem.description}</p>
            <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between mb-5">
              <span className="text-sm text-slate-600 font-medium">Preis</span>
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-amber-600 text-lg">{buyingItem.price_coins}</span>
              </div>
            </div>
            {(profile?.coin_balance || 0) < buyingItem.price_coins && (
              <p className="text-xs text-red-500 text-center mb-3">Zu wenig Coins ({profile?.coin_balance || 0} von {buyingItem.price_coins} benötigt)</p>
            )}
            <button
              disabled={purchasing || (profile?.coin_balance || 0) < buyingItem.price_coins}
              onClick={handleBuyVirtual}
              className="w-full py-4 rounded-2xl text-base font-semibold bg-gradient-to-r from-violet-500 to-indigo-600 text-white disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              {purchasing ? "Kaufe..." : "Jetzt kaufen"}
            </button>
          </motion.div>
        </div>
      )}
    </>
  );
}