/**
 * Loads placeholder data (users, makerspaces, rooms, equipment, trainings, store items, ...)
 * for testing and demonstrations. Run it after the migrations:
 *
 *   npm run db:seed:demo
 *
 * Safe to re-run: if the demo data is already present it does nothing. Pass --reset to delete
 * the demo rows first and load them again. Never run this against a real deployment.
 *
 * Log in with the dev SAML provider using one of the demo emails (the username is the part before
 * the "@"), e.g. admin@example.com. All demo emails end in @example.com.
 */
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.join(import.meta.dirname, "..", ".env") });

const { knex } = await import("../src/database/knex/index.js");

const DEMO_DOMAIN = "@example.com";
const reset = process.argv.includes("--reset");

/** Inserts a row, dropping keys for columns this schema version doesn't have, and returns its id. */
async function insert(table: string, row: Record<string, unknown>): Promise<number> {
  const columns = Object.keys(await knex(table).columnInfo());
  const filtered = Object.fromEntries(Object.entries(row).filter(([key]) => columns.includes(key)));
  const [created] = await knex(table).insert(filtered, "id");
  return typeof created === "object" ? created.id : created;
}

async function insertLink(table: string, row: Record<string, unknown>): Promise<void> {
  await knex(table).insert(row).onConflict().ignore();
}

async function removeDemoData(): Promise<void> {
  const demoUsers = await knex("Users").whereLike("email", `%${DEMO_DOMAIN}`).select("id", "accountID");
  const userIDs = demoUsers.map((u) => u.id);
  const accountIDs = demoUsers.map((u) => u.accountID);

  for (const table of ["Managers", "Staff", "Trainers", "PassedModules"]) {
    await knex(table).whereIn("userID", userIDs).del();
  }

  // Demo makerspaces/rooms/equipment/trainings are identified by the [Demo] name prefix
  const spaceIDs = (await knex("Makerspaces").whereLike("name", "[Demo]%").select("id")).map((r) => r.id);
  const roomIDs = (await knex("Rooms").whereIn("makerspaceID", spaceIDs).select("id")).map((r) => r.id);
  const equipmentIDs = (await knex("Equipment").whereIn("roomID", roomIDs).select("id")).map((r) => r.id);
  const moduleIDs = (await knex("TrainingModule").whereIn("makerspaceID", spaceIDs).select("id")).map((r) => r.id);

  await knex("PassedModules").whereIn("moduleID", moduleIDs).del();
  await knex("ModulesForEquipment").whereIn("equipmentID", equipmentIDs).del();
  await knex("EquipmentInstances").whereIn("equipmentID", equipmentIDs).del();
  await knex("Equipment").whereIn("id", equipmentIDs).del();
  await knex("TrainingModule").whereIn("id", moduleIDs).del();
  await knex("InventoryItem").whereIn("makerspaceID", spaceIDs).del();
  await knex("Rooms").whereIn("id", roomIDs).del();
  await knex("DefaultHours").whereIn("makerspaceID", spaceIDs).del();
  await knex("Makerspaces").whereIn("id", spaceIDs).del();
  await knex("Announcements").whereLike("title", "[Demo]%").del();
  await knex("Users").whereIn("id", userIDs).del();
  await knex("CurrencyAccounts").whereIn("id", accountIDs).del();
}

async function createUser(user: {
  username: string;
  firstName: string;
  lastName: string;
  admin?: boolean;
  college?: string;
  pronouns?: string;
  cardTagID?: string;
  notes?: string;
  balanceCents?: number;
}): Promise<number> {
  const accountID = await insert("CurrencyAccounts", { balance: user.balanceCents ?? 0 });
  const { balanceCents, ...rest } = user;
  return insert("Users", {
    expectedGraduation: "Spring 2028",
    college: "College of Engineering",
    pronouns: "",
    notes: "",
    admin: false,
    ...rest,
    email: `${user.username}${DEMO_DOMAIN}`,
    setupComplete: true,
    claimed: true,
    archived: false,
    accountID,
  });
}

if (reset) {
  console.log("Removing existing demo data...");
  await removeDemoData();
}

if (await knex("Users").where({ email: `admin${DEMO_DOMAIN}` }).first()) {
  console.log("Demo data is already present. Use --reset to reload it.");
  await knex.destroy();
  process.exit(0);
}

console.log("Loading demo data...");

