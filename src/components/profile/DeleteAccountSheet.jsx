import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, AlertTriangle, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * Full account deletion flow with 3-step warning:
 * 1. Warning sheet with data loss summary
 * 2. Confirmation — type "LÖSCHEN" to confirm
 * 3. Deleting spinner
 */
export default function DeleteAccountSheet({ profile, user, open, onClose }) {
  const [step, setStep] = useState(1); // 1=warn, 2=confirm, 3=deleting
  const [inputVal, setInputVal] = useState("");
  const CONFIRM_WORD = "LÖSCHEN";

  const handleDelete = async () => {
    if (inputVal !== CONFIRM_WORD) return;
    setStep(3);
    try {
      // Delete all user data
      const [challenges, characters, transactions, inventory, friendships] = await Promise.all([
        base44.entities.DailyChallenge.filter({ user_email: user.email }),
        base44.entities.UserCharacter.filter({ user_email: user.email }),
        base44.entities.Transaction.filter({ user_email: user.email }),
        base44.entities.Inventory.filter({ user_email: user.email }),
        base44.entities.Friendship.filter({ requester_email: user.email }),
      ]);

      await Promise.all([
        profile?.id && base44.entities.UserProfile.delete(profile.id),
        ...challenges.map(c => base44.entities.DailyChallenge.delete(c.id)),
        ...characters.map(c => base44.entities.UserCharacter.delete(c.id)),
        ...transactions.map(t => base44.entities.Transaction.delete(t.id)),
        ...inventory.map(i => base44.entities.Inventory.delete(i.id)),
        ...friendships.map(f => base44.entities.Friendship.delete(f.id)),
      ]);

      base44.auth.logout("/");
    } catch {
      setStep(2);
    }
  };

  const handleClose = () => {
    if (step === 3) return;
    setStep(1);
    setInputVal("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Sheet */}
          <motion.div
            className="relative w-full max-w-lg bg-card border-t border-red-900/50 rounded-t-3xl z-10"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)" }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-red-900/60" />
            </div>

            {/* Step 1: Warning */}
            {step === 1 && (
              <div className="px-6 py-4 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-red-950/60 border border-red-800/50 flex items-center justify-center">
                      <Trash2 className="w-5 h-5 text-red-400" />
                    </div>
                    <p className="text-base font-bold text-foreground">Konto löschen</p>
                  </div>
                  <button
                    onClick={handleClose}
                    aria-label="Schließen"
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>

                {/* Warning box */}
                <div className="bg-red-950/30 border border-red-900/50 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <p className="text-sm font-bold text-red-400">Dies kann nicht rückgängig gemacht werden</p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Wenn du dein Konto löschst, werden folgende Daten <span className="text-red-400 font-semibold">dauerhaft und unwiderruflich</span> gelöscht:
                  </p>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    {["Dein Profil & alle Einstellungen", "Alle täglichen Quests & Streak-Verlauf", "Deine Charakter-Sammlung & Bonds", "Coins, XP & Level-Fortschritt", "Bestellungen & Wallet-Verlauf"].map(item => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="w-1 h-1 rounded-full bg-red-500 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleClose}
                    aria-label="Konto-Löschung abbrechen"
                    className="flex-1 py-3.5 rounded-2xl text-sm font-semibold bg-muted text-foreground border border-white/10"
                  >
                    Abbrechen
                  </button>
                  <button
                    onClick={() => setStep(2)}
                    aria-label="Weiter zur Bestätigung"
                    className="flex-1 py-3.5 rounded-2xl text-sm font-bold bg-red-900/60 text-red-300 border border-red-800/50"
                  >
                    Verstanden →
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Type to confirm */}
            {step === 2 && (
              <div className="px-6 py-4 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-red-950/60 border border-red-800/50 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-foreground">Letzte Bestätigung</p>
                    <p className="text-xs text-muted-foreground">Gib "{CONFIRM_WORD}" ein um fortzufahren</p>
                  </div>
                </div>

                <input
                  type="text"
                  value={inputVal}
                  onChange={e => setInputVal(e.target.value.toUpperCase())}
                  placeholder={CONFIRM_WORD}
                  aria-label={`Gib ${CONFIRM_WORD} ein um das Konto zu löschen`}
                  className="w-full bg-red-950/20 border border-red-800/50 rounded-2xl px-4 py-3.5 text-sm font-semibold text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-red-600/80 text-center tracking-widest"
                />

                <div className="flex gap-3">
                  <button
                    onClick={() => { setStep(1); setInputVal(""); }}
                    aria-label="Zurück zur Warnung"
                    className="flex-1 py-3.5 rounded-2xl text-sm font-semibold bg-muted text-foreground border border-white/10"
                  >
                    ← Zurück
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={inputVal !== CONFIRM_WORD}
                    aria-label="Konto endgültig löschen"
                    className={`flex-1 py-3.5 rounded-2xl text-sm font-bold transition-all
                      ${inputVal === CONFIRM_WORD
                        ? "bg-red-600 text-white shadow-lg shadow-red-900/40"
                        : "bg-red-950/30 text-red-800 cursor-not-allowed"
                      }`}
                  >
                    Endgültig löschen
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Deleting */}
            {step === 3 && (
              <div className="px-6 py-10 flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-semibold text-muted-foreground">Konto wird gelöscht…</p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}