import { gql } from "graphql-tag";

export const SiteBrandingTypeDefs = gql`
  type SiteBranding {
    welcomeMessage: String!
    footerTagline: String!
    footerImageUrl: String!
    contactEmail: String!
    cookieStatement: String!
    cookieStatementUrl: String!
    slackUrl: String!
    helpUrl: String!
    navLinks: String!
    siteDomain: String!
    placeholderImageUrl: String!
    analyticsId: String!
    signupButtonText: String!
    startingModuleId: String!
    trainingButtonText: String!
    hiddenStaffActions: String!
  }

  input SiteBrandingInput {
    welcomeMessage: String
    footerTagline: String
    footerImageUrl: String
    contactEmail: String
    cookieStatement: String
    cookieStatementUrl: String
    slackUrl: String
    helpUrl: String
    navLinks: String
    siteDomain: String
    placeholderImageUrl: String
    analyticsId: String
    signupButtonText: String
    startingModuleId: String
    trainingButtonText: String
    hiddenStaffActions: String
  }

  extend type Query {
    getSiteBranding: SiteBranding!
  }

  extend type Mutation {
    updateSiteBranding(branding: SiteBrandingInput!): SiteBranding!
    resetSiteBranding: SiteBranding!
  }
`;
