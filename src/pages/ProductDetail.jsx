import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Package, Star, Truck, ShoppingCart, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ProductDetail() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [address, setAddress] = useState({ name: "", street: "", city: "", zip: "", country: "Deutschland" });

  useEffect(() => { loadProduct(); }, []);

  const loadProduct = async () => {
    if (!productId) { setLoading(false); return; }
    const prods = await base44.entities.Product.list();
    const found = prods.find(p => p.id === productId);
    if (found) setProduct(found);
    setLoading(false);
  };

  const handleOrder = async () => {
    setOrdering(true);
    const u = await base44.auth.me();
    await base44.entities.Order.create({
      user_email: u.email,
      status: "pending",
      items: [{ product_id: product.id, title: product.title, quantity: 1, unit_price: product.price_eur }],
      total_amount: product.price_eur,
      currency: "EUR",
      shipping_address: address,
    });
    setOrdered(true);
    setOrdering(false);
    toast.success("Bestellung aufgegeben! 📦");
    setTimeout(() => navigate(createPageUrl("Profile")), 1500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-5 text-center py-20">
        <p className="text-slate-400">Produkt nicht gefunden.</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-sm text-violet-500">← Zurück</button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Image */}
      <div className="relative">
        {product.image_url ? (
          <img src={product.image_url} alt={product.title} className="w-full h-72 object-cover" />
        ) : (
          <div className="w-full h-72 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
            <Package className="w-20 h-20 text-slate-300" />
          </div>
        )}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-5 left-4 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm hover:bg-white"
        >
          <ArrowLeft className="w-4 h-4 text-slate-700" />
        </button>
      </div>

      {/* Content */}
      <div className="px-4 pt-5 pb-10 space-y-5">
        {/* Meta */}
        <div>
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">{product.category}</p>
          <h1 className="text-2xl font-bold text-slate-800 mt-1 leading-tight">{product.title}</h1>
          <div className="flex items-center gap-3 mt-3">
            <span className="text-3xl font-black text-slate-800">{product.price_eur?.toFixed(2)} €</span>
            {product.rating && (
              <span className="flex items-center gap-1 text-sm font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {product.rating}
              </span>
            )}
          </div>
          {product.delivery_days && (
            <div className="flex items-center gap-2 mt-2 text-sm text-slate-400">
              <Truck className="w-4 h-4" />
              Lieferung in {product.delivery_days} {product.delivery_days === 0 ? "Tagen (digital)" : `Tagen`}
            </div>
          )}
        </div>

        <p className="text-sm text-slate-500 leading-relaxed">{product.description}</p>

        {/* CTA */}
        {!showCheckout ? (
          <button
            onClick={() => setShowCheckout(true)}
            className="w-full py-4 rounded-2xl text-base font-bold text-white bg-gradient-to-r from-violet-500 to-indigo-600 shadow-lg shadow-violet-100 flex items-center justify-center gap-2 hover:opacity-90"
          >
            <ShoppingCart className="w-5 h-5" /> Jetzt bestellen
          </button>
        ) : ordered ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-emerald-50 rounded-2xl p-6 text-center border border-emerald-100"
          >
            <Check className="w-8 h-8 text-emerald-500 mx-auto mb-2" strokeWidth={2.5} />
            <p className="font-bold text-emerald-700">Bestellung aufgegeben!</p>
            <p className="text-sm text-emerald-600/70 mt-1">Du wirst weitergeleitet...</p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4"
          >
            <h3 className="font-bold text-slate-800">Lieferadresse</h3>
            {[
              { key: "name", label: "Name" },
              { key: "street", label: "Straße" },
              { key: "city", label: "Stadt" },
              { key: "zip", label: "PLZ" },
            ].map(f => (
              <div key={f.key}>
                <Label className="text-xs text-slate-400 font-semibold">{f.label}</Label>
                <Input
                  value={address[f.key]}
                  onChange={e => setAddress({ ...address, [f.key]: e.target.value })}
                  className="mt-1 rounded-xl"
                />
              </div>
            ))}
            <button
              disabled={ordering || !address.name || !address.street || !address.city || !address.zip}
              onClick={handleOrder}
              className="w-full py-4 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-violet-500 to-indigo-600 disabled:opacity-40 hover:opacity-90"
            >
              {ordering ? "Wird bestellt..." : `Bestellen für ${product.price_eur?.toFixed(2)} €`}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}