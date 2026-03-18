/**
 * Reward Handler – zentrale Logik für Challenge-Abschluss und Belohnungen
 * Klar von UI getrennt, leicht exportierbar und testbar.
 */

import { base44 } from "@/api/base44Client";

/**
 * Schließt eine Challenge ab und vergibt alle Belohnungen.
 * Gibt das aktualisierte Profil zurück.
 */
export async function completeChallenge({ challenge, profile, user, today }) {
  if (!challenge || !profile || !user) throw new Error("Missing parameters");
  if (challenge.status === "completed") return profile; // Idempotent

  // Streak-Bonus: max +50%
  const streakBonus = Math.min((profile.current_streak || 0) * 0.05, 0.5);
  const coins = Math.round((challenge.coin_reward || 10) * (1 + streakBonus));
  const xp = challenge.xp_reward || 15;

  // 1. Challenge als abgeschlossen markieren
  await base44.entities.DailyChallenge.update(challenge.id, {
    status: "completed",
    completed_at: new Date().toISOString(),
    coin_reward: coins, // gespeicherter tatsächlicher Reward
  });

  // 2. Streak berechnen
  const isFirstToday = profile.last_completed_date !== today;
  const newStreak = isFirstToday ? (profile.current_streak || 0) + 1 : (profile.current_streak || 0);
  const newBestStreak = Math.max(newStreak, profile.best_streak || 0);

  // 3. Level berechnen (einfache Formel: alle 500 XP ein Level)
  const newTotalXp = (profile.total_xp || 0) + xp;
  const newLevel = Math.floor(newTotalXp / 500) + 1;

  // 4. UserProfile aktualisieren
  const updatedProfile = {
    ...profile,
    coin_balance: (profile.coin_balance || 0) + coins,
    total_xp: newTotalXp,
    level: newLevel,
    current_streak: newStreak,
    best_streak: newBestStreak,
    last_completed_date: today,
  };
  await base44.entities.UserProfile.update(profile.id, {
    coin_balance: updatedProfile.coin_balance,
    total_xp: updatedProfile.total_xp,
    level: updatedProfile.level,
    current_streak: updatedProfile.current_streak,
    best_streak: updatedProfile.best_streak,
    last_completed_date: today,
  });

  // 5. Transaktion loggen
  await base44.entities.Transaction.create({
    user_email: user.email,
    type: "earn",
    amount: coins,
    reason: `Challenge: ${challenge.title}`,
    related_id: challenge.id,
  });

  // 6. SkillProgress aktualisieren
  const category = challenge.category;
  if (category) {
    const sp = await base44.entities.SkillProgress.filter({
      user_email: user.email,
      category,
    });
    if (sp.length > 0) {
      const newSkillXp = (sp[0].xp || 0) + xp;
      await base44.entities.SkillProgress.update(sp[0].id, {
        xp: newSkillXp,
        level: Math.floor(newSkillXp / 100),
      });
    } else {
      await base44.entities.SkillProgress.create({
        user_email: user.email,
        node_id: category,
        category,
        xp,
        level: 0,
      });
    }
  }

  return { updatedProfile, coinsEarned: coins, xpEarned: xp };
}

/**
 * Setzt eine Challenge auf "in_progress"
 */
export async function startChallenge(challengeId) {
  await base44.entities.DailyChallenge.update(challengeId, {
    status: "in_progress",
  });
}