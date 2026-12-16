// migrate-user-hidden-puzzles.mjs [--push]
//
// One-time migration for the new `user-hidden` puzzle status.
//
// Members' new puzzles now start as `user-hidden` (a draft only the owner and Admins see) instead
// of `hidden`, which is the Admins' own shelf. Puzzles a member saved BEFORE that change are still
// stored as `hidden`; this moves them over so they leave the Admin Hidden list and show up on the
// Review tab instead.
//
// A puzzle is migrated when it is `hidden` AND has an owner (`createdBy`) who is not an Admin.
// Admin-made puzzles and legacy ownerless puzzles are left alone.
//
//   node scripts/migrate-user-hidden-puzzles.mjs           # dry run — reports, writes nothing
//   node scripts/migrate-user-hidden-puzzles.mjs --push    # apply
//
// Safe to re-run: it only ever matches puzzles still `hidden` with a non-Admin owner.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const push = process.argv.includes("--push");

function connectionString() {
  const envPath = path.join(REPO_ROOT, ".env");
  if (!fs.existsSync(envPath)) {
    console.error("No .env at the repo root — cannot reach the database.");
    process.exit(1);
  }
  const line = fs.readFileSync(envPath, "utf8").split("\n")
    .find((l) => l.startsWith("MONGO_CONNECTION_STRING="));
  if (!line) {
    console.error("MONGO_CONNECTION_STRING is not set in .env.");
    process.exit(1);
  }
  return line.slice("MONGO_CONNECTION_STRING=".length).trim().replace(/^["']|["']$/g, "");
}

const { default: mongoose } = await import("mongoose");
await mongoose.connect(connectionString(), { bufferCommands: false });
const puzzles = mongoose.connection.db.collection("puzzles");
const users = mongoose.connection.db.collection("users");

try {
  const adminIds = (await users.find({ role: "admin" }).project({ _id: 1 }).toArray()).map((u) => u._id.toString());
  const filter = { status: "hidden", createdBy: { $exists: true, $nin: ["", ...adminIds] } };
  const stale = await puzzles.find(filter).project({ name: 1, createdBy: 1 }).toArray();

  console.log(`${adminIds.length} Admin account(s) excluded.`);
  console.log(`${stale.length} member puzzle(s) still stored as "hidden":`);
  for (const p of stale) console.log(`  ${p._id}  ${p.name}  (owner ${p.createdBy})`);

  if (stale.length === 0) {
    console.log("\nNothing to migrate.");
  } else if (!push) {
    console.log("\nDry run — nothing written. Re-run with --push to apply.");
  } else {
    const res = await puzzles.updateMany(filter, { $set: { status: "user-hidden" } });
    console.log(`\nMigrated ${res.modifiedCount} puzzle(s) to user-hidden.`);
  }
} finally {
  await mongoose.disconnect();
}
