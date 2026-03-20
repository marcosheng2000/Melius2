import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

/**
 * BottomSheet – mobile-friendly alternative to dropdowns/modals.
 * Usage:
 *   <BottomSheet open={open} onClose={() => setOpen(false)} title="Optionen">
 *     <BottomSheetOption label="Option A" icon={SomeIcon} onClick={...} />
 *   </BottomSheet>
 */
export default function BottomSheet({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* Sheet */}
          <motion.div
            className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl z-10 pb-safe"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 16px)" }}
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            {title && (
              <div className="flex items-center justify-between px-6 py-3 border-b border-white/5">
                <p className="text-sm font-bold text-foreground">{title}</p>
                <button onClick={onClose} className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
            )}

            <div className="px-4 py-3 space-y-1">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function BottomSheetOption({ label, sublabel, icon: Icon, onClick, destructive = false, disabled = false }) {
  return (
    <button
      onClick={() => { if (!disabled) onClick?.(); }}
      disabled={disabled}
      className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all text-left
        ${destructive
          ? "text-red-400 hover:bg-red-950/40 active:bg-red-950/60"
          : "text-foreground hover:bg-white/5 active:bg-white/10"
        }
        ${disabled ? "opacity-40 pointer-events-none" : ""}
      `}
    >
      {Icon && (
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0
          ${destructive ? "bg-red-950/50" : "bg-white/5"}`
        }>
          <Icon className={`w-4 h-4 ${destructive ? "text-red-400" : "text-muted-foreground"}`} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold leading-tight">{label}</p>
        {sublabel && <p className="text-xs text-muted-foreground mt-0.5">{sublabel}</p>}
      </div>
    </button>
  );
}