// Users
await createUser({ username: "admin", firstName: "Ada", lastName: "Admin", admin: true, pronouns: "she/her", balanceCents: 10000 });
const managerID = await createUser({ username: "manager", firstName: "Marcus", lastName: "Manager", pronouns: "he/him" });
const staffID = await createUser({ username: "staff", firstName: "Sam", lastName: "Staffer", pronouns: "they/them", cardTagID: "DEMO-CARD-0001" });
const trainerID = await createUser({ username: "trainer", firstName: "Tara", lastName: "Trainer", pronouns: "she/her" });
const makerOneID = await createUser({ username: "maker1", firstName: "Maya", lastName: "Maker", pronouns: "she/her", cardTagID: "DEMO-CARD-0002", balanceCents: 2500 });
const makerTwoID = await createUser({ username: "maker2", firstName: "Miguel", lastName: "Builder", pronouns: "he/him", college: "College of Art and Design", balanceCents: 500 });
await createUser({ username: "newmaker", firstName: "Nora", lastName: "Newcomer", college: "College of Science" });

// Makerspaces, with weekday hours
const spaces = [
  { name: "[Demo] Machine Shop", subtitle: "Metalworking and heavy machinery", location: "Building 7, Room 1100", description: "Lathes, mills and CNC machines for metal and wood projects." },
  { name: "[Demo] Electronics Lab", subtitle: "Circuits, soldering and prototyping", location: "Building 7, Room 2200", description: "Bench power supplies, oscilloscopes and soldering stations." },
  { name: "[Demo] 3D Print Studio", subtitle: "Additive manufacturing", location: "Building 3, Room 0450", description: "FDM and resin printers with a post-processing area." },
];
const spaceIDs: number[] = [];
for (const space of spaces) {
  const id = await insert("Makerspaces", { ...space, docsLink: "", imageUrl: "", hiddenStaffActions: "", archived: false });
  spaceIDs.push(id);
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    const closed = dayOfWeek === 0 || dayOfWeek === 6;
    await knex("DefaultHours")
      .insert({ dayOfWeek, makerspaceID: id, open: closed ? null : "09:00", close: closed ? null : "17:00", closed })
      .onConflict(["dayOfWeek", "makerspaceID"])
      .merge();
  }
}
const [machineShopID, electronicsID, printStudioID] = spaceIDs;

// Rooms
const machineRoomID = await insert("Rooms", { name: "Machining Floor", archived: false, makerspaceID: machineShopID });
const weldingRoomID = await insert("Rooms", { name: "Welding Bay", archived: false, makerspaceID: machineShopID });
const benchRoomID = await insert("Rooms", { name: "Electronics Benches", archived: false, makerspaceID: electronicsID });
const printRoomID = await insert("Rooms", { name: "Printer Farm", archived: false, makerspaceID: printStudioID });

// Trainings, one per piece of equipment
function quiz(topic: string) {
  return JSON.stringify([
    {
      id: "q1",
      type: "MULTIPLE_CHOICE",
      text: `Which of these must you always do before using the ${topic}?`,
      options: [
        { id: "a", text: "Wear the required safety gear", correct: true },
        { id: "b", text: "Remove all guards" },
        { id: "c", text: "Work alone with the doors locked" },
      ],
      correctAnswers: 1,
      hint: "Safety comes first.",
      affirmation: "Correct!",
    },
    {
      id: "q2",
      type: "MULTIPLE_CHOICE",
      text: "Who should you ask if you are unsure how something works?",
      options: [
        { id: "a", text: "Nobody, just try it" },
        { id: "b", text: "A staff member", correct: true },
      ],
      correctAnswers: 1,
      hint: "Staff are happy to help.",
      affirmation: "Right, always ask.",
    },
  ]);
}

const equipmentSpecs = [
  { name: "Manual Lathe", subName: "Metal turning", roomID: machineRoomID, makerspaceID: machineShopID, instances: ["Lathe A", "Lathe B"], inPerson: true },
  { name: "CNC Mill", subName: "3-axis milling", roomID: machineRoomID, makerspaceID: machineShopID, instances: ["CNC Mill 1"], inPerson: true },
  { name: "MIG Welder", subName: "Steel and aluminum welding", roomID: weldingRoomID, makerspaceID: machineShopID, instances: ["Welder 1", "Welder 2"], inPerson: true },
  { name: "Soldering Station", subName: "Through-hole and SMD", roomID: benchRoomID, makerspaceID: electronicsID, instances: ["Bench 1", "Bench 2", "Bench 3"], inPerson: false },
  { name: "Oscilloscope", subName: "4-channel digital", roomID: benchRoomID, makerspaceID: electronicsID, instances: ["Scope 1"], inPerson: false },
  { name: "FDM 3D Printer", subName: "PLA and PETG", roomID: printRoomID, makerspaceID: printStudioID, instances: ["Printer 1", "Printer 2", "Printer 3"], inPerson: false },
  { name: "Resin Printer", subName: "High detail prints", roomID: printRoomID, makerspaceID: printStudioID, instances: ["Resin 1"], inPerson: true },
];

