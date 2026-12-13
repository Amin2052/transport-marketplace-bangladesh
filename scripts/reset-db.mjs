// Deletes the SQLite database and all uploaded files.
// The schema, reference data and the admin account are re-seeded on the next server start.
import fs from "node:fs";
import path from "node:path";

const dir = process.env.DATA_DIR || "./data";
if (!fs.existsSync(dir)) {
  console.log(`Nothing to delete: ${dir} does not exist.`);
} else {
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`Deleted ${path.resolve(dir)}. Restart the server to seed a fresh database.`);
}
