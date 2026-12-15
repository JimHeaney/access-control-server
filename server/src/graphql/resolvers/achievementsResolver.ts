import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import { computeAchievements } from "../../achievements/achievements.js";
import {
  awardAchievement,
  getAchievementStats,
  getEarnedAchievementIDs,
  getFavoriteEquipment,
} from "../../database/repositories/Achievements/AchievementsRepository.js";

const AchievementsResolver = {
  Query: {
    myAchievements: async (_parent: any, _args: any, { user }: ApolloContext) => {
      if (!user) throw new GraphQLError("You must be signed in.");
      const userID = Number(user.id);
      const [stats, earned, favoriteEquipment] = await Promise.all([
        getAchievementStats(userID),
        getEarnedAchievementIDs(userID),
        getFavoriteEquipment(userID),
      ]);

      const achievements = computeAchievements(stats, earned);
      // Persist anything newly earned so it stays on the account
      await Promise.all(
        achievements.filter((a) => a.unlocked && !earned.has(a.id)).map((a) => awardAchievement(userID, a.id))
      );
      return { favoriteEquipment, achievements };
    },
  },
};

export default AchievementsResolver;
