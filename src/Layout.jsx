import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo } from "@/services/db";
import auth from "@/services/auth";
import { useTheme } from "@/lib/ThemeContext";
import { useTabState } from "@/lib/TabStateContext";
import {
  Home, Target, User, Flame, Coins, Shield, Sun, Moon, Calendar, Sparkles
} from "lucide-react";

const navItems = [
  { name: "Kalender", icon: Calendar, page: "Planner" },
  { name: "Charaktere", icon: Sparkles, page: "Characters" },
  { name: "Home", icon: Home, page: "Home", isCenter: true },
  { name: "Quests", icon: Target, page: "Coach" },
  { name: "Profil", icon: User, page: "Profile" },
];

const PAGE_TO_TAB = {
  Home: "Home", Stats: "Home", SkillTree: "Home",
  Planner: "Planner",
  Characters: "Characters",
  Coach: "Coach", Challenges: "Coach",
  Profile: "Profile", Wallet: "Profile", Coupons: "Profile", Premium: "Profile", Shop: "Profile",
};

const slideVariants = {
  enterForward:  { x: "100%", opacity: 0 },
  centerForward: { x: 0,      opacity: 1 },
  exitForward:   { x: "-30%", opacity: 0 },
  enterBack:     { x: "-30%", opacity: 0 },
  centerBack:    { x: 0,      opacity: 1 },
  exitBack:      { x: "100%", opacity: 0 },
};

export default function Layout({ children, currentPageName }) {
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const { theme, toggleTheme } = useTheme();
  const { pushHistory, getHistory } = useTabState();
  const prevDepthRef = useRef(null);
  const [slideDir, setSlideDir] = useState("forward");

  // Android hardware back button: detect popstate = going back
  useEffect(() => {
    const handlePopState = () => setSlideDir("back");
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const tabKey = PAGE_TO_TAB[currentPageName] ?? currentPageName;
    const prevDepth = getHistory(tabKey).length;
    pushHistory(tabKey, `/${currentPageName}`);
    const newDepth = getHistory(tabKey).length;
    if (prevDepthRef.current !== null && newDepth <= prevDepthRef.current) {
      setSlideDir("back");
    } else {
      setSlideDir("forward");
    }
    prevDepthRef.current = newDepth;
    loadUser();
  }, [currentPageName]);

  const loadUser = async () => {
    try {
      const u = await auth.me();
      setUser(u);
      const profiles = await UserProfileRepo.filter({ created_by: u.email });
      if (profiles.length > 0) setProfile(profiles[0]);
    } catch {}
  };

  const publicPages = ["Landing"];
  if (publicPages.includes(currentPageName)) return <>{children}</>;

  const hideNav = ["Onboarding"].includes(currentPageName);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top Bar */}
      {!hideNav && (
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
            <Link
              to={createPageUrl("Home")}
              aria-label="Melius – Zur Startseite"
              className="flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-sm">
                <Flame className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
              <span className="font-bold text-[15px] tracking-tight text-foreground">Melius</span>
            </Link>

            <div className="flex items-center gap-2">
              {profile && (
                <>
                  <div
                    aria-label={`${(profile.coin_balance || 0).toLocaleString()} Coins`}
                    className="flex items-center gap-1.5 bg-amber-950/50 px-2.5 py-1 rounded-full border border-amber-800/40"
                  >
                    <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span className="text-xs font-semibold text-amber-300 tabular-nums">{(profile.coin_balance || 0).toLocaleString()}</span>
                  </div>
                  <div
                    aria-label={`${profile.current_streak || 0} Tage Streak`}
                    className="flex items-center gap-1.5 bg-orange-950/50 px-2.5 py-1 rounded-full border border-orange-800/40"
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                    <span className="text-xs font-semibold text-orange-300 tabular-nums">{profile.current_streak || 0}</span>
                  </div>
                </>
              )}
              <button
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Light Mode aktivieren" : "Dark Mode aktivieren"}
                className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                {theme === "dark"
                  ? <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  : <Moon className="w-4 h-4 text-slate-500" aria-hidden="true" />
                }
              </button>
              {user?.role === "admin" && (
                <Link
                  to={createPageUrl("Admin")}
                  aria-label="Admin-Bereich öffnen"
                  className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <Shield className="w-4 h-4 text-slate-300" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Page content with iOS-style directional slide transitions */}
      <main className={`flex-1 overflow-hidden ${!hideNav ? "pb-36" : ""}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentPageName}
            initial={slideDir === "back" ? slideVariants.enterBack : slideVariants.enterForward}
            animate={slideDir === "back" ? slideVariants.centerBack : slideVariants.centerForward}
            exit={slideDir === "back" ? slideVariants.exitBack : slideVariants.exitForward}
            transition={{ duration: 0.28, ease: [0.32, 0, 0.67, 0] }}
            style={{ willChange: "transform, opacity" }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Nav */}
      {!hideNav && (
        <nav
          role="navigation"
          aria-label="Hauptnavigation"
          className="fixed bottom-0 left-0 right-0 z-50"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="bg-card/95 backdrop-blur-xl border-t border-white/8 shadow-2xl w-full">
            <div className="max-w-lg mx-auto flex items-end justify-around px-2 h-[72px]">
              {navItems.map((item) => {
                const isActive = currentPageName === item.page || PAGE_TO_TAB[currentPageName] === item.page;

                if (item.isCenter) {
                  return (
                    <Link
                      key={item.page}
                      to={createPageUrl(item.page)}
                      aria-label={`${item.name}${isActive ? " (aktiv)" : ""}`}
                      aria-current={isActive ? "page" : undefined}
                      className="flex flex-col items-center justify-end gap-1 flex-1 pb-2 -mt-6"
                    >
                      <motion.div
                        whileTap={{ scale: 0.88 }}
                        className={`w-[58px] h-[58px] rounded-2xl flex items-center justify-center shadow-xl transition-all ${
                          isActive
                            ? "bg-violet-500 shadow-violet-500/60"
                            : "bg-gradient-to-br from-violet-600 to-indigo-700 shadow-violet-900/50"
                        }`}
                      >
                        <item.icon className="w-7 h-7 text-white" strokeWidth={2.5} aria-hidden="true" />
                      </motion.div>
                      <span className={`text-[10px] font-bold transition-colors ${isActive ? "text-violet-400" : "text-slate-400"}`}>
                        {item.name}
                      </span>
                    </Link>
                  );
                }

                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    aria-label={`${item.name}${isActive ? " (aktiv)" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    className="flex flex-col items-center justify-end gap-1 flex-1 pb-2 pt-2 min-h-[56px]"
                  >
                    <motion.div
                      whileTap={{ scale: 0.85 }}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                        isActive ? "bg-violet-500/20" : ""
                      }`}
                    >
                      <item.icon
                        className={`w-5 h-5 transition-colors ${isActive ? "text-violet-400" : "text-slate-400"}`}
                        strokeWidth={isActive ? 2.5 : 1.75}
                        aria-hidden="true"
                      />
                    </motion.div>
                    <span className={`text-[10px] font-semibold transition-colors ${isActive ? "text-violet-400" : "text-slate-400"}`}>
                      {item.name}
                    </span>
                    {isActive && (
                      <motion.div
                        layoutId="nav-dot"
                        className="w-1 h-1 rounded-full bg-violet-400"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}