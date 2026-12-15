import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import { computeAchievements } from "../../achievements/achievements.js";
import {
  awardEarnedAchievements,
  getAchievementStats,
  getFavoriteEquipment,
} from "../../database/repositories/Achievements/AchievementsRepository.js";

const AchievementsResolver = {
  Query: {
    myAchievements: async (_parent: any, _args: any, { user }: ApolloContext) => {
      if (!user) throw new GraphQLError("You must be signed in.");
      const userID = Number(user.id);
      // Achievements are normally awarded as events happen; this also backfills history from before they existed
      const earned = await awardEarnedAchievements(userID);
      const [stats, favoriteEquipment] = await Promise.all([
        getAchievementStats(userID),
        getFavoriteEquipment(userID),
      ]);
      return { favoriteEquipment, achievements: computeAchievements(stats, earned) };
    },
  },
};

export default AchievementsResolver;
