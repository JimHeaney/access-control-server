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
  /** Sign-ins within 10 minutes of the makerspace opening */
  earlyBirdSignIns: number;
  longestSessionSeconds: number;
  /** Quizzes passed on the first attempt */
  firstTryPasses: number;
  /** Quizzes passed after at least one failed attempt */
  retryPasses: number;
  distinctEquipmentUsed: number;
  /** Longest gap in days between two consecutive sign-in days */
  longestSignInGapDays: number;
  /** Activated ACS-equipped pieces in the makerspace the user is closest to fully covering */
  fullHouseUsed: number;
  fullHouseTotal: number;
  /** Most distinct quizzes passed in a single day */
  maxQuizPassesInOneDay: number;
  /** Distinct calendar days (YYYY-MM-DD) the user signed into the website */
  siteVisitDays: string[];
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

/** Number of distinct sign-in days (YYYY-MM-DD) that fall on a Saturday or Sunday */
export function weekendDays(days: string[]): number {
  return [...new Set(days)].filter((d) => {
    const dow = new Date(d + "T00:00:00Z").getUTCDay();
    return dow === 0 || dow === 6;
  }).length;
}

/** Longest gap in days between consecutive sign-in days (YYYY-MM-DD) */
export function longestGapDays(days: string[]): number {
  const times = [...new Set(days)].map((d) => Date.parse(d + "T00:00:00Z")).filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
  let gap = 0;
  for (let i = 1; i < times.length; i++) gap = Math.max(gap, (times[i] - times[i - 1]) / DAY_MS);
  return gap;
}

const distinctDays = (s: AchievementStats) => new Set(s.signInDays).size;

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

/** Longest run of consecutive weeks in which the user signed in on the same weekday */
export function longestWeekdayStreak(days: string[]): number {
  const weeksByWeekday = new Map<number, Set<number>>();
  for (const d of new Set(days)) {
    const time = Date.parse(d + "T00:00:00Z");
    if (Number.isNaN(time)) continue;
    const dow = new Date(time).getUTCDay();
    const week = Math.floor((time / DAY_MS - dow) / 7);
    if (!weeksByWeekday.has(dow)) weeksByWeekday.set(dow, new Set());
    weeksByWeekday.get(dow)!.add(week);
  }

  let longest = 0;
  for (const weeks of weeksByWeekday.values()) {
    const sorted = [...weeks].sort((a, b) => a - b);
    let run = 0;
    for (let i = 0; i < sorted.length; i++) {
      run = i > 0 && sorted[i] - sorted[i - 1] === 1 ? run + 1 : 1;
      longest = Math.max(longest, run);
    }
  }
  return longest;
}

