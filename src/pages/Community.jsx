import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo, FriendshipRepo, MessageRepo } from "@/services/db";
import { useAuth } from "@/lib/AuthContext";
import {
  Users, UserPlus, UserCheck, Clock, Send, Search, ArrowLeft,
  Flame, Zap, X, Star, Trophy, Hash
} from "lucide-react";

const AVATAR_GRADIENTS = [
  "from-violet-500 to-indigo-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-emerald-500 to-teal-600",
  "from-sky-500 to-cyan-600",
];

function avatarGradient(name = "") {
  return AVATAR_GRADIENTS[name.charCodeAt(0) % AVATAR_GRADIENTS.length];
}

function Avatar({ name = "?", size = "sm" }) {
  const sizes = { xs: "w-7 h-7 text-xs", sm: "w-9 h-9 text-sm", md: "w-12 h-12 text-base", lg: "w-16 h-16 text-2xl" };
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br ${avatarGradient(name)} flex items-center justify-center shrink-0`}>
      <span className="font-black text-white">{name[0]?.toUpperCase() || "?"}</span>
    </div>
  );
}

// ─── Chat Panel ──────────────────────────────────────────────────────────
function ChatPanel({ chatWith, user, myProfile, onBack }) {
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    // Initial load
    Promise.all([
      MessageRepo.filter({ sender_email: user.email, recipient_email: chatWith.created_by }),
      MessageRepo.filter({ sender_email: chatWith.created_by, recipient_email: user.email }),
    ]).then(([sent, received]) => {
      const all = [...sent, ...received].sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
      setMessages(all);
      received.filter(m => !m.read).forEach(m => MessageRepo.update(m.id, { read: true }));
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });

    // Real-time subscription
    const unsubscribe = base44.entities.Message.subscribe((event) => {
      if (event.type === "create") {
        const msg = event.data;
        const isRelevant =
          (msg.sender_email === user.email && msg.recipient_email === chatWith.created_by) ||
          (msg.sender_email === chatWith.created_by && msg.recipient_email === user.email);
        if (isRelevant) {
          setMessages(prev => {
            if (prev.find(m => m.id === msg.id)) return prev;
            return [...prev, msg].sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
          });
          if (msg.recipient_email === user.email && !msg.read) {
            MessageRepo.update(msg.id, { read: true });
          }
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
        }
      }
    });

    return () => unsubscribe();
  }, [chatWith, user]);

  const sendMessage = async () => {
    if (!newMsg.trim()) return;
    const text = newMsg.trim();
    setNewMsg("");
    await MessageRepo.create({
      sender_email: user.email,
      sender_name: myProfile?.display_name || user.full_name,
      recipient_email: chatWith.created_by,
      content: text,
      read: false,
    });
    // Subscription handles adding the message to state
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center gap-2 pb-3 border-b border-white/10 mb-3 shrink-0">
        <button onClick={onBack} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <Avatar name={chatWith.display_name || "?"} size="xs" />
        <div>
          <p className="text-sm font-bold text-foreground">{chatWith.display_name || "Nutzer"}</p>
          {chatWith.user_id && (
            <p className="text-[12px] text-muted-foreground flex items-center gap-0.5"><Hash className="w-2.5 h-2.5" />{chatWith.user_id}</p>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar pr-1">
        {messages.length === 0 && (
          <div className="text-center py-10">
            <p className="text-3xl mb-1">💬</p>
            <p className="text-sm text-muted-foreground">Schreib eine Nachricht!</p>
          </div>
        )}
        {messages.map(msg => {
          const isMine = msg.sender_email === user.email;
          return (
            <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm ${
                isMine ? "bg-violet-500 text-white rounded-br-sm" : "bg-card border border-white/10 text-foreground rounded-bl-sm"
              }`}>
                <p>{msg.content}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 pt-3 border-t border-white/10 mt-3 shrink-0">
        <input type="text" placeholder="Nachricht…" value={newMsg}
          onChange={e => setNewMsg(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          className="flex-1 text-sm bg-card border border-white/10 rounded-xl px-3 py-2.5 text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50" />
        <button onClick={sendMessage} disabled={!newMsg.trim()}
          className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center disabled:opacity-40 hover:bg-violet-600 transition-colors shrink-0">
          <Send className="w-4 h-4 text-white" />
        </button>
      </div>
    </div>
  );
}

