/**
 * Reward Handler – zentrale Logik für Challenge-Abschluss und Belohnungen
 * Klar von UI getrennt, leicht exportierbar und testbar.
 */

import {
  DailyChallengeRepo,
  UserProfileRepo,
  TransactionRepo,
  SkillProgressRepo,
} from "@/services/db";
import { base44 } from "@/api/base44Client";
import { getCharactersForLevel } from "@/lib/characters";

/**
 * Schließt eine Challenge ab und vergibt alle Belohnungen.
 */
export async function completeChallenge({ challenge, profile, user, today }) {
  if (!challenge || !profile || !user) throw new Error("Missing parameters");
  if (challenge.status === "completed") return profile;

  const streakBonus = Math.min((profile.current_streak || 0) * 0.05, 0.5);
  const coins = Math.round((challenge.coin_reward || 10) * (1 + streakBonus));
  const xp = challenge.xp_reward || 15;

  await DailyChallengeRepo.update(challenge.id, {
    status: "completed",
    completed_at: new Date().toISOString(),
    coin_reward: coins,
  });

  const isFirstToday = profile.last_completed_date !== today;
  const newStreak = isFirstToday ? (profile.current_streak || 0) + 1 : (profile.current_streak || 0);
  const newBestStreak = Math.max(newStreak, profile.best_streak || 0);
  const newTotalXp = (profile.total_xp || 0) + xp;
  const newLevel = Math.floor(newTotalXp / 500) + 1;

  const updatedProfile = {
    ...profile,
    coin_balance: (profile.coin_balance || 0) + coins,
    total_xp: newTotalXp,
    level: newLevel,
    current_streak: newStreak,
    best_streak: newBestStreak,
    last_completed_date: today,
  };

  await UserProfileRepo.update(profile.id, {
    coin_balance: updatedProfile.coin_balance,
    total_xp: updatedProfile.total_xp,
    level: updatedProfile.level,
    current_streak: updatedProfile.current_streak,
    best_streak: updatedProfile.best_streak,
    last_completed_date: today,
  });

  await TransactionRepo.create({
    user_email: user.email,
    type: "earn",
    amount: coins,
    reason: `Challenge: ${challenge.title}`,
    related_id: challenge.id,
  });

  const category = challenge.category;
  if (category) {
    const sp = await SkillProgressRepo.filter({ user_email: user.email, category });
    if (sp.length > 0) {
      const newSkillXp = (sp[0].xp || 0) + xp;
      await SkillProgressRepo.update(sp[0].id, { xp: newSkillXp, level: Math.floor(newSkillXp / 100) });
    } else {
      await SkillProgressRepo.create({ user_email: user.email, node_id: category, category, xp, level: 0 });
    }
  }

  // Level-Up Belohnungen
  const oldLevel = profile.level || 1;
  const levelRewards = [];
  if (newLevel > oldLevel) {
    for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
      const levelCoins = lvl * 50;
      updatedProfile.coin_balance = (updatedProfile.coin_balance || 0) + levelCoins;
      await UserProfileRepo.update(profile.id, { coin_balance: updatedProfile.coin_balance });
      await TransactionRepo.create({
        user_email: user.email, type: "earn", amount: levelCoins,
        reason: `🎉 Level-Up! Level ${lvl} erreicht`,
      });
      levelRewards.push({ type: "coins", amount: levelCoins, level: lvl });

      const levelChars = getCharactersForLevel(lvl);
      for (const char of levelChars) {
        const alreadyOwned = await base44.entities.UserCharacter.filter({ user_email: user.email, character_id: char.id });
        if (alreadyOwned.length === 0) {
          await base44.entities.UserCharacter.create({
            user_email: user.email,
            character_id: char.id,
            character_name: char.name,
            rarity: char.rarity,
            evolution_stage: char.stage,
            obtained_via: "level_reward",
            bond_xp: 0, quests_together: 0, minutes_together: 0,
          });
          levelRewards.push({ type: "character", name: char.name, level: lvl });
        }
      }
    }
  }

  // Bond XP für aktiven Begleiter
  if (profile.active_companion_id) {
    const companionRecords = await base44.entities.UserCharacter.filter({ user_email: user.email });
    const companion = companionRecords.find(c => c.id === profile.active_companion_id);
    if (companion) {
      await base44.entities.UserCharacter.update(companion.id, {
        bond_xp: (companion.bond_xp || 0) + 1,
        quests_together: (companion.quests_together || 0) + 1,
        minutes_together: (companion.minutes_together || 0) + Math.round((challenge.estimated_minutes || 10)),
      });
    }
  }

  return { updatedProfile, coinsEarned: coins, xpEarned: xp, levelRewards, newLevel, oldLevel };
}

/**
 * Setzt eine Challenge auf "in_progress"
 */
export async function startChallenge(challengeId) {
  await DailyChallengeRepo.update(challengeId, { status: "in_progress" });
}