const moduleIDs: number[] = [];
const equipmentIDs: number[] = [];
for (const spec of equipmentSpecs) {
  const moduleID = await insert("TrainingModule", {
    name: `[Demo] Training: ${spec.name}`,
    quiz: quiz(spec.name),
    archived: false,
    makerspaceID: spec.makerspaceID,
    expires: false,
    reservationPrompt: JSON.stringify({ promptText: "" }),
  });
  const equipmentID = await insert("Equipment", {
    name: spec.name,
    subName: spec.subName,
    addedAt: new Date(),
    inUse: false,
    roomID: spec.roomID,
    archived: false,
    imageUrl: "",
    sopUrl: "",
    notes: `Placeholder ${spec.name.toLowerCase()} for demonstrations.`,
    byReservationOnly: false,
    needsWelcome: false,
    requiresTrainerApproval: false,
    requiresInPerson: spec.inPerson,
    schedulable: true,
    signOffUrl: "",
    reservationForm: "[]",
    reservationLeadDays: 14,
    reservationAutoApprove: false,
  });
  await insert("ModulesForEquipment", { equipmentID, moduleID });
  for (const name of spec.instances) {
    await insert("EquipmentInstances", { equipmentID, name, status: "ACTIVE", hobbsTime: 0, accessControllerID: null });
  }
  moduleIDs.push(moduleID);
  equipmentIDs.push(equipmentID);
}

// Roles and training progress
await insertLink("Managers", { userID: managerID, makerspaceID: machineShopID });
await insertLink("Managers", { userID: managerID, makerspaceID: electronicsID });
for (const makerspaceID of spaceIDs) {
  await insertLink("Staff", { userID: staffID, makerspaceID });
}
await insertLink("Trainers", { userID: trainerID, equipmentID: equipmentIDs[0] });
await insertLink("Trainers", { userID: trainerID, equipmentID: equipmentIDs[1] });
for (const moduleID of moduleIDs.slice(3)) {
  await insertLink("PassedModules", { userID: makerOneID, moduleID, passedDate: new Date() });
}
await insertLink("PassedModules", { userID: makerTwoID, moduleID: moduleIDs[5], passedDate: new Date() });

// Store inventory
const inventory = [
  { makerspaceID: electronicsID, name: "Solder (60/40, 1 lb spool)", unit: "spool", pluralUnit: "spools", count: 12, pricePerUnit: 18, threshold: 3 },
  { makerspaceID: electronicsID, name: "Jumper wires", unit: "pack", pluralUnit: "packs", count: 40, pricePerUnit: 4, threshold: 10 },
  { makerspaceID: printStudioID, name: "PLA filament (1 kg)", unit: "spool", pluralUnit: "spools", count: 25, pricePerUnit: 20, threshold: 5 },
  { makerspaceID: printStudioID, name: "Resin (1 L)", unit: "bottle", pluralUnit: "bottles", count: 2, pricePerUnit: 45, threshold: 4 },
  { makerspaceID: machineShopID, name: "Aluminum stock (6061, 12 in)", unit: "bar", pluralUnit: "bars", count: 30, pricePerUnit: 6, threshold: 5 },
  { makerspaceID: machineShopID, name: "Safety glasses", unit: "pair", pluralUnit: "pairs", count: 50, pricePerUnit: 3, threshold: 10 },
];
for (const item of inventory) {
  await insert("InventoryItem", { ...item, archived: false, staffOnly: false, storefrontVisible: true, notes: "", description: "Demo inventory item." });
}

await insert("Announcements", {
  title: "[Demo] Welcome to the demo makerspace",
  description: "This server is loaded with placeholder data for testing and demonstrations.",
});

console.log(`Demo data loaded. Log in as admin${DEMO_DOMAIN} (also manager, staff, trainer, maker1, maker2, newmaker).`);
await knex.destroy();
