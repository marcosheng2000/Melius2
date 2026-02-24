import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Package, Star, Truck, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ProductDetail() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [address, setAddress] = useState({ name: "", street: "", city: "", zip: "", country: "Deutschland" });

  useEffect(() => { loadProduct(); }, []);

  const loadProduct = async () => {
    if (!productId) return;
    const prods = await base44.entities.Product.filter({ id: productId });
    if (prods.length > 0) setProduct(prods[0]);
    setLoading(false);
  };

  const handleOrder = async () => {
    if (!product) return;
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
    toast.success("Bestellung aufgegeben!");
    setOrdering(false);
    setShowCheckout(false);
    navigate(createPageUrl("Profile"));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto p-4 text-center py-20">
        <p className="text-slate-400">Produkt nicht gefunden</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 hover:text-slate-700">
        <ArrowLeft className="w-4 h-4" /> Zurück
      </button>

      {product.image_url ? (
        <img src={product.image_url} alt={product.title} className="w-full h-64 rounded-2xl object-cover" />
      ) : (
        <div className="w-full h-64 rounded-2xl bg-slate-100 flex items-center justify-center">
          <Package className="w-16 h-16 text-slate-300" />
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-slate-800">{product.title}</h1>
        <div className="flex items-center gap-3 mt-2">
          <span className="text-2xl font-bold text-indigo-600">{product.price_eur?.toFixed(2)} €</span>
          {product.rating && (
            <Badge variant="secondary" className="bg-amber-50 text-amber-700">
              <Star className="w-3 h-3 mr-1 fill-amber-400" /> {product.rating}
            </Badge>
          )}
        </div>
        {product.delivery_days && (
          <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
            <Truck className="w-4 h-4" /> Lieferung in {product.delivery_days} Tagen
          </div>
        )}
      </div>

      <p className="text-slate-600 leading-relaxed">{product.description}</p>

      {!showCheckout ? (
        <Button
          className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-6 text-base"
          onClick={() => setShowCheckout(true)}
        >
          <ShoppingCart className="w-5 h-5 mr-2" /> Bestellen
        </Button>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4">
          <h3 className="font-semibold text-slate-800">Lieferadresse</h3>
          {["name", "street", "city", "zip"].map(field => (
            <div key={field}>
              <Label className="text-xs text-slate-500 capitalize">{
                { name: "Name", street: "Straße", city: "Stadt", zip: "PLZ" }[field]
              }</Label>
              <Input
                value={address[field]}
                onChange={e => setAddress({ ...address, [field]: e.target.value })}
                className="rounded-xl mt-1"
              />
            </div>
          ))}
          <Button
            className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-5"
            disabled={ordering || !address.name || !address.street || !address.city || !address.zip}
            onClick={handleOrder}
          >
            {ordering ? "Wird bestellt..." : `Jetzt bestellen (${product.price_eur?.toFixed(2)} €)`}
          </Button>
        </div>
      )}
    </div>
  );
}