import { TemplateValues } from "./emailTemplateEngine.js";

export type EmailTemplateKey = "hold_placed" | "cc_balance_change" | "training_expiry" | "reservation_status";

export interface EmailTemplateVariable {
    name: string;
    description: string;
    example: string;
}

export interface EmailTemplateDefinition {
    key: EmailTemplateKey;
    name: string;
    description: string;
    variables: EmailTemplateVariable[];
    defaultSubject: string;
    defaultBody: string;
}

const LOGO = "![RIT SHED Logo](https://d1msoab4sbdxmc.cloudfront.net/email-images/SHED_all_horizontal_black_orange_white_bg.png)";

export const EMAIL_TEMPLATES: EmailTemplateDefinition[] = [
    {
        key: "hold_placed",
        name: "Hold Placed",
        description: "Sent to a user when a hold is placed on their account.",
        variables: [
            { name: "date", description: "Today's date", example: "12/11/2026" },
            { name: "reason", description: "Reason given for the hold", example: "Unpaid print fees" },
        ],
        defaultSubject: "RIT SHED: Hold Placed On Account - {{date}}",
        defaultBody: `${LOGO}

## A hold has been placed on your account for the following reason:

> {{reason}}

You wont be able to use makerspace equipment until the hold is resolved. Email [make@rit.edu](mailto:make@rit.edu) to talk to professional staff for more information.`,
    },
    {
        key: "cc_balance_change",
        name: "Construct Credit Balance Change",
        description: "Sent to a user when their Construct Credit balance is adjusted.",
        variables: [
            { name: "date", description: "Today's date", example: "12/11/2026" },
            { name: "action", description: "\"credited\" or \"charged\"", example: "credited" },
            { name: "amount", description: "Amount of the change", example: "$5.00" },
                        { name: "balance", description: "The account's total Construct Credit balance after the change", example: "$12.50" },
            { name: "reason", description: "Reason for the change", example: "Refund for failed print" },
        ],
        defaultSubject: "RIT SHED: Account Balance Adjusted - {{date}}",
        defaultBody: `${LOGO}

# Construct Credit Account Balance Modification Notice

## Your Construct Credit balance has been {{action}} {{amount}}. This is not your Tiger Bucks balance.

Your new Construct Credit balance is {{balance}}.

#### Reason: {{reason}}`,
    },
    {
        key: "training_expiry",
        name: "Training Expiry",
        description: "Sent to a user when trainings have expired or are about to expire.",
        variables: [
            { name: "date", description: "Today's date", example: "12/11/2026" },
            { name: "kind", description: "\"Notice\" for expired trainings, \"Warning\" for upcoming expiry", example: "Notice" },
            { name: "subject_kind", description: "Subject wording: \"Training Expiry Notice\" or \"Trainings Expiring Soon\"", example: "Training Expiry Notice" },
            { name: "status", description: "Sentence introducing the list of trainings", example: "The following trainings have expired" },
            { name: "trainings", description: "Bulleted list of links to the affected trainings", example: "Laser Cutter Safety" },
        ],
        defaultSubject: "RIT SHED: {{subject_kind}} - {{date}}",
        defaultBody: `${LOGO}

# Training Expiry {{kind}}

**If your training lapses, you will be unable to use this equipment. Once you re-take the trainings, your access will be restored.**

## {{status}}

{{trainings}}

If you already have the staff sign-off, you will not need to re-take it.`,
    },
    {
        key: "reservation_status",
        name: "Reservation Status",
        description: "Sent to a user when their equipment reservation is approved, denied or cancelled.",
        variables: [
            { name: "firstName", description: "The user's preferred name from sign-up (their first name if none was given)", example: "Alex" },
            { name: "equipmentName", description: "Name of the reserved equipment", example: "Laser Cutter" },
            { name: "status", description: "\"approved\", \"denied\" or \"cancelled\"", example: "approved" },
            { name: "Status", description: "Same as status, capitalized (for subjects)", example: "Approved" },
            { name: "when", description: "Start and end time of the reservation", example: "Friday, December 18 at 1:00 PM to Friday, December 18 at 3:00 PM" },
            { name: "note", description: "Optional note from staff, blank when there is none", example: "See you then!" },
        ],
        defaultSubject: "RIT SHED: Reservation {{Status}} - {{equipmentName}}",
        defaultBody: `${LOGO}

## Hi {{firstName}}, your reservation for {{equipmentName}} has been {{status}}.

{{when}}

{{note}}

Questions? Email [make@rit.edu](mailto:make@rit.edu).`,
    },
];

export function getTemplateDefinition(key: string): EmailTemplateDefinition | undefined {
    return EMAIL_TEMPLATES.find((t) => t.key === key);
}

export function exampleValues(def: EmailTemplateDefinition): TemplateValues {
    const values: TemplateValues = {};
    for (const v of def.variables) {
        if (v.name === "trainings") {
            values[v.name] = { text: `- ${v.example}`, html: `<ul><li><a href="#">${v.example}</a></li></ul>` };
        } else if (v.name === "note") {
            values[v.name] = noteValue(v.example);
        } else {
            values[v.name] = v.example;
        }
    }
    return values;
}

/** Staff note shown as a quote, or nothing when empty */
export function noteValue(note: string): TemplateValues[string] {
    const trimmed = note.trim();
    if (trimmed === "") return { text: "", html: "" };
    const escaped = trimmed.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return {
        text: `Note from staff:\n${trimmed}`,
        html: `<p>Note from staff:</p><blockquote style="white-space: pre-wrap;">${escaped}</blockquote>`,
    };
}
