/**
 * ════════════════════════════════════════════════════════════════
 *  Setup Script — Project Initialization
 * ════════════════════════════════════════════════════════════════
 *
 *  Run: npm run setup
 *
 *  Steps:
 *  1. Generate Prisma Client
 *  2. Create/update database tables (prisma db push)
 *  3. Seed default data (categories + admin account)
 */

import { execSync } from "child_process";
import path from "path";
import * as dotenv from "dotenv";
import fs from "fs";

const rootDir = path.resolve(__dirname, "..");
dotenv.config({ path: path.join(rootDir, ".env"), override: true });

/* بررسی وجود فایل .env */
if (!fs.existsSync(path.join(rootDir, ".env"))) {
  console.error(" خطا: فایل .env یافت نشد.");
  console.error(" ابتدا فایل .env.example را کپی کنید:");
  console.error("   cp .env.example .env");
  console.error(" سپس BETTER_AUTH_SECRET را تغییر دهید.");
  process.exit(1);
}

console.log("═══════════════════════════════════════════════════");
console.log("  Setup — Expense Tracker");
console.log("═══════════════════════════════════════════════════\n");

function run(command: string, description: string) {
  console.log(`  ${description}...`);
  try {
    execSync(command, {
      cwd: rootDir,
      stdio: "pipe",
      env: { ...process.env },
    });
    console.log(`  Done\n`);
  } catch (error: any) {
    /* برای db push اگر خطایی باشد، دوباره بدون --accept-data-loss تلاش کن */
    if (command.includes("--accept-data-loss")) {
      console.log(`  Retrying without accept-data-loss flag...`);
      try {
        execSync("npx prisma db push", {
          cwd: rootDir,
          stdio: "inherit",
          env: { ...process.env },
        });
        console.log(`  Done\n`);
      } catch (retryError) {
        console.error(`  Error in ${description}`);
        console.error(String(retryError));
        process.exit(1);
      }
    } else {
      console.error(`  Error in ${description}`);
      if (error.stdout) console.error(error.stdout.toString());
      if (error.stderr) console.error(error.stderr.toString());
      process.exit(1);
    }
  }
}

/* Step 1: Generate Prisma Client */
run("npx prisma generate", "Generating Prisma Client");

/* Step 2: Create/update database tables */
run("npx prisma db push", "Creating database tables");

/* Step 3: Seed default data */
run("npx tsx prisma/seed.ts", "Seeding default data");

console.log("═══════════════════════════════════════════════════");
console.log("  Project initialized successfully!");
console.log("  Admin: admin@example.com / Admin@12345");
console.log("  Start development: npm run dev");
console.log("═══════════════════════════════════════════════════");