import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, User, Flame, Star, Trophy, ArrowLeft, Search,
  UserPlus, UserCheck, Clock, Zap, Coins, Users, X
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo } from "@/services/db";
import auth from "@/services/auth";
import moment from "moment";
import "moment/locale/de";

moment.locale("de");

const AVATAR_GRADIENTS = [
  "from-violet-500 to-indigo-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-emerald-500 to-teal-600",
  "from-sky-500 to-cyan-600",
];

function avatarGradient(name = "") {
  const idx = name.charCodeAt(0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[idx] || AVATAR_GRADIENTS[0];
}

function Avatar({ name = "?", size = "md" }) {
  const sizes = { sm: "w-8 h-8 text-sm", md: "w-11 h-11 text-base", lg: "w-16 h-16 text-2xl" };
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br ${avatarGradient(name)} flex items-center justify-center shrink-0`}>
      <span className="font-black text-white">{name[0]?.toUpperCase() || "?"}</span>
    </div>
  );
}

function XPBar({ xp, level }) {
  const xpForLevel = level * 200;
  const currentXP = xp % xpForLevel;
  const pct = Math.min(100, Math.round((currentXP / xpForLevel) * 100));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>Level {level}</span>
        <span>{currentXP}/{xpForLevel} XP</span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function Community() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [allProfiles, setAllProfiles] = useState([]);
  const [friendships, setFriendships] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatWith, setChatWith] = useState(null);
  const [newMsg, setNewMsg] = useState("");
  const [view, setView] = useState("friends"); // "friends" | "discover" | "chat" | "profile"
  const [viewedProfile, setViewedProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);

    const [ap, fs] = await Promise.all([
      base44.entities.UserProfile.list("-total_xp", 100),
      base44.entities.Friendship.list("-created_date", 200),
    ]);
    setAllProfiles(ap.filter(p => p.created_by !== u.email));
    setFriendships(fs);
    setLoading(false);
  };

  // ── Friendship helpers ──────────────────────────────────────────────
  const friendshipWith = (email) =>
    friendships.find(f =>
      (f.requester_email === user?.email && f.recipient_email === email) ||
      (f.recipient_email === user?.email && f.requester_email === email)
    );

  const isFriend = (email) => friendshipWith(email)?.status === "accepted";
  const isPending = (email) => friendshipWith(email)?.status === "pending";

  const sendFriendRequest = async (recipientEmail) => {
    if (!user || friendshipWith(recipientEmail)) return;
    const f = await base44.entities.Friendship.create({
      requester_email: user.email,
      recipient_email: recipientEmail,
      status: "pending",
    });
    setFriendships(prev => [...prev, f]);
  };

  const acceptFriendRequest = async (friendship) => {
    const updated = await base44.entities.Friendship.update(friendship.id, { status: "accepted" });
    setFriendships(prev => prev.map(f => f.id === friendship.id ? updated : f));
  };

  const removeFriend = async (email) => {
    const f = friendshipWith(email);
    if (!f) return;
    await base44.entities.Friendship.delete(f.id);
    setFriendships(prev => prev.filter(x => x.id !== f.id));
  };

  // ── Computed lists ──────────────────────────────────────────────────
  const friends = useMemo(() =>
    allProfiles.filter(p => isFriend(p.created_by)),
  [allProfiles, friendships]);

  const pendingIncoming = useMemo(() =>
    friendships.filter(f => f.recipient_email === user?.email && f.status === "pending"),
  [friendships, user]);

  const suggested = useMemo(() => {
    const existing = new Set(friendships.map(f =>
      f.requester_email === user?.email ? f.recipient_email : f.requester_email
    ));
    return allProfiles.filter(p => !existing.has(p.created_by)).slice(0, 10);
  }, [allProfiles, friendships, user]);

  const filteredDiscover = useMemo(() => {
    if (!searchQuery.trim()) return suggested;
    const q = searchQuery.toLowerCase();
    return allProfiles.filter(p =>
      (p.display_name || "").toLowerCase().includes(q) && !isFriend(p.created_by)
    );
  }, [searchQuery, allProfiles, suggested, friendships]);

  // ── Chat ────────────────────────────────────────────────────────────
  const openChat = async (p) => {
    setChatWith(p);
    setView("chat");
    const [sent, received] = await Promise.all([
      base44.entities.Message.filter({ sender_email: user.email, recipient_email: p.created_by }),
      base44.entities.Message.filter({ sender_email: p.created_by, recipient_email: user.email }),
    ]);
    const all = [...sent, ...received].sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    setMessages(all);
    received.filter(m => !m.read).forEach(m => base44.entities.Message.update(m.id, { read: true }));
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ── Profile View ────────────────────────────────────────────────────
  if (view === "profile" && viewedProfile) {
    const p = viewedProfile;
    const fs = friendshipWith(p.created_by);
    const isMe = p.created_by === user?.email;
    return (
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-4">
        <button onClick={() => setView(view === "profile" ? "friends" : view)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Zurück
        </button>

        {/* Hero card */}
        <div className="bg-card border border-white/10 rounded-3xl p-6 text-center space-y-4">
          <Avatar name={p.display_name || "?"} size="lg" />
          <div>
            <h2 className="text-xl font-black text-foreground">{p.display_name || "Unbekannt"}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{(p.total_xp || 0).toLocaleString()} XP gesamt</p>
          </div>

          <XPBar xp={p.total_xp || 0} level={p.level || 1} />

          <div className="grid grid-cols-3 gap-3 pt-1">
            {[
              { Icon: Star, label: "Level", value: p.level || 1, color: "text-violet-400" },
              { Icon: Flame, label: "Streak", value: p.current_streak || 0, color: "text-orange-400" },
              { Icon: Trophy, label: "Rekord", value: p.best_streak || 0, color: "text-amber-400" },
            ].map(({ Icon, label, value, color }) => (
              <div key={label} className="bg-background rounded-2xl p-3 text-center">
                <Icon className={`w-5 h-5 ${color} mx-auto mb-1`} />
                <p className="text-base font-black text-foreground">{value}</p>
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Goals */}
        {p.goals?.length > 0 && (
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <h3 className="text-sm font-bold text-foreground mb-3">Ziele & Interessen</h3>
            <div className="flex flex-wrap gap-2">
              {p.goals.map(g => (
                <span key={g} className="text-xs px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300">{g}</span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {!isMe && (
          <div className="flex gap-2">
            {!fs && (
              <button onClick={() => { sendFriendRequest(p.created_by); }}
                className="flex-1 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 rounded-2xl text-sm transition-colors">
                <UserPlus className="w-4 h-4" /> Freund hinzufügen
              </button>
            )}
            {fs?.status === "pending" && fs.requester_email === user?.email && (
              <div className="flex-1 flex items-center justify-center gap-2 bg-white/10 text-muted-foreground font-bold py-3 rounded-2xl text-sm">
                <Clock className="w-4 h-4" /> Anfrage gesendet
              </div>
            )}
            {fs?.status === "accepted" && (
              <button onClick={() => removeFriend(p.created_by)}
                className="flex items-center justify-center gap-2 bg-white/8 hover:bg-red-900/30 text-muted-foreground hover:text-red-400 font-semibold px-4 py-3 rounded-2xl text-sm transition-colors">
                <X className="w-4 h-4" />
              </button>
            )}
            {isFriend(p.created_by) && (
              <button onClick={() => openChat(p)}
                className="flex-1 flex items-center justify-center gap-2 bg-card border border-white/10 text-foreground font-bold py-3 rounded-2xl text-sm hover:border-violet-500/40 transition-colors">
                <Send className="w-4 h-4" /> Nachricht
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── Chat View ───────────────────────────────────────────────────────
  if (view === "chat" && chatWith) {
    return (
      <div className="max-w-lg mx-auto flex flex-col h-[calc(100vh-8rem)]">
        <div className="px-4 pt-5 pb-3 flex items-center gap-3 border-b border-white/10">
          <button onClick={() => { setView("friends"); setChatWith(null); setMessages([]); }}
            className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Avatar name={chatWith.display_name || "?"} size="sm" />
          <div>
            <p className="text-sm font-bold text-foreground">{chatWith.display_name || "Nutzer"}</p>
            <p className="text-[10px] text-muted-foreground">Lv. {chatWith.level || 1} · {(chatWith.total_xp || 0).toLocaleString()} XP</p>
          </div>
        </div>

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
                  isMine ? "bg-violet-500 text-white rounded-br-sm" : "bg-card border border-white/10 text-foreground rounded-bl-sm"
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

        <div className="px-4 pb-4 pt-2 flex gap-2 border-t border-white/10">
          <input type="text" placeholder="Nachricht…" value={newMsg}
            onChange={e => setNewMsg(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            className="flex-1 text-sm bg-card border border-white/10 rounded-xl px-4 py-2.5 text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50" />
          <button onClick={sendMessage} disabled={!newMsg.trim()}
            className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center disabled:opacity-40 hover:bg-violet-600 transition-colors">
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    );
  }

  // ── Main View: Friends + Discover tabs ─────────────────────────────
  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      <div>
        <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Melius Community</p>
        <h1 className="text-2xl font-black text-foreground mt-1">Community</h1>
      </div>

      {/* Tabs */}
      <div className="flex bg-card border border-white/10 rounded-2xl p-1 gap-1">
        {[
          { key: "friends", label: "Freunde", icon: Users },
          { key: "discover", label: "Entdecken", icon: Search },
        ].map(t => (
          <button key={t.key} onClick={() => setView(t.key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              view === t.key ? "bg-violet-600 text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}>
            <t.icon className="w-4 h-4" /> {t.label}
            {t.key === "friends" && pendingIncoming.length > 0 && (
              <span className="w-4 h-4 bg-amber-400 text-black text-[9px] font-black rounded-full flex items-center justify-center">
                {pendingIncoming.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── FRIENDS TAB ── */}
      {view === "friends" && (
        <div className="space-y-4">
          {/* Pending incoming requests */}
          {pendingIncoming.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-amber-400 uppercase tracking-widest">Freundschaftsanfragen</p>
              {pendingIncoming.map(f => {
                const requesterProfile = allProfiles.find(p => p.created_by === f.requester_email);
                if (!requesterProfile) return null;
                return (
                  <div key={f.id} className="bg-card border border-amber-700/30 rounded-2xl p-3 flex items-center gap-3">
                    <Avatar name={requesterProfile.display_name || "?"} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{requesterProfile.display_name}</p>
                      <p className="text-xs text-muted-foreground">Lv. {requesterProfile.level || 1}</p>
                    </div>
                    <button onClick={() => acceptFriendRequest(f)}
                      className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition-colors">
                      <UserCheck className="w-3.5 h-3.5" /> Annehmen
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Friends list */}
          {friends.length === 0 && pendingIncoming.length === 0 && (
            <div className="text-center py-12">
              <p className="text-4xl mb-3">👥</p>
              <p className="text-sm font-bold text-foreground">Noch keine Freunde</p>
              <p className="text-xs text-muted-foreground mt-1">Entdecke neue Leute im Tab "Entdecken"</p>
            </div>
          )}

          {friends.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Deine Freunde · {friends.length}</p>
              {friends.map(p => (
                <FriendCard key={p.id} p={p} onProfile={() => { setViewedProfile(p); setView("profile"); }} onChat={() => openChat(p)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── DISCOVER TAB ── */}
      {view === "discover" && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text" placeholder="Nutzer suchen…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-card border border-white/10 rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50 transition-colors"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3.5 top-1/2 -translate-y-1/2">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>

          {/* Results */}
          {filteredDiscover.length === 0 && (
            <div className="text-center py-12">
              <p className="text-3xl mb-2">🔍</p>
              <p className="text-sm text-muted-foreground">Keine Nutzer gefunden.</p>
            </div>
          )}

          {!searchQuery && filteredDiscover.length > 0 && (
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Vorgeschlagene Nutzer</p>
          )}

          <div className="space-y-2">
            <AnimatePresence>
              {filteredDiscover.map((p, i) => {
                const fs = friendshipWith(p.created_by);
                return (
                  <motion.div key={p.id}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-3 hover:border-violet-700/30 transition-all">
                    <button onClick={() => { setViewedProfile(p); setView("profile"); }}>
                      <Avatar name={p.display_name || "?"} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <button onClick={() => { setViewedProfile(p); setView("profile"); }} className="text-left">
                        <p className="text-sm font-bold text-foreground truncate">{p.display_name || "Unbekannt"}</p>
                      </button>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 text-[10px] text-violet-400 font-semibold">
                          <Zap className="w-2.5 h-2.5" /> Lv. {p.level || 1}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] text-orange-400 font-semibold">
                          <Flame className="w-2.5 h-2.5" /> {p.current_streak || 0}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{(p.total_xp || 0).toLocaleString()} XP</span>
                      </div>
                    </div>
                    {!fs ? (
                      <button onClick={() => sendFriendRequest(p.created_by)}
                        className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition-colors shrink-0">
                        <UserPlus className="w-3.5 h-3.5" /> Hinzufügen
                      </button>
                    ) : fs.status === "pending" ? (
                      <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-white/5 px-3 py-2 rounded-xl shrink-0">
                        <Clock className="w-3 h-3" /> Ausstehend
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/40 px-3 py-2 rounded-xl shrink-0">
                        <UserCheck className="w-3 h-3" /> Freunde
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Friend Card ─────────────────────────────────────────────────────────
function FriendCard({ p, onProfile, onChat }) {
  const xpForLevel = (p.level || 1) * 200;
  const currentXP = (p.total_xp || 0) % xpForLevel;
  const pct = Math.min(100, Math.round((currentXP / xpForLevel) * 100));

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-white/10 rounded-2xl p-4 space-y-3 hover:border-violet-700/30 transition-all">
      <div className="flex items-center gap-3">
        <button onClick={onProfile}>
          <Avatar name={p.display_name || "?"} />
        </button>
        <div className="flex-1 min-w-0">
          <button onClick={onProfile} className="text-left w-full">
            <p className="text-sm font-bold text-foreground truncate">{p.display_name || "Unbekannt"}</p>
          </button>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="flex items-center gap-1 text-[10px] text-violet-400 font-semibold">
              <Zap className="w-2.5 h-2.5" /> Lv. {p.level || 1}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-orange-400 font-semibold">
              <Flame className="w-2.5 h-2.5" /> {p.current_streak || 0} Streak
            </span>
            <span className="text-[10px] text-muted-foreground">{(p.total_xp || 0).toLocaleString()} XP</span>
          </div>
        </div>
        <button onClick={onChat}
          className="w-9 h-9 rounded-xl bg-violet-500/15 flex items-center justify-center hover:bg-violet-500/30 transition-colors">
          <Send className="w-3.5 h-3.5 text-violet-400" />
        </button>
      </div>
      {/* XP progress bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>Fortschritt zu Lv. {(p.level || 1) + 1}</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </motion.div>
  );
}