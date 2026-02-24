import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Coins, Flame, Star, PartyPopper } from "lucide-react";
import { motion } from "framer-motion";

export default function CompletionModal({ open, onClose, challenge, onConfirm, loading }) {
  const [note, setNote] = useState("");

  if (!challenge) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm mx-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-center">Challenge abschließen?</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.1 }}
              className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-3"
            >
              <PartyPopper className="w-8 h-8 text-amber-500" />
            </motion.div>
            <h3 className="font-semibold text-slate-800">{challenge.title}</h3>
            <div className="flex items-center justify-center gap-4 mt-3">
              <div className="flex items-center gap-1.5 text-amber-600">
                <Coins className="w-4 h-4" />
                <span className="font-semibold">+{challenge.coin_reward}</span>
              </div>
              <div className="flex items-center gap-1.5 text-indigo-600">
                <Star className="w-4 h-4" />
                <span className="font-semibold">+{challenge.xp_reward} XP</span>
              </div>
            </div>
          </div>
          <Textarea
            placeholder="Notiz (optional)..."
            value={note}
            onChange={e => setNote(e.target.value)}
            className="rounded-xl resize-none"
            rows={2}
          />
          <Button
            className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-5"
            onClick={() => onConfirm(note)}
            disabled={loading}
          >
            {loading ? "Wird gespeichert..." : "Erledigt! 🎉"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}