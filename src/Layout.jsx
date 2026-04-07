import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { createPageUrl } from "@/utils";
import { UserProfileRepo } from "@/services/db";
import auth from "@/services/auth";
import { useTheme } from "@/lib/ThemeContext";
import { Home, User, Shield, Sun, Moon, Calendar, Users, Swords, Coins, Flame, ArrowLeft } from "lucide-react";

const navItems = [
  { name: "Kalender",   icon: Calendar,  page: "Planner",    color: "text-emerald-400", activeColor: "text-emerald-300" },
  { name: "Charaktere", icon: Users,     page: "Characters", color: "text-sky-400",     activeColor: "text-sky-300" },
  { name: "Home",       icon: Home,      page: "Home",       color: "text-violet-400",  activeColor: "text-violet-300", isCenter: true },
  { name: "Quests",     icon: Swords,    page: "Quests",     color: "text-orange-400",  activeColor: "text-orange-300" },
  { name: "Profil",     icon: User,      page: "Profile",    color: "text-pink-400",    activeColor: "text-pink-300" },
];

// Root tabs shown in the bottom nav — no back button for these
const ROOT_TABS = new Set(["Home", "Planner", "Characters", "Quests", "Profile"]);

const PAGE_TO_TAB = {
  Home: "Home", Stats: "Home", SkillTree: "Home", Community: "Home",
  Planner: "Planner",
  Characters: "Characters",
  Quests: "Quests", Coach: "Quests", Challenges: "Quests",
  Profile: "Profile", Wallet: "Profile", Coupons: "Profile", Premium: "Profile", Shop: "Profile", Community: "Profile",
};

export default function Layout({ children, currentPageName }) {
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const prevPathRef = useRef(null);
  const [slideDir, setSlideDir] = useState("forward");

  // Determine if this is a child page that should show a back button
  const isChildPage = !ROOT_TABS.has(currentPageName);

  useEffect(() => {
    const prevPath = prevPathRef.current;
    const currPath = location.pathname;

    if (prevPath !== null) {
      const currPage = currPath.replace("/", "") || "Home";
      const prevPage = prevPath.replace("/", "") || "Home";
      const currTab = PAGE_TO_TAB[currPage] ?? currPage;
      const prevTab = PAGE_TO_TAB[prevPage] ?? prevPage;
      if (currTab === prevTab && currPage !== prevPage) {
        setSlideDir(currPath.length < prevPath.length ? "back" : "forward");
      } else {
        setSlideDir("forward");
      }
    }
    prevPathRef.current = location.pathname;
    loadUser();
  }, [location.pathname]);

  useEffect(() => {
    const handlePopState = () => setSlideDir("back");
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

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

      {/* Top header */}
      {!hideNav && (
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-lg mx-auto px-4 flex items-center justify-between" style={{ height: "52px" }}>

            {/* Left: back button for child pages, logo for root pages */}
            {isChildPage ? (
              <button
                onClick={() => navigate(-1)}
                aria-label="Zurück"
                className="flex items-center justify-center w-11 h-11 rounded-xl hover:bg-white/10 transition-colors -ml-1"
              >
                <ArrowLeft className="w-5 h-5 text-foreground" strokeWidth={2.5} />
              </button>
            ) : (
              <Link to="/" className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center">
                  <span className="text-white text-xs font-black">M</span>
                </div>
                <span className="font-bold text-sm text-foreground tracking-tight">Melius</span>
              </Link>
            )}

            {/* Right: stats + theme + admin */}
            <div className="flex items-center gap-1.5">
              {profile && (
                <div className="flex items-center gap-3 mr-1">
                  {(profile.current_streak || 0) > 0 && (
                    <div className="flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-orange-400" />
                      <span className="text-xs font-bold text-foreground tabular-nums">{profile.current_streak}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-semibold text-foreground tabular-nums">{(profile.coin_balance || 0).toLocaleString()}</span>
                  </div>
                </div>
              )}
              {/* Theme toggle — 44×44 touch target */}
              <button
                onClick={toggleTheme}
                aria-label="Theme wechseln"
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
              >
                {theme === "dark"
                  ? <Sun className="w-4 h-4 text-muted-foreground" />
                  : <Moon className="w-4 h-4 text-muted-foreground" />
                }
              </button>
              {user?.role === "admin" && (
                <Link
                  to={createPageUrl("Admin")}
                  aria-label="Admin"
                  className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <Shield className="w-4 h-4 text-muted-foreground" />
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Content */}
      <main className={`flex-1 overflow-y-auto ${!hideNav ? "pb-28" : ""}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ x: slideDir === "back" ? "-8%" : "8%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: slideDir === "back" ? "8%" : "-8%", opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.25, 0.46, 0.45, 0.94] }}
            style={{ willChange: "transform, opacity" }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      {!hideNav && (
        <nav
          aria-label="Hauptnavigation"
          className="fixed bottom-14 left-4 right-4 z-50 max-w-lg mx-auto"
        >
          <div className="bg-card/98 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl shadow-black/40 w-full">
            <div className="flex items-end justify-around h-[64px] px-2">
              {navItems.map((item) => {
                const targetPath = `/${item.page}`;
                const isActive = currentPageName === item.page || PAGE_TO_TAB[currentPageName] === item.page;

                if (item.isCenter) {
                  return (
                    <Link
                      key={item.page}
                      to={targetPath}
                      aria-label={item.name}
                      aria-current={isActive ? "page" : undefined}
                      className="flex flex-col items-center justify-end pb-2 flex-1 -mt-5"
                    >
                      <motion.div
                        whileTap={{ scale: 0.88 }}
                        className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all ${
                          isActive
                            ? "bg-violet-500 shadow-violet-500/60"
                            : "bg-violet-600 shadow-violet-900/50"
                        }`}
                      >
                        <item.icon className="w-7 h-7 text-white" strokeWidth={2.5} />
                      </motion.div>
                      {/* min 12px label */}
                      <span className={`text-[12px] font-bold mt-1.5 transition-colors ${isActive ? "text-violet-300" : "text-slate-500"}`}>
                        {item.name}
                      </span>
                    </Link>
                  );
                }

                return (
                  <Link
                    key={item.page}
                    to={targetPath}
                    aria-label={item.name}
                    aria-current={isActive ? "page" : undefined}
                    className="flex flex-col items-center justify-end pb-2 flex-1 h-full gap-1"
                  >
                    <motion.div whileTap={{ scale: 0.85 }}>
                      <item.icon
                        className={`w-6 h-6 transition-colors ${isActive ? item.activeColor : "text-slate-500"}`}
                        strokeWidth={isActive ? 2.5 : 1.75}
                      />
                    </motion.div>
                    {/* min 12px label */}
                    <span className={`text-[12px] font-semibold transition-colors ${isActive ? item.activeColor : "text-slate-500"}`}>
                      {item.name}
                    </span>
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