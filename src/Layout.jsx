import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Home, Target, Network, ShoppingBag, User, Shield, LogOut, Menu, X, Flame, Coins } from "lucide-react";

const navItems = [
  { name: "Home", icon: Home, page: "Home" },
  { name: "Challenges", icon: Target, page: "Challenges" },
  { name: "Skills", icon: Network, page: "SkillTree" },
  { name: "Shop", icon: ShoppingBag, page: "Shop" },
  { name: "Profil", icon: User, page: "Profile" },
];

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
      if (profiles.length > 0) setProfile(profiles[0]);
    } catch (e) {
      // not logged in
    }
  };

  const publicPages = ["Landing"];
  if (publicPages.includes(currentPageName)) {
    return <>{children}</>;
  }

  const hideNav = ["Onboarding"].includes(currentPageName);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <style>{`
        :root {
          --brand: #6366f1;
          --brand-light: #818cf8;
          --brand-dark: #4f46e5;
          --accent: #f59e0b;
          --success: #10b981;
          --surface: #ffffff;
          --bg: #f8fafc;
        }
      `}</style>

      {/* Top bar */}
      {!hideNav && (
        <header className="bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
          <Link to={createPageUrl("Home")} className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-800 hidden sm:block">ChallengeUp</span>
          </Link>

          <div className="flex items-center gap-3">
            {profile && (
              <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-100">
                <Coins className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-semibold text-amber-700">{profile.coin_balance || 0}</span>
              </div>
            )}
            {profile && (
              <div className="flex items-center gap-2 bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100">
                <Flame className="w-4 h-4 text-orange-500" />
                <span className="text-sm font-semibold text-orange-700">{profile.current_streak || 0}</span>
              </div>
            )}
            {user?.role === "admin" && (
              <Link to={createPageUrl("Admin")} className="p-2 text-slate-400 hover:text-indigo-500 transition-colors">
                <Shield className="w-5 h-5" />
              </Link>
            )}
          </div>
        </header>
      )}

      {/* Main content */}
      <main className={`flex-1 ${!hideNav ? 'pb-20' : ''}`}>
        {children}
      </main>

      {/* Bottom nav */}
      {!hideNav && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 z-50 safe-area-bottom">
          <div className="flex items-center justify-around max-w-lg mx-auto">
            {navItems.map((item) => {
              const isActive = currentPageName === item.page;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={`flex flex-col items-center py-2 px-3 min-w-[64px] transition-colors ${
                    isActive ? "text-indigo-500" : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : ""}`} />
                  <span className="text-[10px] mt-1 font-medium">{item.name}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}