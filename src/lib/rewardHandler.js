/**
 * Reward Handler
 * Zentrale Logik für Quest-Abschluss, Belohnungen, Achievements, Wochenziele.
 */
import {
  DailyChallengeRepo,
  UserProfileRepo,
  TransactionRepo,
  SkillProgressRepo,
  UserCharacterRepo,
  QuestRepo,
} from "@/services/db";
import { base44 } from "@/api/base44Client";
import { getCharactersForLevel } from "@/lib/characters";
import { checkNewAchievements } from "@/lib/achievements";
import { rollRareBonus, getCurrentWeekKey } from "@/lib/weeklyGoals";

/**
 * Schließt eine Quest ab und vergibt alle Belohnungen.
 * Gibt zurück: { updatedProfile, coinsEarned, xpEarned, levelRewards, newLevel, oldLevel, newAchievements, rareBonus }
 */
export async function completeChallenge({ challenge, profile, user, today }) {
  if (!challenge || !profile || !user) throw new Error("Missing parameters");
  if (challenge.status === "completed") return { updatedProfile: profile };

  const streakBonus = Math.min((profile.current_streak || 0) * 0.05, 0.5);
  let coins = Math.round((challenge.coin_reward || 10) * (1 + streakBonus));
  let xp = challenge.xp_reward || 15;

  // Seltener Bonus
  const rareBonus = rollRareBonus({ difficulty: challenge.difficulty, streak: profile.current_streak || 0 });
  if (rareBonus) {
    if (rareBonus.type === "coins") coins += rareBonus.amount;
    else if (rareBonus.type === "xp") xp += rareBonus.amount;
  }

  // Quest / Challenge als completed markieren
  const repo = challenge._source === "quest" ? QuestRepo : DailyChallengeRepo;
  await repo.update(challenge.id, {
    status: "completed",
    completed_at: new Date().toISOString(),
    coin_reward: coins,
  });

  const isFirstToday = profile.last_completed_date !== today;
  const newStreak = isFirstToday ? (profile.current_streak || 0) + 1 : (profile.current_streak || 0);
  const newBestStreak = Math.max(newStreak, profile.best_streak || 0);
  const newTotalXp = (profile.total_xp || 0) + xp;
  const newLevel = Math.floor(newTotalXp / 500) + 1;
  const oldLevel = profile.level || 1;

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
    reason: `Quest: ${challenge.title}`,
    related_id: challenge.id,
  });

  // Skill XP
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
  const levelRewards = [];
  if (newLevel > oldLevel) {
    for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
      const levelCoins = lvl * 2500;
      updatedProfile.coin_balance += levelCoins;
      await UserProfileRepo.update(profile.id, { coin_balance: updatedProfile.coin_balance });
      await TransactionRepo.create({
        user_email: user.email, type: "earn", amount: levelCoins,
        reason: `🎉 Level-Up! Level ${lvl} erreicht`,
      });
      levelRewards.push({ type: "coins", amount: levelCoins, level: lvl });

      const levelChars = getCharactersForLevel(lvl);
      for (const char of levelChars) {
        const alreadyOwned = await UserCharacterRepo.filter({ user_email: user.email, character_id: char.id });
        if (alreadyOwned.length === 0) {
          await UserCharacterRepo.create({
            user_email: user.email, character_id: char.id, character_name: char.name,
            rarity: char.rarity, evolution_stage: char.stage, obtained_via: "level_reward",
            bond_xp: 0, quests_together: 0, minutes_together: 0,
          });
          levelRewards.push({ type: "character", name: char.name, level: lvl });
        }
      }
    }
  }

  // Bond XP für Begleiter
  if (profile.active_companion_id) {
    const companions = await UserCharacterRepo.filter({ user_email: user.email });
    const companion = companions.find(c => c.id === profile.active_companion_id);
    if (companion) {
      await UserCharacterRepo.update(companion.id, {
        bond_xp: (companion.bond_xp || 0) + 1,
        quests_together: (companion.quests_together || 0) + 1,
        minutes_together: (companion.minutes_together || 0) + Math.round(challenge.estimated_minutes || challenge.duration_minutes || 10),
      });
    }
  }

  // ── Achievement Check ─────────────────────────────────────────────────
  const allCompleted = await QuestRepo.filter({ user_email: user.email, status: "completed" });
  const allChallenges = await DailyChallengeRepo.filter({ user_email: user.email, status: "completed" });
  const totalCompleted = allCompleted.length + allChallenges.length;

  const byCategory = {};
  [...allCompleted, ...allChallenges].forEach(q => {
    if (q.category) byCategory[q.category] = (byCategory[q.category] || 0) + 1;
  });

  const hardCompleted = [...allCompleted, ...allChallenges].filter(q =>
    q.difficulty === "hard" || q.difficulty === "schwer"
  ).length;
  const unbreakableCompleted = [...allCompleted, ...allChallenges].filter(q =>
    q.difficulty === "unbreakable"
  ).length;

  const stats = {
    totalCompleted,
    currentStreak: newStreak,
    level: newLevel,
    hardCompleted,
    unbreakableCompleted,
    byCategory,
    luckyTrigger: rareBonus !== null && Math.random() < 0.3,
    comebackTrigger: false,
    perfectWeek: false,
  };

  const existingAchievements = await base44.entities.Achievement.filter({ user_email: user.email });
  const newAchievementDefs = checkNewAchievements(stats, existingAchievements);

  let achievementCoins = 0;
  let achievementXp = 0;
  const savedAchievements = [];

  for (const def of newAchievementDefs) {
    const saved = await base44.entities.Achievement.create({
      user_email: user.email,
      key: def.key,
      title: def.title,
      description: def.description,
      emoji: def.emoji,
      rarity: def.rarity,
      bonus_coins: def.coins || 0,
      bonus_xp: def.xp || 0,
      unlocked_at: new Date().toISOString(),
    });
    savedAchievements.push(saved);
    achievementCoins += def.coins || 0;
    achievementXp += def.xp || 0;
  }

  if (achievementCoins > 0 || achievementXp > 0) {
    updatedProfile.coin_balance += achievementCoins;
    updatedProfile.total_xp += achievementXp;
    await UserProfileRepo.update(profile.id, {
      coin_balance: updatedProfile.coin_balance,
      total_xp: updatedProfile.total_xp,
    });
  }

  // ── Wochenziel-Fortschritt ─────────────────────────────────────────────
  const week = getCurrentWeekKey();
  const weeklyGoals = await base44.entities.WeeklyGoal.filter({ user_email: user.email, week });
  for (const goal of weeklyGoals) {
    if (goal.status === "completed") continue;
    let newProgress = goal.progress || 0;

    if (goal.type === "quests") newProgress++;
    else if (goal.type === "category" && goal.category === category) newProgress++;
    else if (goal.type === "xp") newProgress += xp;

    const isComplete = newProgress >= goal.target;
    await base44.entities.WeeklyGoal.update(goal.id, {
      progress: newProgress,
      status: isComplete ? "completed" : "active",
    });

    if (isComplete) {
      updatedProfile.coin_balance += goal.coin_reward || 0;
      updatedProfile.total_xp += goal.xp_reward || 0;
      await UserProfileRepo.update(profile.id, {
        coin_balance: updatedProfile.coin_balance,
        total_xp: updatedProfile.total_xp,
      });
    }
  }

  return {
    updatedProfile,
    coinsEarned: coins,
    xpEarned: xp,
    levelRewards,
    newLevel,
    oldLevel,
    newAchievements: savedAchievements,
    rareBonus,
  };
}

export async function startChallenge(challengeId) {
  await DailyChallengeRepo.update(challengeId, { status: "in_progress" });
}