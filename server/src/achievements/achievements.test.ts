import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeAchievements, currentStreak, longestGapDays, longestStreak, longestWeekdayStreak, AchievementStats } from "./achievements.js";

const base: AchievementStats = {
  signInDays: [],
  certifications: 0,
  failedQuizzes: 0,
  failedActivations: 0,
  maxActivationsOfOneEquipment: 0,
  maxEquipmentInOneDay: 0,
  maxMakerspacesInOneDay: 0,
  totalMakerspaces: 3,
  toolsBorrowed: 0,
  earlyBirdSignIns: 0,
  longestSessionSeconds: 0,
  firstTryPasses: 0,
  retryPasses: 0,
  distinctEquipmentUsed: 0,
  longestSignInGapDays: 0,
  fullHouseUsed: 0,
  fullHouseTotal: 0,
  maxQuizPassesInOneDay: 0,
  siteVisitDays: [],
};

describe("achievements", () => {
  it("finds the longest run of consecutive days across month boundaries", () => {
    assert.equal(longestStreak(["2026-01-30", "2026-01-31", "2026-02-01", "2026-02-03", "2026-02-03"]), 3);
    assert.equal(longestStreak([]), 0);
  });

  it("caps progress at the target and marks unlocked", () => {
    const days = Array.from({ length: 12 }, (_, i) => `2026-03-${String(i + 1).padStart(2, "0")}`);
    const result = computeAchievements({ ...base, signInDays: days, certifications: 4 });
    const get = (id: string) => result.find((a) => a.id === id)!;
    assert.equal(get("streak").unlocked, true);
    assert.equal(get("streak").progress, 10);
    assert.equal(get("super-streak").progress, 12);
    assert.equal(get("super-streak").unlocked, false);
    assert.equal(get("machine-master").progress, 4);
  });

  it("keeps earned achievements unlocked when current stats no longer show them", () => {
    const result = computeAchievements(base, new Set(["return-it"]));
    const loan = result.find((a) => a.id === "return-it")!;
    assert.equal(loan.unlocked, true);
    assert.equal(loan.progress, loan.target);
    assert.equal(result.find((a) => a.id === "streak")!.unlocked, false);
  });

  it("requires every makerspace for Well-Traveled", () => {
    const get = (s: AchievementStats) => computeAchievements(s).find((a) => a.id === "well-traveled")!;
    assert.equal(get({ ...base, maxMakerspacesInOneDay: 2 }).unlocked, false);
    assert.equal(get({ ...base, maxMakerspacesInOneDay: 3 }).unlocked, true);
  });

  it("tracks Full House coverage and Comeback Kid gaps", () => {
    const get = (s: AchievementStats, id: string) => computeAchievements(s).find((a) => a.id === id)!;
    const partial = get({ ...base, fullHouseUsed: 3, fullHouseTotal: 5 }, "full-house");
    assert.equal(partial.progress, 3);
    assert.equal(partial.target, 5);
    assert.equal(partial.unlocked, false);
    assert.equal(get({ ...base, fullHouseUsed: 5, fullHouseTotal: 5 }, "full-house").unlocked, true);
    assert.equal(longestGapDays(["2026-01-01", "2026-04-01", "2026-04-02"]), 90);
    assert.equal(get({ ...base, longestSignInGapDays: 90 }, "comeback-kid").unlocked, true);
    assert.equal(get({ ...base, longestSignInGapDays: 89 }, "comeback-kid").unlocked, false);
  });

  it("computes weekday streaks and the live current streak", () => {
    // Mondays 2026-03-02, 03-09, 03-16 are consecutive weeks; 03-30 skips a week
    assert.equal(longestWeekdayStreak(["2026-03-02", "2026-03-09", "2026-03-16", "2026-03-30"]), 3);
    assert.equal(longestWeekdayStreak(["2026-03-02", "2026-03-10"]), 1);
    const days = ["2026-03-08", "2026-03-09", "2026-03-10"];
    assert.equal(currentStreak(days, "2026-03-10"), 3);
    assert.equal(currentStreak(days, "2026-03-11"), 3);
    assert.equal(currentStreak(days, "2026-03-12"), 0);
  });

  it("counts weekend days and the 2 hour Marathon", () => {
    // 2026-03-07 and 03-08 are Sat/Sun, 03-09 is Monday
    const result = computeAchievements({ ...base, signInDays: ["2026-03-07", "2026-03-08", "2026-03-09"], longestSessionSeconds: 7200 });
    const get = (id: string) => result.find((a) => a.id === id)!;
    assert.equal(get("weekend-warrior").progress, 2);
    assert.equal(get("regular").progress, 3);
    assert.equal(get("first-steps").unlocked, true);
    assert.equal(get("marathon").unlocked, true);
  });

  it("tracks website sign-ins separately from makerspace sign-ins", () => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-03-0${i + 1}`);
    const get = (stats: AchievementStats, id: string) => computeAchievements(stats).find((a) => a.id === id)!;
    const web = { ...base, siteVisitDays: days };
    assert.equal(get(web, "online").unlocked, true);
    assert.equal(get(web, "web-streak").unlocked, true);
    assert.equal(get(web, "frequent-visitor").progress, 7);
    assert.equal(get(web, "first-steps").unlocked, false);
    assert.equal(get({ ...base, signInDays: days }, "online").unlocked, false);
  });
});
