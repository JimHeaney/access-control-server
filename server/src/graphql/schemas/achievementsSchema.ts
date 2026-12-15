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
    }

    type FavoriteEquipment {
        equipmentID: ID!
        name: String!
        uses: Int!
        percentile: Float!
    }

    type MyAchievements {
        favoriteEquipment: FavoriteEquipment
        achievements: [Achievement!]!
    }

    extend type Query {
        myAchievements: MyAchievements!
    }
`;
