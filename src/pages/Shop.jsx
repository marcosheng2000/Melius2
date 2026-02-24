import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, ShoppingCart, Zap, Shield, Sparkles, Star, Package } from "lucide-react";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function Shop() {
  const [virtualItems, setVirtualItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buyingItem, setBuyingItem] = useState(null);
  const [purchasing, setPurchasing] = useState(false);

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
    if ((profile.coin_balance || 0) < buyingItem.price_coins) {
      toast.error("Nicht genug Coins!");
      return;
    }
    setPurchasing(true);

    const u = await base44.auth.me();

    await base44.entities.UserProfile.update(profile.id, {
      coin_balance: (profile.coin_balance || 0) - buyingItem.price_coins,
    });

    const existing = await base44.entities.Inventory.filter({ user_email: u.email, item_id: buyingItem.id });
    if (existing.length > 0) {
      await base44.entities.Inventory.update(existing[0].id, { quantity: (existing[0].quantity || 0) + 1 });
    } else {
      await base44.entities.Inventory.create({
        user_email: u.email,
        item_id: buyingItem.id,
        item_name: buyingItem.name,
        quantity: 1,
      });
    }

    await base44.entities.Transaction.create({
      user_email: u.email,
      type: "spend",
      amount: -buyingItem.price_coins,
      reason: `Shop: ${buyingItem.name}`,
      related_id: buyingItem.id,
    });

    // Apply effects
    if (buyingItem.type === "booster") {
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      await base44.entities.UserProfile.update(profile.id, {
        active_booster: "coin_boost",
        booster_expires: expires,
      });
    } else if (buyingItem.type === "streak_schutz") {
      await base44.entities.UserProfile.update(profile.id, {
        streak_shield_available: true,
      });
    }

    setProfile(prev => ({ ...prev, coin_balance: (prev.coin_balance || 0) - buyingItem.price_coins }));
    toast.success(`${buyingItem.name} gekauft!`);
    setPurchasing(false);
    setBuyingItem(null);
  };

  const typeIcons = { booster: Zap, streak_schutz: Shield, skin: Sparkles, komfort: Star };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Shop</h1>
        <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-100">
          <Coins className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-semibold text-amber-700">{profile?.coin_balance || 0}</span>
        </div>
      </div>

      <Tabs defaultValue="virtual">
        <TabsList className="w-full bg-slate-100 rounded-xl">
          <TabsTrigger value="virtual" className="flex-1 rounded-lg">Virtuell</TabsTrigger>
          <TabsTrigger value="products" className="flex-1 rounded-lg">Produkte</TabsTrigger>
        </TabsList>

        <TabsContent value="virtual" className="mt-4">
          <div className="grid grid-cols-2 gap-3">
            {virtualItems.map((item, i) => {
              const Icon = typeIcons[item.type] || Sparkles;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white rounded-2xl border border-slate-100 p-4 hover:border-slate-200 transition-all cursor-pointer"
                  onClick={() => setBuyingItem(item)}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5 text-indigo-500" />
                  </div>
                  <h3 className="font-semibold text-sm text-slate-800">{item.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                  <div className="flex items-center gap-1 mt-3">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-sm font-bold text-amber-600">{item.price_coins}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
          {virtualItems.length === 0 && (
            <p className="text-center py-12 text-slate-400 text-sm">Keine Items verfügbar.</p>
          )}
        </TabsContent>

        <TabsContent value="products" className="mt-4">
          <div className="space-y-3">
            {products.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={createPageUrl(`ProductDetail?id=${product.id}`)}
                  className="flex gap-4 bg-white rounded-2xl border border-slate-100 p-4 hover:border-slate-200 transition-all"
                >
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.title} className="w-20 h-20 rounded-xl object-cover" />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center">
                      <Package className="w-8 h-8 text-slate-300" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800">{product.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{product.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="font-bold text-slate-800">{product.price_eur?.toFixed(2)} €</span>
                      {product.rating && (
                        <Badge variant="secondary" className="bg-amber-50 text-amber-700 text-xs">
                          ★ {product.rating}
                        </Badge>
                      )}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
          {products.length === 0 && (
            <p className="text-center py-12 text-slate-400 text-sm">Keine Produkte verfügbar.</p>
          )}
        </TabsContent>
      </Tabs>

      {/* Buy virtual item dialog */}
      <Dialog open={!!buyingItem} onOpenChange={() => setBuyingItem(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>{buyingItem?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-slate-500">{buyingItem?.description}</p>
            <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between">
              <span className="text-sm text-slate-600">Preis</span>
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-500" />
                <span className="font-bold text-amber-600">{buyingItem?.price_coins}</span>
              </div>
            </div>
            {(profile?.coin_balance || 0) < (buyingItem?.price_coins || 0) && (
              <p className="text-sm text-red-500 text-center">Nicht genug Coins ({profile?.coin_balance || 0} vorhanden)</p>
            )}
            <Button
              className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-5"
              disabled={purchasing || (profile?.coin_balance || 0) < (buyingItem?.price_coins || 0)}
              onClick={handleBuyVirtual}
            >
              {purchasing ? "Wird gekauft..." : "Kaufen"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}