import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import { AuthenticatedRequest } from "../types/auth.types";
import { successResponse } from "../utils/apiResponse";

const router = Router();

/**
 * GET /users?q=<query>&role=agent
 *
 * Returns a list of agents/users matching the query string.
 *
 * NOTE: There is no User collection in this backend — user identity is
 * stored only in JWT payloads.  This endpoint returns the fixed set of
 * seed agents so the frontend can power the @mention picker and the
 * assignee search dropdown without needing a full user-management module.
 *
 * When a User collection is added, replace SEED_AGENTS with a real
 * Model.find({ tenantId, name: { $regex: q, $options: 'i' } }) call.
 */

interface AgentRef {
    id: string;
    name: string;
    email: string;
    role: string;
}

// Mirrors the seed data in scripts/seed.ts
const SEED_AGENTS: AgentRef[] = [
    { id: "665000000000000000000020", name: "Alice Smith",  email: "alice@company.com", role: "AGENT" },
    { id: "665000000000000000000021", name: "Bob Johnson",  email: "bob@company.com",   role: "AGENT" },
];

router.get("/", asyncHandler(async (req, res) => {
    const q = (typeof req.query["q"] === "string" ? req.query["q"] : "").toLowerCase().trim();

    const results = q
        ? SEED_AGENTS.filter(
              (a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
          )
        : SEED_AGENTS;

    successResponse(res, "Users retrieved", results);
}));

export default router;