// ─── Friend Profile ──────────────────────────────────────────────────────
function FriendProfilePanel({ friend, myProfile, friendships, user, onBack, onChat, onSendRequest, onAccept }) {
  const p = friend;
  const fs = friendships.find(f =>
    (f.requester_email === user?.email && f.recipient_email === p.created_by) ||
    (f.recipient_email === user?.email && f.requester_email === p.created_by)
  );
  const isAccepted = fs?.status === "accepted";

  const compareStats = [
    { label: "Level", myVal: myProfile?.level || 1, theirVal: p.level || 1, icon: Star, color: "text-violet-400" },
    { label: "Streak", myVal: myProfile?.current_streak || 0, theirVal: p.current_streak || 0, icon: Flame, color: "text-orange-400" },
    { label: "Rekord", myVal: myProfile?.best_streak || 0, theirVal: p.best_streak || 0, icon: Trophy, color: "text-amber-400" },
    { label: "XP", myVal: myProfile?.total_xp || 0, theirVal: p.total_xp || 0, icon: Zap, color: "text-indigo-400" },
  ];

  return (
    <motion.div initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}
      className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Zurück
      </button>

      <div className="bg-card border border-white/10 rounded-2xl p-5 text-center space-y-3">
        <Avatar name={p.display_name || "?"} size="lg" />
        <div>
          <p className="font-black text-foreground text-lg">{p.display_name || "Unbekannt"}</p>
          {p.user_id && (
            <p className="text-xs text-muted-foreground flex items-center justify-center gap-1 mt-0.5">
              <Hash className="w-3 h-3" />{p.user_id}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-1">{(p.total_xp || 0).toLocaleString()} XP · Level {p.level || 1}</p>
        </div>
        <div className="flex gap-2 justify-center">
          {!fs && (
            <button onClick={() => onSendRequest(p.created_by)}
              className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors">
              <UserPlus className="w-4 h-4" /> Freund hinzufügen
            </button>
          )}
          {fs?.status === "pending" && fs.requester_email === user?.email && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground bg-white/8 px-4 py-2 rounded-xl">
              <Clock className="w-4 h-4" /> Ausstehend
            </span>
          )}
          {fs?.status === "pending" && fs.recipient_email === user?.email && (
            <button onClick={() => onAccept(fs)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors">
              <UserCheck className="w-4 h-4" /> Annehmen
            </button>
          )}
          {isAccepted && (
            <button onClick={() => onChat(p)}
              className="flex items-center gap-1.5 bg-violet-500/20 border border-violet-500/30 text-violet-300 text-sm font-bold px-4 py-2 rounded-xl hover:bg-violet-500/30 transition-colors">
              <Send className="w-4 h-4" /> Chatten
            </button>
          )}
        </div>
      </div>

      {isAccepted && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Vergleich</p>
          {compareStats.map(({ label, myVal, theirVal, icon: Icon, color }) => {
            const iWin = myVal >= theirVal;
            return (
              <div key={label} className="bg-card border border-white/10 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon className={`w-3.5 h-3.5 ${color}`} />
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{label}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black w-10 text-right ${iWin ? "text-violet-300" : "text-muted-foreground"}`}>{myVal.toLocaleString()}</span>
                  <div className="flex-1 flex gap-0.5">
                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden flex justify-end">
                      <div className={`h-full rounded-full transition-all ${iWin ? "bg-violet-500" : "bg-white/20"}`}
                        style={{ width: `${Math.min(100, myVal / (Math.max(myVal, theirVal) || 1) * 100)}%` }} />
                    </div>
                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${!iWin ? "bg-amber-500" : "bg-white/20"}`}
                        style={{ width: `${Math.min(100, theirVal / (Math.max(myVal, theirVal) || 1) * 100)}%` }} />
                    </div>
                  </div>
                  <span className={`text-xs font-black w-10 ${!iWin ? "text-amber-300" : "text-muted-foreground"}`}>{theirVal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[12px] text-muted-foreground mt-0.5">
                  <span>Du</span><span>{p.display_name?.split(" ")[0]}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────
export default function Community() {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const [user, setUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [allProfiles, setAllProfiles] = useState([]);
  const [friendships, setFriendships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("friends");
  const [view, setView] = useState("list");
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchId, setSearchId] = useState("");

  useEffect(() => {
    if (!authUser) return;
    (async () => {
      const u = authUser;
      setUser(u);
      const [profiles, fs, myP] = await Promise.all([
        UserProfileRepo.list("-total_xp", 100),
        FriendshipRepo.list("-created_date", 200),
        UserProfileRepo.filter({ created_by: u.email }),
      ]);
      setAllProfiles(profiles.filter(p => p.created_by !== u.email));
      setMyProfile(myP[0] ?? null);
      setFriendships(fs);
      setLoading(false);
    })();
  }, []);

  const friendshipWith = (email) =>
    friendships.find(f =>
      (f.requester_email === user?.email && f.recipient_email === email) ||
      (f.recipient_email === user?.email && f.requester_email === email)
    );

  const friends = useMemo(() => allProfiles.filter(p => friendshipWith(p.created_by)?.status === "accepted"), [allProfiles, friendships]);
  const pendingIncoming = useMemo(() => friendships.filter(f => f.recipient_email === user?.email && f.status === "pending"), [friendships, user]);

  const suggested = useMemo(() => {
    const existing = new Set(friendships.map(f =>
      f.requester_email === user?.email ? f.recipient_email : f.requester_email
    ));
    return allProfiles.filter(p => !existing.has(p.created_by));
  }, [allProfiles, friendships, user]);

  const filteredDiscover = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const idQ = searchId.trim().toLowerCase();
    if (idQ) return allProfiles.filter(p => (p.user_id || "").toLowerCase() === idQ);
    if (!q) return suggested.slice(0, 10);
    return allProfiles.filter(p => (p.display_name || "").toLowerCase().includes(q));
  }, [searchQuery, searchId, suggested, allProfiles]);

  const sendFriendRequest = async (recipientEmail) => {
    if (friendshipWith(recipientEmail)) return;
    const f = await FriendshipRepo.create({ requester_email: user.email, recipient_email: recipientEmail, status: "pending" });
    setFriendships(prev => [...prev, f]);
  };

  const acceptFriendRequest = async (fs) => {
    const updated = await FriendshipRepo.update(fs.id, { status: "accepted" });
    setFriendships(prev => prev.map(f => f.id === fs.id ? updated : f));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 flex flex-col" style={{ minHeight: "calc(100vh - 80px)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5 shrink-0">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </button>
        <div className="flex-1">
          <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Sozial</p>
          <h1 className="text-2xl font-black text-foreground">Community</h1>
        </div>
        {pendingIncoming.length > 0 && (
          <span className="w-6 h-6 bg-amber-400 text-black text-xs font-black rounded-full flex items-center justify-center">
            {pendingIncoming.length}
          </span>
        )}
      </div>

      {/* Meine ID */}
      {myProfile?.user_id && (
        <div className="bg-violet-950/40 border border-violet-700/30 rounded-2xl px-4 py-3 mb-4 flex items-center gap-2 shrink-0">
          <Hash className="w-4 h-4 text-violet-400" />
          <div>
            <p className="text-[12px] text-violet-400 font-bold uppercase tracking-wider">Deine ID</p>
            <p className="text-sm font-black text-foreground">{myProfile.user_id}</p>
          </div>
        </div>
      )}

      {/* Chat fullscreen view */}
      {view === "chat" && selectedProfile && (
        <div className="flex flex-col flex-1 min-h-0">
          <ChatPanel
            chatWith={selectedProfile}
            user={user}
            myProfile={myProfile}
            onBack={() => setView("profile")}
          />
        </div>
      )}

      {view !== "chat" && (
        <>
          {/* Tabs */}
          <div className="flex gap-2 mb-4 shrink-0">
            {[
              { key: "friends", label: `Freunde (${friends.length})` },
              { key: "discover", label: "Entdecken" },
            ].map(t => (
              <button key={t.key} onClick={() => { setTab(t.key); setView("list"); setSelectedProfile(null); }}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  tab === t.key ? "bg-violet-600 text-white" : "text-muted-foreground hover:text-foreground bg-card border border-white/10"
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* Profile detail */}
            {view === "profile" && selectedProfile && (
              <FriendProfilePanel
                key="profile"
                friend={selectedProfile}
                myProfile={myProfile}
                friendships={friendships}
                user={user}
                onBack={() => { setView("list"); setSelectedProfile(null); }}
                onChat={(p) => { setSelectedProfile(p); setView("chat"); }}
                onSendRequest={sendFriendRequest}
                onAccept={acceptFriendRequest}
              />
            )}

            {/* Friends list */}
            {view === "list" && tab === "friends" && (
              <motion.div key="friends" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                {pendingIncoming.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-amber-400 uppercase tracking-widest">Anfragen</p>
                    {pendingIncoming.map(f => {
                      const rp = allProfiles.find(p => p.created_by === f.requester_email);
                      if (!rp) return null;
                      return (
                        <div key={f.id} className="flex items-center gap-3 bg-amber-950/30 border border-amber-700/30 rounded-xl p-3">
                          <Avatar name={rp.display_name || "?"} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">{rp.display_name}</p>
                            {rp.user_id && <p className="text-[12px] text-muted-foreground">#{rp.user_id}</p>}
                          </div>
                          <button onClick={() => acceptFriendRequest(f)}
                            className="flex items-center gap-1 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors">
                            <UserCheck className="w-3 h-3" /> Annehmen
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {friends.length === 0 && pendingIncoming.length === 0 && (
                  <div className="text-center py-16">
                    <p className="text-4xl mb-2">👥</p>
                    <p className="text-sm font-bold text-foreground">Noch keine Freunde</p>
                    <p className="text-xs text-muted-foreground mt-1">Entdecke Nutzer im Tab "Entdecken"</p>
                  </div>
                )}

                {friends.map(p => (
                  <div key={p.id} className="flex items-center gap-3 bg-card border border-white/10 rounded-xl p-3">
                    <button onClick={() => { setSelectedProfile(p); setView("profile"); }}>
                      <Avatar name={p.display_name || "?"} size="sm" />
                    </button>
                    <button onClick={() => { setSelectedProfile(p); setView("profile"); }} className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-bold text-foreground truncate">{p.display_name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[12px] text-violet-400 font-semibold">Lv. {p.level || 1}</span>
                        <span className="flex items-center gap-0.5 text-[12px] text-orange-400 font-semibold">
                        <Flame className="w-2.5 h-2.5" />{p.current_streak || 0}
                        </span>
                        {p.user_id && <span className="text-[12px] text-muted-foreground">#{p.user_id}</span>}
                      </div>
                    </button>
                    <button onClick={() => { setSelectedProfile(p); setView("chat"); }}
                      className="w-9 h-9 rounded-xl bg-violet-500/15 flex items-center justify-center hover:bg-violet-500/30 transition-colors">
                      <Send className="w-3.5 h-3.5 text-violet-400" />
                    </button>
                  </div>
                ))}
              </motion.div>
            )}

            {/* Discover list */}
            {view === "list" && tab === "discover" && (
              <motion.div key="discover" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input type="text" placeholder="Nach Name suchen…" value={searchQuery}
                      onChange={e => { setSearchQuery(e.target.value); setSearchId(""); }}
                      className="w-full bg-card border border-white/10 rounded-xl pl-10 pr-8 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50" />
                    {searchQuery && <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-muted-foreground" /></button>}
                  </div>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input type="text" placeholder="Nach Nutzer-ID suchen…" value={searchId}
                      onChange={e => { setSearchId(e.target.value); setSearchQuery(""); }}
                      className="w-full bg-card border border-white/10 rounded-xl pl-10 pr-8 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50" />
                    {searchId && <button onClick={() => setSearchId("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-muted-foreground" /></button>}
                  </div>
                </div>

                {filteredDiscover.length === 0 && (
                  <div className="text-center py-16">
                    <p className="text-xs text-muted-foreground">Keine Nutzer gefunden.</p>
                  </div>
                )}

                {filteredDiscover.map(p => {
                  const fs = friendshipWith(p.created_by);
                  return (
                    <div key={p.id} className="flex items-center gap-3 bg-card border border-white/10 rounded-xl p-3">
                      <button onClick={() => { setSelectedProfile(p); setView("profile"); }}>
                        <Avatar name={p.display_name || "?"} size="sm" />
                      </button>
                      <button onClick={() => { setSelectedProfile(p); setView("profile"); }} className="flex-1 min-w-0 text-left">
                        <p className="text-sm font-bold text-foreground truncate">{p.display_name}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-muted-foreground">{(p.total_xp || 0).toLocaleString()} XP · Lv. {p.level || 1}</span>
                          {p.user_id && <span className="text-[12px] text-violet-400 font-semibold">#{p.user_id}</span>}
                        </div>
                      </button>
                      {!fs ? (
                        <button onClick={() => sendFriendRequest(p.created_by)}
                          className="flex items-center gap-1 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors shrink-0">
                          <UserPlus className="w-3 h-3" /> Hinzufügen
                        </button>
                      ) : fs.status === "pending" ? (
                        <span className="text-xs text-muted-foreground bg-white/5 px-3 py-2 rounded-lg shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Ausstehend
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-400 bg-emerald-950/30 px-3 py-2 rounded-lg shrink-0 flex items-center gap-1">
                          <UserCheck className="w-3 h-3" /> Freunde
                        </span>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}