/** Streak that is still alive: the run of consecutive days ending today (or yesterday, if they haven't signed in yet today) */
export function currentStreak(days: string[], today: string): number {
  const set = new Set(days);
  const todayTime = Date.parse(today + "T00:00:00Z");
  if (Number.isNaN(todayTime)) return 0;
  const key = (t: number) => new Date(t).toISOString().slice(0, 10);

  let cursor = set.has(today) ? todayTime : todayTime - DAY_MS;
  let run = 0;
  while (set.has(key(cursor))) {
    run++;
    cursor -= DAY_MS;
  }
  return run;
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
  { id: "first-steps", name: "First Steps", description: "Sign in to a makerspace for the first time", icon: "DirectionsWalk", target: () => 1, value: distinctDays },
  { id: "regular", name: "Regular", description: "Sign in on 25 different days", icon: "CalendarMonth", target: () => 25, value: distinctDays },
  { id: "veteran", name: "Veteran", description: "Sign in on 100 different days", icon: "MilitaryTech", target: () => 100, value: distinctDays },
  { id: "early-bird", name: "Early Bird", description: "Sign in within 10 minutes of a makerspace opening", icon: "WbSunny", target: () => 1, value: (s) => s.earlyBirdSignIns },
  { id: "weekend-warrior", name: "Weekend Warrior", description: "Sign in on 10 different weekend days", icon: "Weekend", target: () => 10, value: (s) => weekendDays(s.signInDays) },
  { id: "perfectionist", name: "Perfectionist", description: "Pass a quiz on the first attempt", icon: "TaskAlt", target: () => 1, value: (s) => s.firstTryPasses },
  { id: "persistence", name: "Persistence Pays Off", description: "Fail a quiz, then pass the same one", icon: "Replay", target: () => 1, value: (s) => s.retryPasses },
  { id: "hands-on", name: "Hands-On", description: "Activate 25 different pieces of equipment", icon: "PanTool", target: () => 25, value: (s) => s.distinctEquipmentUsed },
  { id: "marathon", name: "Marathon", description: "Use a piece of equipment for 2 hours in one session (progress in minutes)", icon: "Timer", target: () => 120, value: (s) => Math.floor(s.longestSessionSeconds / 60) },
  { id: "full-house", name: "Full House", description: "Activate every ACS-equipped piece of equipment in a makerspace", icon: "Checklist", target: (s) => Math.max(s.fullHouseTotal, 1), value: (s) => s.fullHouseUsed },
  { id: "closer", name: "Closer", description: "Sign in within 30 minutes of a makerspace closing", icon: "Bedtime", target: () => 1, value: () => 0 },
  { id: "timeout", name: "Timeout!", description: "Fail a quiz too many times and get locked out", icon: "HourglassBottom", target: () => 1, value: () => 0 },
  { id: "quiz-whiz", name: "Quiz Whiz", description: "Pass 5 quizzes in a single day", icon: "Quiz", target: () => 5, value: (s) => s.maxQuizPassesInOneDay },
  { id: "quizzard", name: "Quizzard", description: "Pass 10 quizzes in a single day", icon: "AutoFixHigh", target: () => 10, value: (s) => s.maxQuizPassesInOneDay },
  { id: "regular-regular", name: "Regular Regular", description: "Sign in on the same weekday 10 weeks in a row", icon: "Repeat", target: () => 10, value: (s) => longestWeekdayStreak(s.signInDays) },
  { id: "comeback-kid", name: "Comeback Kid", description: "Sign in again after 90 or more days away", icon: "History", target: () => 1, value: (s) => (s.longestSignInGapDays >= 90 ? 1 : 0) },
  { id: "online", name: "Online", description: "Sign in to the website", icon: "Login", target: () => 1, value: (s) => new Set(s.siteVisitDays).size },
  { id: "frequent-visitor", name: "Frequent Visitor", description: "Sign in to the website on 10 different days", icon: "Language", target: () => 10, value: (s) => new Set(s.siteVisitDays).size },
  { id: "web-streak", name: "Always Online", description: "Sign in to the website 7 days in a row", icon: "Wifi", target: () => 7, value: (s) => longestStreak(s.siteVisitDays) },
];
// Display order: grouped by theme, easiest to hardest within each group
const DISPLAY_ORDER = [
  // Sign-ins
  "first-steps", "regular", "veteran", "weekend-warrior", "early-bird", "closer", "well-traveled",
  "streak", "super-streak", "live-here", "regular-regular", "comeback-kid",
  // Website
  "online", "frequent-visitor", "web-streak",
  // Equipment
  "forgetting-something", "busy-day", "hands-on", "full-house", "marathon", "super-user",
  // Training
  "learn-by-failing", "perfectionist", "persistence", "machine-apprentice", "quiz-whiz", "quizzard", "machine-master", "timeout",
  // Tools
  "return-it",
];
const orderOf = (id: string) => {
  const i = DISPLAY_ORDER.indexOf(id);
  return i === -1 ? DISPLAY_ORDER.length : i;
};

export function computeAchievements(stats: AchievementStats, earned: ReadonlySet<string> = new Set()): Achievement[] {
  return [...definitions].sort((a, b) => orderOf(a.id) - orderOf(b.id)).map((d) => {
    const target = d.target(stats);
    // Once earned, an achievement stays earned regardless of current stats
    const progress = earned.has(d.id) ? target : Math.min(d.value(stats), target);
    return { id: d.id, name: d.name, description: d.description, icon: d.icon, progress, target, unlocked: progress >= target };
  });
}
