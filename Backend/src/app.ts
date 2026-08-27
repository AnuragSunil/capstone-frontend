import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import errorMiddleware from "./middleware/error.middleware";
import authenticate    from "./middleware/auth.middleware";

import ticketRoutes        from "./routes/ticket.routes";
import ticketMessageRoutes from "./routes/ticketMessage.routes";
import attachmentRoutes    from "./routes/attachment.routes";
import activityRoutes      from "./routes/ticketActivity.routes";
import draftRoutes         from "./routes/ticketDraft.routes";
import watcherRoutes       from "./routes/ticketWatcher.routes";
import userRoutes          from "./routes/user.routes";

dotenv.config();

const app = express();

// ── CORS ─────────────────────────────────────────────────────────────────────
// Default: allow the two local dev origins (Vite + CRA).
// Override in production by setting CORS_ORIGIN to a comma-separated list of
// allowed origins, e.g.: CORS_ORIGIN=https://supportsphere.example.com
const DEV_ORIGINS = ["http://localhost:3000", "http://localhost:5173"];
const corsOrigins: string[] = process.env["CORS_ORIGIN"]
    ? [...DEV_ORIGINS, ...process.env["CORS_ORIGIN"].split(",").map((o) => o.trim()).filter(Boolean)]
    : DEV_ORIGINS;

app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));

// ── Public ──────────────────────────────────────────────────────────────────
app.get("/", (_req, res) => {
    res.json({ success: true, message: "Team 5 Backend Running 🚀" });
});

// ── All routes below require a valid JWT (Bearer token) ─────────────────────
app.use(authenticate);

// Mount under /api — the frontend VITE_API_BASE is http://localhost:5000/api
// ORDERING IS CRITICAL: nested sub-routes (/tickets/:id/messages, etc.) must be
// registered BEFORE the generic /tickets router, otherwise Express's prefix
// matching hands every /tickets/* request to ticketRoutes first and the nested
// routers are never reached.
const api = express.Router();
api.use("/tickets/:ticketId/messages",   ticketMessageRoutes);
api.use("/tickets/:ticketId/activities", activityRoutes);
api.use("/tickets/:ticketId/draft",      draftRoutes);
api.use("/tickets/:ticketId/watchers",   watcherRoutes);
api.use("/tickets",                      ticketRoutes);
api.use("/attachments",                  attachmentRoutes);
api.use("/users",                        userRoutes);
app.use("/api", api);

// ── Error handler (must be last) ────────────────────────────────────────────
app.use(errorMiddleware);

export default app;
