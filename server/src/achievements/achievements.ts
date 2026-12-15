export interface AchievementStats {
  /** Distinct calendar days (YYYY-MM-DD) the user signed into any makerspace */
  signInDays: string[];
  certifications: number;
  failedQuizzes: number;
  failedActivations: number;
  /** Highest number of activations of a single piece of equipment */
  maxActivationsOfOneEquipment: number;
  /** Highest number of distinct pieces of equipment activated in a single day */
  maxEquipmentInOneDay: number;
  /** Highest number of distinct makerspaces signed into in a single day */
  maxMakerspacesInOneDay: number;
  totalMakerspaces: number;
  toolsBorrowed: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Longest run of consecutive calendar days in a list of YYYY-MM-DD strings */
export function longestStreak(days: string[]): number {
  const times = [...new Set(days)]
    .map((d) => Date.parse(`${d}T00:00:00Z`))
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => a - b);

  let longest = 0;
  let run = 0;
  for (let i = 0; i < times.length; i++) {
    run = i > 0 && times[i] - times[i - 1] === DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  return longest;
}

interface Definition {
  id: string;
  name: string;
  description: string;
  icon: string;
  target: (stats: AchievementStats) => number;
  value: (stats: AchievementStats) => number;
}

const definitions: Definition[] = [
  { id: "streak", name: "Streak", description: "Sign in to any makerspace 10 days in a row", icon: "LocalFireDepartment", target: () => 10, value: (s) => longestStreak(s.signInDays) },
  { id: "super-streak", name: "Super Streak", description: "Sign in to any makerspace 50 days in a row", icon: "Whatshot", target: () => 50, value: (s) => longestStreak(s.signInDays) },
  { id: "live-here", name: "Do you live here?", description: "Sign in to any makerspace 100 days in a row", icon: "Home", target: () => 100, value: (s) => longestStreak(s.signInDays) },
  { id: "machine-apprentice", name: "Machine Apprentice", description: "Get certified on a piece of equipment", icon: "School", target: () => 1, value: (s) => s.certifications },
  { id: "machine-master", name: "Machine Master", description: "Get certified on 10 pieces of equipment", icon: "WorkspacePremium", target: () => 10, value: (s) => s.certifications },
  { id: "learn-by-failing", name: "We learn by failing!", description: "Fail a quiz", icon: "SentimentDissatisfied", target: () => 1, value: (s) => s.failedQuizzes },
  { id: "forgetting-something", name: "Forgetting something?", description: "Fail to activate a piece of equipment", icon: "LockOutlined", target: () => 1, value: (s) => s.failedActivations },
  { id: "super-user", name: "Super User", description: "Activate the same piece of equipment 100 times", icon: "Bolt", target: () => 100, value: (s) => s.maxActivationsOfOneEquipment },
  { id: "busy-day", name: "Busy Day", description: "Activate 10 pieces of equipment in the same day", icon: "EventAvailable", target: () => 10, value: (s) => s.maxEquipmentInOneDay },
  { id: "well-traveled", name: "Well-Traveled", description: "Sign in to all makerspaces in a single day", icon: "Explore", target: (s) => Math.max(s.totalMakerspaces, 1), value: (s) => s.maxMakerspacesInOneDay },
  { id: "return-it", name: "I promise I'll return it!", description: "Borrow a loaner tool", icon: "Handyman", target: () => 1, value: (s) => s.toolsBorrowed },
];

export function computeAchievements(stats: AchievementStats, earned: ReadonlySet<string> = new Set()): Achievement[] {
  return definitions.map((d) => {
    const target = d.target(stats);
    // Once earned, an achievement stays earned regardless of current stats
    const progress = earned.has(d.id) ? target : Math.min(d.value(stats), target);
    return { id: d.id, name: d.name, description: d.description, icon: d.icon, progress, target, unlocked: progress >= target };
  });
}
