import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import { computeAchievements } from "../../achievements/achievements.js";
import { getAchievementStats, getFavoriteEquipment } from "../../database/repositories/Achievements/AchievementsRepository.js";

const AchievementsResolver = {
  Query: {
    myAchievements: async (_parent: any, _args: any, { user }: ApolloContext) => {
      if (!user) throw new GraphQLError("You must be signed in.");
      const [stats, favoriteEquipment] = await Promise.all([
        getAchievementStats(Number(user.id)),
        getFavoriteEquipment(Number(user.id)),
      ]);
      return { favoriteEquipment, achievements: computeAchievements(stats) };
    },
  },
};

export default AchievementsResolver;
