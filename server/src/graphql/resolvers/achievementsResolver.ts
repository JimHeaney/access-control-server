import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import { computeAchievements, currentStreak, longestStreak } from "../../achievements/achievements.js";
import {
  awardEarnedAchievements,
  getAchievementStats,
  getEarnedDates,
  getAchievementRarity,
  getFavoriteEquipment,
} from "../../database/repositories/Achievements/AchievementsRepository.js";

const AchievementsResolver = {
  Query: {
    myAchievements: async (_parent: any, _args: any, { user }: ApolloContext) => {
      if (!user) throw new GraphQLError("You must be signed in.");
      const userID = Number(user.id);
      // Achievements are normally awarded as events happen; this also backfills history from before they existed
      const earned = await awardEarnedAchievements(userID);
      const [stats, favoriteEquipment, dates, rarity] = await Promise.all([
        getAchievementStats(userID),
        getFavoriteEquipment(userID),
        getEarnedDates(userID),
        getAchievementRarity(),
      ]);
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
      return {
        currentStreak: currentStreak(stats.signInDays, today),
        longestStreak: longestStreak(stats.signInDays),
        favoriteEquipment,
        achievements: computeAchievements(stats, earned).map((a) => ({
          ...a,
          unlockedAt: dates.get(a.id) ?? null,
          percentEarned: rarity.get(a.id) ?? 0,
        })),
      };
    },
  },
};

export default AchievementsResolver;
