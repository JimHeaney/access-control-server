// Each equipment can have a reservation form edited by its makerspace's managers: a list of
// markdown, image and question blocks (short answer, single choice or multiple choice) shown beside the calendar.

export type ReservationQuestionType = "short" | "single" | "multi";

export interface ReservationBlock {
  id: string;
  type: "markdown" | "image" | "question";
  /** markdown: the text */
  text?: string;
  /** image: uploaded file id or URL */
  image?: string;
  /** image: alt text */
  alt?: string;
  /** question: the prompt */
  label?: string;
  questionType?: ReservationQuestionType;
  required?: boolean;
  /** single / multi: the choices */
  options?: string[];
}

export interface ReservationAnswer {
  id: string;
  label: string;
  /** one entry for short and single answers, any number for multi */
  values: string[];
}

const MAX_ANSWER_LENGTH = 1000;

export function parseReservationBlocks(json: string | null | undefined): ReservationBlock[] {
  if (!json) {
    return [];
  }
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Checks the shape of a manager-edited form, throwing a readable error for the first problem */
export function validateReservationBlocks(input: unknown): ReservationBlock[] {
  if (!Array.isArray(input)) {
    throw new Error("Reservation form must be a list of blocks");
  }
  const ids = new Set<string>();
  for (const raw of input) {
    const block = raw as ReservationBlock;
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
    if (!["short", "single", "multi"].includes(block.questionType ?? "")) {
      throw new Error(`Question "${block.label}" has an unknown type`);
    }
    if (block.questionType !== "short") {
      const options = (block.options ?? []).map((o) => o.trim());
      if (options.length === 0 || options.some((o) => o === "")) {
        throw new Error(`Question "${block.label}" needs at least one non-empty option`);
      }
      if (new Set(options).size !== options.length) {
        throw new Error(`Question "${block.label}" has duplicate options`);
      }
    }
  }
  return input as ReservationBlock[];
}

export type ReservationAnswersResult =
  | { ok: true; answers: ReservationAnswer[] }
  | { ok: false; message: string };

/** Validates a user's answers (question id -> list of values) against the form */
export function processReservationAnswers(
  blocks: ReservationBlock[],
  submitted: Record<string, unknown>
): ReservationAnswersResult {
  const answers: ReservationAnswer[] = [];

  for (const block of blocks) {
    if (block.type !== "question") {
      continue;
    }
    const label = block.label ?? block.id;
    const raw = submitted[block.id];
    const values = (Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [])
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim())
      .filter((v) => v !== "");

    if (values.length === 0) {
      if (block.required) {
        return { ok: false, message: `Please answer: ${label}` };
      }
      continue;
    }
    if (block.questionType !== "multi" && values.length > 1) {
      return { ok: false, message: `Only one answer allowed for: ${label}` };
    }
    if (values.some((v) => v.length > MAX_ANSWER_LENGTH)) {
      return { ok: false, message: `Answer too long: ${label}` };
    }
    if (block.questionType !== "short") {
      const options = block.options ?? [];
      if (values.some((v) => !options.includes(v))) {
        return { ok: false, message: `Invalid answer for: ${label}` };
      }
    }
    answers.push({ id: block.id, label, values });
  }

  return { ok: true, answers };
}

/** Renders answers as Slack mrkdwn "label: value" lines */
export function formatReservationAnswers(answers: ReservationAnswer[]): string {
  return answers.map((a) => `*${a.label}:* ${a.values.join(", ")}`).join("\n");
}
