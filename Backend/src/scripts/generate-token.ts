/**
 * One-shot dev helper — generates a signed JWT you can paste into Postman.
 *
 * Usage:
 *   npx tsx src/scripts/generate-token.ts
 *
 * Reads JWT_SECRET from backend/.env (must exist).
 * The token is valid for 24 h and contains the same fixed seed IDs
 * used by the seed script so every protected route resolves correctly.
 */

import dotenv from "dotenv";
dotenv.config();

import jwt from "jsonwebtoken";

const secret = process.env["JWT_SECRET"];
if (!secret || secret.startsWith("change_me")) {
    console.error(
        "\n❌  JWT_SECRET is not set (or still the placeholder)." +
        "\n    Copy backend/.env.example → backend/.env and set a real secret first.\n"
    );
    process.exit(1);
}

// ── Choose the user you want to test as ─────────────────────────────────────
const users = [
    { label: "alice  (AGENT)",  userId: "665000000000000000000020", role: "AGENT"  },
    { label: "bob    (AGENT)",  userId: "665000000000000000000021", role: "AGENT"  },
    { label: "admin  (ADMIN)",  userId: "665000000000000000000022", role: "ADMIN"  },
    { label: "auditor(AUDITOR)",userId: "665000000000000000000023", role: "AUDITOR"},
];

const TENANT_ID = "665000000000000000000001";

console.log("\n── Team 5 — Dev JWT Generator ────────────────────────────────────");

users.forEach(({ label, userId, role }) => {
    const token = jwt.sign(
        { userId, tenantId: TENANT_ID, role },
        secret,
        { algorithm: "HS256", expiresIn: "24h" }
    );
    console.log(`\n👤 ${label}`);
    console.log(`   ${token}`);
});

console.log("\n──────────────────────────────────────────────────────────────────");
console.log("Paste any token above into:");
console.log("  Postman  →  Collection Variables  →  accessToken");
console.log("  curl     →  -H 'Authorization: Bearer <token>'");
console.log("  .env     →  (never commit tokens to git)");
console.log("──────────────────────────────────────────────────────────────────\n");
