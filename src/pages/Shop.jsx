import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ShoppingCart, Star, Truck, Tag, ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import auth from "@/services/auth";
import { UserProfileRepo } from "@/services/db";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

const CATEGORY_LABELS = {
  fitness: "💪 Fitness",
  "Ernährung": "🥗 Ernährung",
  "geistlich Fordernd": "📚 Lernen",
  "digitale Pause": "🧘 Achtsamkeit",
  "Schlaf/Erholung": "🌙 Schlaf",
};

export default function Shop() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [cart, setCart] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [address, setAddress] = useState({ name: "", street: "", city: "", zip: "", country: "Deutschland" });

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: () => auth.me(),
    staleTime: Infinity,
  });

  const { data: profile } = useQuery({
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

  const filtered = selectedCategory === "all" ? products : products.filter(p => p.category === selectedCategory);
  const cartTotal = cart.reduce((s, i) => s + i.price_eur * i.qty, 0);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
    toast.success(`${product.title} zum Warenkorb hinzugefügt`);
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.id !== id));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <div>
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">🛒 Store</p>
            <h1 className="text-2xl font-black text-foreground">Shop</h1>
          </div>
        </div>
        {cartCount > 0 && (
          <button onClick={() => setCheckoutOpen(true)}
            className="relative flex items-center gap-2 bg-violet-600 text-white px-4 py-2 rounded-xl font-bold text-sm">
            <ShoppingCart className="w-4 h-4" />
            <span>€{cartTotal.toFixed(2)}</span>
            <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-black text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">{cartCount}</span>
          </button>
        )}
      </div>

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

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button onClick={() => setSelectedCategory("all")}
          className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${selectedCategory === "all" ? "bg-violet-600 text-white" : "bg-card border border-white/10 text-muted-foreground"}`}>
          Alle
        </button>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button key={key} onClick={() => setSelectedCategory(key)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${selectedCategory === key ? "bg-violet-600 text-white" : "bg-card border border-white/10 text-muted-foreground"}`}>
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 space-y-2">
          <p className="text-4xl">🛍️</p>
          <p className="text-sm font-bold text-foreground">Keine Produkte gefunden</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map(product => (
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
                  <button onClick={() => removeFromCart(item.id)} className="text-xs text-destructive font-bold">Entfernen</button>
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