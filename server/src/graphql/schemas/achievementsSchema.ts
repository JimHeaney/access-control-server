import { gql } from "graphql-tag";

export const AchievementsTypeDefs = gql`
    type Achievement {
        id: ID!
        name: String!
        description: String!
        icon: String!
        progress: Int!
        target: Int!
        unlocked: Boolean!
        unlockedAt: String
        percentEarned: Float!
    }

    type FavoriteEquipment {
        equipmentID: ID!
        name: String!
        uses: Int!
        percentile: Float!
    }

    type MyAchievements {
        currentStreak: Int!
        longestStreak: Int!
        favoriteEquipment: FavoriteEquipment
        achievements: [Achievement!]!
    }

    extend type Query {
        myAchievements: MyAchievements!
    }
`;
