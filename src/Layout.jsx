import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import {
  Home, Target, TrendingUp, ShoppingBag, User, Flame, Coins, Shield
} from "lucide-react";

const navItems = [
  { name: "Home", icon: Home, page: "Home", filledIcon: Home },
  { name: "Challenges", icon: Target, page: "Challenges" },
  { name: "Fortschritt", icon: TrendingUp, page: "SkillTree" },
  { name: "Shop", icon: ShoppingBag, page: "Shop" },
  { name: "Profil", icon: User, page: "Profile" },
];

export default function Layout({ children, currentPageName }) {
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, [currentPageName]);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
      if (profiles.length > 0) setProfile(profiles[0]);
    } catch {}
  };

  const publicPages = ["Landing"];
  if (publicPages.includes(currentPageName)) return <>{children}</>;

  const hideNav = ["Onboarding"].includes(currentPageName);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "rgb(248 247 255)" }}>
      {/* Top Bar */}
      {!hideNav && (
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-100/80">
          <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
            {/* Logo */}
            <Link to={createPageUrl("Home")} className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-sm">
                <Flame className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
              <span className="font-bold text-[15px] tracking-tight text-slate-800">ChallengeUp</span>
            </Link>

            {/* Right side stats */}
            <div className="flex items-center gap-2">
              {profile && (
                <>
                  <div className="flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-xs font-semibold text-amber-700 tabular-nums">{(profile.coin_balance || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-orange-50 px-2.5 py-1 rounded-full border border-orange-100">
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    <span className="text-xs font-semibold text-orange-700 tabular-nums">{profile.current_streak || 0}</span>
                  </div>
                </>
              )}
              {user?.role === "admin" && (
                <Link
                  to={createPageUrl("Admin")}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-slate-500" />
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Page content */}
      <main className={`flex-1 ${!hideNav ? "pb-24" : ""}`}>
        {children}
      </main>

      {/* Bottom Nav */}
      {!hideNav && (
        <nav className="fixed bottom-0 left-0 right-0 z-50">
          <div
            className="bg-white/90 backdrop-blur-xl border-t border-slate-100/80"
            style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          >
            <div className="flex items-stretch justify-around max-w-lg mx-auto px-2 h-16">
              {navItems.map((item) => {
                const isActive = currentPageName === item.page;
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    className="flex flex-col items-center justify-center gap-1 flex-1 relative"
                  >
                    {isActive && (
                      <span className="absolute top-2 w-6 h-0.5 rounded-full bg-violet-500" />
                    )}
                    <item.icon
                      className={`w-5 h-5 transition-colors ${
                        isActive
                          ? "text-violet-600"
                          : "text-slate-400"
                      }`}
                      strokeWidth={isActive ? 2.5 : 1.75}
                    />
                    <span
                      className={`text-[10px] font-medium transition-colors ${
                        isActive ? "text-violet-600" : "text-slate-400"
                      }`}
                    >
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