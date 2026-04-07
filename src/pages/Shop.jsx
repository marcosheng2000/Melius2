import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ShoppingCart, Star, Truck, Tag, Zap, Shield, Sword, Lock, Coins } from "lucide-react";
import { base44 } from "@/api/base44Client";
import auth from "@/services/auth";
import { UserProfileRepo, TransactionRepo } from "@/services/db";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

// ─── Coin-Shop Items ─────────────────────────────────────────────────────────
// Preise werden einmalig beim Laden zufällig generiert (stabil pro Session)
function generateCoinShopItems() {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1) + min) * 1000;
  return [
    {
      id: "xp_boost_2x",
      name: "XP Boost 2×",
      description: "Verdopple deinen XP-Gewinn für die nächsten 5 Quests. Nicht stapelbar.",
      emoji: "⚡",
      effect: { type: "xp_boost", value: 2, quests: 5, stackable: false },
      price_coins: rand(50, 70),
      color: "from-violet-950/60 to-indigo-950/40 border-violet-600/40",
      badge: "text-violet-300 bg-violet-950/60 border-violet-600/30",
    },
    {
      id: "xp_boost_3x",
      name: "XP Boost 3×",
      description: "Verdreifache deinen XP-Gewinn für die nächsten 3 Quests. Nicht stapelbar.",
      emoji: "🌟",
      effect: { type: "xp_boost", value: 3, quests: 3, stackable: false },
      price_coins: rand(70, 100),
      color: "from-amber-950/60 to-orange-950/40 border-amber-600/40",
      badge: "text-amber-300 bg-amber-950/60 border-amber-600/30",
    },
    {
      id: "streak_freeze",
      name: "Streak Freeze",
      description: "Schützt deinen Streak für einen Tag vor dem Brechen. Wirkt einmalig automatisch.",
      emoji: "🛡️",
      effect: { type: "streak_shield", duration_days: 1, stackable: false },
      price_coins: rand(55, 85),
      color: "from-sky-950/60 to-cyan-950/40 border-sky-600/40",
      badge: "text-sky-300 bg-sky-950/60 border-sky-600/30",
    },
    {
      id: "coin_boost",
      name: "Coin Regen",
      description: "Erhöht deine Coin-Belohnungen für 24 Stunden um 50%. Nicht stapelbar.",
      emoji: "🪙",
      effect: { type: "coin_boost", value: 0.5, duration_hours: 24, stackable: false },
      price_coins: rand(60, 90),
      color: "from-yellow-950/60 to-amber-950/40 border-yellow-600/40",
      badge: "text-yellow-300 bg-yellow-950/60 border-yellow-600/30",
    },
    {
      id: "boss_quest",
      name: "Boss-Quest",
      description: "Schaltet eine einmalige Boss-Quest frei – extrem schwer, extreme Belohnungen. Bis zu 5× mehr Coins & XP.",
      emoji: "⚔️",
      effect: { type: "boss_quest", multiplier: 5, stackable: false },
      price_coins: rand(75, 100),
      color: "from-red-950/60 to-rose-950/40 border-red-600/40",
      badge: "text-red-300 bg-red-950/60 border-red-600/30",
    },
    {
      id: "reroll_pack",
      name: "Reroll Pack",
      description: "Gibt dir 5 zusätzliche Rerolls für heute. Erhalte immer wieder neue Quests.",
      emoji: "🔄",
      effect: { type: "rerolls", amount: 5, stackable: true },
      price_coins: rand(50, 70),
      color: "from-emerald-950/60 to-teal-950/40 border-emerald-600/40",
      badge: "text-emerald-300 bg-emerald-950/60 border-emerald-600/30",
    },
  ];
}

// ─── Zukünftige echte Waren (locked / coming soon) ───────────────────────────
const FUTURE_ITEMS = [
  { name: "Premium Fitness-Band", description: "Hochwertiges Widerstandsband-Set", emoji: "💪", price_coins: 2_500_000_000 },
  { name: "Melius Hoodie", description: "Exklusiver Melius-Merch für echte Heroes", emoji: "👕", price_coins: 1_800_000_000 },
  { name: "Premium Jahresabo", description: "12 Monate Melius Premium kostenlos", emoji: "👑", price_coins: 5_000_000_000 },
  { name: "1:1 Coaching Session", description: "30 Min persönliches Coaching mit einem Experten", emoji: "🎯", price_coins: 3_200_000_000 },
];

function formatCoins(n) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}Mrd`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}Mio`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString("de-DE");
}

