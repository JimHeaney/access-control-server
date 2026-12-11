// The sign-up form shown to new users is a list of blocks an admin can edit:
// markdown text, images and questions. Questions may be mapped to a built-in
// user profile field; all answers are also stored on the user by block id.

export type SignupProfileField = "pronouns" | "college" | "expectedGraduation";
export type SignupQuestionType = "text" | "select" | "checkbox";

export interface SignupBlock {
  id: string;
  type: "markdown" | "image" | "question";
  /** markdown: the text */
  text?: string;
  /** image: uploaded file id or URL */
  image?: string;
  /** image: alt text */
  alt?: string;
  /** question: the prompt shown to the user */
  label?: string;
  questionType?: SignupQuestionType;
  required?: boolean;
  /** select: "value|Label" or just "Label" */
  options?: string[];
  /** select: generate options for upcoming graduation semesters instead of using `options` */
  graduationOptions?: boolean;
  /** question: also saved to this column on the user */
  field?: SignupProfileField;
  /** text: quick-fill chips shown under the input */
  suggestions?: string[];
  /** question: hidden (and not required) for usernames matching this regex */
  hideForUsernameRegex?: string;
  /** question: answer recorded when the question is hidden */
  hiddenValue?: string;
}

export type SignupAnswers = Record<string, string>;

export const PROFILE_FIELDS: SignupProfileField[] = ["pronouns", "college", "expectedGraduation"];

const COLLEGES = [
  "CAD - College of Art and Design",
  "CET - College of Engineering Technology",
  "CHST - College of Health Sciences and Technology",
  "CLA - College of Liberal Arts",
  "COS - College of Science",
  "GCCIS - B. Thomas Golisano College of Computing and Information Sciences",
  "GIS - Golisano Institute for Sustainability",
  "KGCOE - Kate Gleason College of Engineering",
  "NTID - National Technical Institute for the Deaf",
  "SCB - Saunders College of Business",
  "SOIS - School of Individualized Study",
];

const FACULTY_REGEX = "^[a-z]+$";

export const DEFAULT_SIGNUP_BLOCKS: SignupBlock[] = [
  {
    id: "intro",
    type: "markdown",
    text: "Before you get started, please answer a few questions to finish setting up your account.",
  },
  {
    id: "pronouns",
    type: "question",
    questionType: "text",
    label: "Pronouns",
    field: "pronouns",
    suggestions: ["He / Him", "She / Her", "They / Them"],
  },
  {
    id: "college",
    type: "question",
    questionType: "select",
    label: "College",
    required: true,
    field: "college",
    options: COLLEGES.map((c) => `${c.split(" ")[0]}|${c}`),
    hideForUsernameRegex: FACULTY_REGEX,
  },
  {
    id: "expectedGraduation",
    type: "question",
    questionType: "select",
    label: "Expected Graduation",
    required: true,
    field: "expectedGraduation",
    graduationOptions: true,
    hideForUsernameRegex: FACULTY_REGEX,
    hiddenValue: "Faculty",
  },
];

export function graduationOptions(now: Date = new Date()): string[] {
  const year = now.getFullYear();
  const dates: string[] = [];
  for (let i = 0; i < 6; i++) {
    for (const semester of ["Spring", "Summer", "Fall"]) {
      dates.push(`${semester} ${year + i}`);
    }
  }
  return dates;
}

export function parseOption(option: string): { value: string; label: string } {
  const index = option.indexOf("|");
  if (index === -1) {
    return { value: option.trim(), label: option.trim() };
  }
  return { value: option.slice(0, index).trim(), label: option.slice(index + 1).trim() };
}

export function optionValues(block: SignupBlock, now?: Date): string[] {
  if (block.graduationOptions) {
    return graduationOptions(now);
  }
  return (block.options ?? []).map((o) => parseOption(o).value);
}

function safeRegex(pattern: string | undefined): RegExp | null {
  if (!pattern) {
    return null;
  }
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}

export function isHidden(block: SignupBlock, username: string): boolean {
  return safeRegex(block.hideForUsernameRegex)?.test(username) ?? false;
}

/** Checks the shape of an admin-edited form, throwing a readable error for the first problem */
export function validateSignupBlocks(input: unknown): SignupBlock[] {
  if (!Array.isArray(input)) {
    throw new Error("Sign-up form must be a list of blocks");
  }
  const ids = new Set<string>();
  const usedFields = new Set<string>();
  for (const raw of input) {
    const block = raw as SignupBlock;
    if (!block || typeof block !== "object" || typeof block.id !== "string" || block.id.trim() === "") {
      throw new Error("Every block needs an id");
    }
    if (ids.has(block.id)) {
      throw new Error(`Duplicate block id "${block.id}"`);
    }
    ids.add(block.id);

    if (block.type === "markdown") {
      continue;
    }
    if (block.type === "image") {
      if (!block.image) {
        throw new Error("Image blocks need an image");
      }
      continue;
    }
    if (block.type !== "question") {
      throw new Error(`Unknown block type "${String(block.type)}"`);
    }
    if (!block.label?.trim()) {
      throw new Error("Questions need a label");
    }
    if (!["text", "select", "checkbox"].includes(block.questionType ?? "")) {
      throw new Error(`Question "${block.label}" has an unknown type`);
    }
    if (block.questionType === "select" && !block.graduationOptions && !(block.options?.length)) {
      throw new Error(`Question "${block.label}" needs at least one option`);
    }
    if (block.hideForUsernameRegex && !safeRegex(block.hideForUsernameRegex)) {
      throw new Error(`Question "${block.label}" has an invalid hide pattern`);
    }
    if (block.field) {
      if (!PROFILE_FIELDS.includes(block.field)) {
        throw new Error(`Question "${block.label}" maps to an unknown profile field`);
      }
      if (usedFields.has(block.field)) {
        throw new Error(`More than one question maps to ${block.field}`);
      }
      usedFields.add(block.field);
    }
  }
  return input as SignupBlock[];
}

export type SignupSubmissionResult =
  | { ok: true; answers: SignupAnswers; profile: Partial<Record<SignupProfileField, string>> }
  | { ok: false; message: string };

/** Validates a user's answers against the form and works out what to store */
export function processSignupAnswers(
  blocks: SignupBlock[],
  submitted: Record<string, unknown>,
  username: string,
  now?: Date
): SignupSubmissionResult {
  const answers: SignupAnswers = {};
  const profile: Partial<Record<SignupProfileField, string>> = {};

  for (const block of blocks) {
    if (block.type !== "question") {
      continue;
    }
    const label = block.label ?? block.id;
    let value: string;

    if (isHidden(block, username)) {
      value = block.hiddenValue ?? "";
    } else {
      const raw = submitted[block.id];
      value = typeof raw === "string" ? raw.trim() : "";

      if (block.questionType === "checkbox") {
        value = value === "true" ? "true" : "";
      }
      if (block.required && value === "") {
        return { ok: false, message: block.questionType === "checkbox" ? `Please agree to: ${label}` : `Please answer: ${label}` };
      }
      if (value !== "" && block.questionType === "select" && !optionValues(block, now).includes(value)) {
        return { ok: false, message: `Invalid answer for: ${label}` };
      }
      if (value.length > 1000) {
        return { ok: false, message: `Answer too long: ${label}` };
      }
    }

    answers[block.id] = value;
    if (block.field) {
      profile[block.field] = value;
    }
  }

  return { ok: true, answers, profile };
}
