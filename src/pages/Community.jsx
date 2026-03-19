import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, User, Flame, Star, Trophy, ChevronRight, ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo } from "@/services/db";
import auth from "@/services/auth";
import moment from "moment";
import "moment/locale/de";

moment.locale("de");

export default function Community() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatWith, setChatWith] = useState(null); // { email, name, profile }
  const [newMsg, setNewMsg] = useState("");
  const [view, setView] = useState("users"); // "users" | "chat" | "profile"
  const [viewedProfile, setViewedProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);

    // Load all user profiles (other users)
    const allProfiles = await base44.entities.UserProfile.list("-total_xp", 50);
    setAllUsers(allProfiles.filter(p => p.created_by !== u.email));
    setLoading(false);
  };

  const openChat = async (otherUser) => {
    setChatWith(otherUser);
    setView("chat");
    loadMessages(otherUser.created_by);
  };

  const loadMessages = async (otherEmail) => {
    if (!user) return;
    const sent = await base44.entities.Message.filter({ sender_email: user.email, recipient_email: otherEmail });
    const received = await base44.entities.Message.filter({ sender_email: otherEmail, recipient_email: user.email });
    const all = [...sent, ...received].sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    setMessages(all);

    // Mark as read
    received.filter(m => !m.read).forEach(m =>
      base44.entities.Message.update(m.id, { read: true })
    );

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  const sendMessage = async () => {
    if (!newMsg.trim() || !chatWith || !user) return;
    const msg = await base44.entities.Message.create({
      sender_email: user.email,
      sender_name: profile?.display_name || user.full_name,
      recipient_email: chatWith.created_by,
      content: newMsg.trim(),
      read: false,
    });
    setMessages(prev => [...prev, msg]);
    setNewMsg("");
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const openProfile = (p) => {
    setViewedProfile(p);
    setView("profile");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ── Profile View ────────────────────────────────────────────────
  if (view === "profile" && viewedProfile) {
    const lvl = viewedProfile.level || 1;
    const xp = viewedProfile.total_xp || 0;
    const streak = viewedProfile.current_streak || 0;
    const coins = viewedProfile.coin_balance || 0;
    return (
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
        <button onClick={() => setView("users")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Zurück
        </button>
        <div className="bg-card border border-white/10 rounded-2xl p-6 text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center mx-auto">
            <span className="text-2xl font-black text-white">{(viewedProfile.display_name || "?")[0].toUpperCase()}</span>
          </div>
          <div>
            <h2 className="text-xl font-black text-foreground">{viewedProfile.display_name || "Unbekannt"}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Level {lvl} · {xp.toLocaleString()} XP</p>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: Star, label: "Level", value: lvl, color: "text-violet-400" },
              { icon: Flame, label: "Streak", value: streak, color: "text-orange-400" },
              { icon: Trophy, label: "Rekord", value: viewedProfile.best_streak || 0, color: "text-amber-400" },
            ].map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="bg-background rounded-xl p-3 text-center">
                <Icon className={`w-5 h-5 ${color} mx-auto mb-1`} />
                <p className="text-base font-black text-foreground">{value}</p>
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
        {/* Goals */}
        {viewedProfile.goals?.length > 0 && (
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <h3 className="text-sm font-bold text-foreground mb-3">Ziele</h3>
            <div className="flex flex-wrap gap-2">
              {viewedProfile.goals.map(g => (
                <span key={g} className="text-xs px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300">{g}</span>
              ))}
            </div>
          </div>
        )}
        <button
          onClick={() => openChat(viewedProfile)}
          className="w-full bg-gradient-to-r from-violet-500 to-indigo-600 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" /> Nachricht senden
        </button>
      </div>
    );
  }

  // ── Chat View ────────────────────────────────────────────────────
  if (view === "chat" && chatWith) {
    return (
      <div className="max-w-lg mx-auto flex flex-col h-[calc(100vh-8rem)]">
        {/* Chat Header */}
        <div className="px-4 pt-5 pb-3 flex items-center gap-3 border-b border-white/10">
          <button onClick={() => { setView("users"); setChatWith(null); setMessages([]); }}
            className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <span className="text-sm font-black text-white">{(chatWith.display_name || "?")[0].toUpperCase()}</span>
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">{chatWith.display_name || "Nutzer"}</p>
            <p className="text-[10px] text-muted-foreground">Level {chatWith.level || 1}</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar">
          {messages.length === 0 && (
            <div className="text-center py-10">
              <p className="text-4xl mb-2">💬</p>
              <p className="text-sm text-muted-foreground">Schreib eine Nachricht!</p>
            </div>
          )}
          {messages.map(msg => {
            const isMine = msg.sender_email === user?.email;
            return (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-sm ${
                  isMine
                    ? "bg-violet-500 text-white rounded-br-sm"
                    : "bg-card border border-white/10 text-foreground rounded-bl-sm"
                }`}>
                  <p>{msg.content}</p>
                  <p className={`text-[10px] mt-1 ${isMine ? "text-violet-200" : "text-muted-foreground"}`}>
                    {moment(msg.created_date).format("HH:mm")}
                  </p>
                </div>
              </motion.div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-4 pb-4 pt-2 flex gap-2 border-t border-white/10">
          <input
            type="text"
            placeholder="Nachricht…"
            value={newMsg}
            onChange={e => setNewMsg(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            className="flex-1 text-sm bg-card border border-white/10 rounded-xl px-4 py-2.5 text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50"
          />
          <button
            onClick={sendMessage}
            disabled={!newMsg.trim()}
            className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center disabled:opacity-40 hover:bg-violet-600 transition-colors"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    );
  }

  // ── Users List ───────────────────────────────────────────────────
  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      <div>
        <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Melius Community</p>
        <h1 className="text-2xl font-bold text-foreground mt-1">Community</h1>
      </div>

      {allUsers.length === 0 && (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">🌍</p>
          <p className="text-sm text-muted-foreground">Noch keine anderen Nutzer gefunden.</p>
        </div>
      )}

      <div className="space-y-2">
        {allUsers.map(p => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-3">
            {/* Avatar */}
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shrink-0">
              <span className="text-base font-black text-white">{(p.display_name || "?")[0].toUpperCase()}</span>
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground truncate">{p.display_name || "Unbekannt"}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-violet-400 font-semibold">Lv. {p.level || 1}</span>
                <span className="text-[10px] text-muted-foreground">·</span>
                <Flame className="w-3 h-3 text-orange-400" />
                <span className="text-[10px] text-muted-foreground">{p.current_streak || 0} Streak</span>
              </div>
            </div>
            {/* Actions */}
            <div className="flex items-center gap-1.5">
              <button onClick={() => openProfile(p)}
                className="w-8 h-8 rounded-xl bg-violet-500/15 flex items-center justify-center hover:bg-violet-500/30 transition-colors">
                <User className="w-3.5 h-3.5 text-violet-400" />
              </button>
              <button onClick={() => openChat(p)}
                className="w-8 h-8 rounded-xl bg-violet-500/15 flex items-center justify-center hover:bg-violet-500/30 transition-colors">
                <Send className="w-3.5 h-3.5 text-violet-400" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}