export default function Shop() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("coins"); // "coins" | "real"
  const [cart, setCart] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [address, setAddress] = useState({ name: "", street: "", city: "", zip: "", country: "Deutschland" });

  // Coin-Shop Items stabil pro Session
  const coinItems = useMemo(() => generateCoinShopItems(), []);

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: () => auth.me(),
    staleTime: Infinity,
  });

  const { data: profile, refetch: refetchProfile } = useQuery({
    queryKey: ["profile", user?.email],
    queryFn: () => UserProfileRepo.filter({ created_by: user.email }).then(r => r[0] ?? null),
    enabled: !!user,
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: () => base44.entities.Product.filter({ active: true }),
  });

  const { data: coupons = [] } = useQuery({
    queryKey: ["user-coupons", user?.email],
    queryFn: () => base44.entities.UserCoupon.filter({ user_email: user.email, status: "active" }),
    enabled: !!user,
  });

  // Coin-Kauf
  const buyCoinItemMutation = useMutation({
    mutationFn: async (item) => {
      if (!profile) throw new Error("Kein Profil");
      const balance = profile.coin_balance || 0;
      if (balance < item.price_coins) throw new Error("Zu wenig Coins");
      const newBalance = balance - item.price_coins;
      await UserProfileRepo.update(profile.id, { coin_balance: newBalance });
      await base44.entities.Transaction.create({
        user_email: user.email,
        type: "spend",
        amount: item.price_coins,
        reason: `Shop: ${item.name}`,
      });
      // Item-Effekt im Profil speichern
      const updates = {};
      if (item.effect.type === "streak_shield") {
        updates.streak_shield_available = true;
      } else if (item.effect.type === "xp_boost") {
        updates.active_booster = `xp_${item.effect.value}x`;
        updates.booster_expires = new Date(Date.now() + item.effect.quests * 24 * 3600 * 1000).toISOString();
      } else if (item.effect.type === "coin_boost") {
        updates.active_booster = `coins_${item.effect.value}`;
        updates.booster_expires = new Date(Date.now() + item.effect.duration_hours * 3600 * 1000).toISOString();
      } else if (item.effect.type === "rerolls") {
        updates.rerolls_today = (profile.rerolls_today || 0) + item.effect.amount;
      }
      if (Object.keys(updates).length > 0) {
        await UserProfileRepo.update(profile.id, updates);
      }
      return newBalance;
    },
    onSuccess: (newBalance, item) => {
      toast.success(`${item.emoji} ${item.name} aktiviert!`);
      queryClient.invalidateQueries({ queryKey: ["profile", user?.email] });
    },
    onError: (err) => toast.error(err.message || "Kauf fehlgeschlagen"),
  });

  // Echte Waren Bestellung
  const orderMutation = useMutation({
    mutationFn: async () => {
      const total = cart.reduce((s, i) => s + i.price_eur * i.qty, 0);
      await base44.entities.Order.create({
        user_email: user.email,
        status: "pending",
        items: cart.map(i => ({ product_id: i.id, title: i.title, quantity: i.qty, unit_price: i.price_eur })),
        total_amount: total,
        currency: "EUR",
        shipping_address: address,
      });
      return total;
    },
    onSuccess: (total) => {
      toast.success(`Bestellung über €${total.toFixed(2)} aufgegeben! 🎉`);
      setCart([]);
      setCheckoutOpen(false);
    },
    onError: () => toast.error("Bestellung fehlgeschlagen"),
  });

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
    toast.success(`${product.title} zum Warenkorb hinzugefügt`);
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cart.reduce((s, i) => s + i.price_eur * i.qty, 0);
  const coinBalance = profile?.coin_balance || 0;

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-36 space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">🛒 Store</p>
          <h1 className="text-2xl font-black text-foreground">Shop</h1>
        </div>
        {tab === "real" && cartCount > 0 && (
          <button onClick={() => setCheckoutOpen(true)}
            className="relative flex items-center gap-2 bg-violet-600 text-white px-4 py-2 rounded-xl font-bold text-sm">
            <ShoppingCart className="w-4 h-4" />
            <span>€{cartTotal.toFixed(2)}</span>
            <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-black text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">{cartCount}</span>
          </button>
        )}
      </div>

      {/* Coin-Balance */}
      <div className="bg-amber-950/30 border border-amber-700/30 rounded-2xl px-4 py-3 flex items-center gap-3">
        <span className="text-2xl">🪙</span>
        <div>
          <p className="text-xs text-muted-foreground">Dein Guthaben</p>
          <p className="text-xl font-black text-amber-300">{coinBalance.toLocaleString("de-DE")} Coins</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-card border border-white/10 rounded-2xl">
        {[
          { key: "coins", label: "🪙 Coin-Shop", icon: Coins },
          { key: "real",  label: "📦 Waren",     icon: Truck },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${
              tab === t.key ? "bg-violet-600 text-white shadow-lg" : "text-muted-foreground hover:text-foreground"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── COIN SHOP ─────────────────────────────────────────────────── */}
      {tab === "coins" && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">Kaufe Power-Ups direkt mit deinen Coins. Preise ändern sich beim nächsten App-Start.</p>

          {coupons.length > 0 && (
            <div className="bg-amber-950/40 border border-amber-700/40 rounded-2xl p-3">
              <p className="text-xs font-bold text-amber-400 mb-2 flex items-center gap-1"><Tag className="w-3 h-3" /> Deine Coupons</p>
              <div className="flex flex-wrap gap-2">
                {coupons.map(c => (
                  <div key={c.id} className="bg-amber-900/50 border border-amber-700/40 rounded-lg px-2 py-1 text-xs font-bold text-amber-300">
                    {c.code} – {c.discount_percent}% off
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {coinItems.map(item => {
              const canAfford = coinBalance >= item.price_coins;
              return (
                <motion.div key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className={`bg-gradient-to-br ${item.color} border rounded-2xl p-4`}>
                  <div className="flex items-start gap-3">
                    <span className="text-3xl leading-none">{item.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-foreground text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.description}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${item.badge}`}>
                          {item.effect.stackable ? "Stapelbar" : "Nicht stapelbar"}
                        </span>
                        {item.effect.duration_hours && (
                          <span className="text-[10px] text-muted-foreground">⏱ {item.effect.duration_hours}h</span>
                        )}
                        {item.effect.quests && (
                          <span className="text-[10px] text-muted-foreground">⚡ {item.effect.quests} Quests</span>
                        )}
                        {item.effect.duration_days && (
                          <span className="text-[10px] text-muted-foreground">📅 {item.effect.duration_days} Tag</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                    <span className="font-black text-amber-300 text-sm">🪙 {formatCoins(item.price_coins)}</span>
                    <button
                      onClick={() => buyCoinItemMutation.mutate(item)}
                      disabled={!canAfford || buyCoinItemMutation.isPending}
                      className={`text-xs font-black px-4 py-2 rounded-xl transition-all ${
                        canAfford
                          ? "bg-violet-600 hover:bg-violet-500 text-white shadow-lg"
                          : "bg-white/10 text-muted-foreground cursor-not-allowed"
                      }`}>
                      {canAfford ? "Kaufen" : "Zu wenig Coins"}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Coming Soon – Echte Waren */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Echte Waren – bald verfügbar</p>
            </div>
            <p className="text-[11px] text-muted-foreground/70">Spare genug Coins und tausche sie gegen echte Produkte. Preise werden sehr hoch sein – das ist Absicht.</p>
            {FUTURE_ITEMS.map(item => (
              <div key={item.name} className="bg-card border border-white/5 rounded-2xl p-4 flex items-center gap-3 opacity-50">
                <span className="text-2xl">{item.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-black text-amber-400/70">🪙 {formatCoins(item.price_coins)}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Coming Soon</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ECHTE WAREN ───────────────────────────────────────────────── */}
      {tab === "real" && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <p className="text-4xl">🛍️</p>
              <p className="text-sm font-bold text-foreground">Noch keine Produkte verfügbar</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {products.map(product => (
                <motion.div key={product.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-card border border-white/10 rounded-2xl overflow-hidden">
                  {product.image_url && (
                    <img src={product.image_url} alt={product.title} className="w-full h-32 object-cover" />
                  )}
                  <div className="p-3 space-y-2">
                    <p className="text-sm font-black text-foreground leading-tight">{product.title}</p>
                    {product.rating && (
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        <span className="text-xs text-muted-foreground">{product.rating}</span>
                      </div>
                    )}
                    {product.delivery_days && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Truck className="w-3 h-3" />
                        <span>{product.delivery_days} Tage</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-violet-400">€{product.price_eur?.toFixed(2)}</span>
                      <button onClick={() => addToCart(product)}
                        className="bg-violet-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl hover:bg-violet-700 transition-colors">
                        + Kaufen
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setCheckoutOpen(false)} />
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl p-6 pb-16 space-y-4 z-10 max-h-[85vh] overflow-y-auto">
            <h2 className="text-lg font-black text-foreground">🛒 Warenkorb</h2>
            <div className="space-y-2">
              {cart.map(item => (
                <div key={item.id} className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-sm font-bold text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground">x{item.qty} · €{(item.price_eur * item.qty).toFixed(2)}</p>
                  </div>
                  <button onClick={() => setCart(prev => prev.filter(i => i.id !== item.id))} className="text-xs text-destructive font-bold">Entfernen</button>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-3 flex justify-between">
              <span className="font-bold text-foreground">Gesamt</span>
              <span className="font-black text-violet-400">€{cartTotal.toFixed(2)}</span>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Lieferadresse</p>
              {[["name", "Name"], ["street", "Straße & Hausnummer"], ["city", "Stadt"], ["zip", "PLZ"]].map(([key, label]) => (
                <input key={key} placeholder={label} value={address[key]}
                  onChange={e => setAddress(a => ({ ...a, [key]: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet-500" />
              ))}
            </div>
            <button onClick={() => orderMutation.mutate()} disabled={orderMutation.isPending || !address.name || !address.street || !address.city || !address.zip}
              className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm disabled:opacity-40 min-h-[48px]">
              {orderMutation.isPending ? "Wird aufgegeben…" : `Jetzt bestellen · €${cartTotal.toFixed(2)}`}
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}