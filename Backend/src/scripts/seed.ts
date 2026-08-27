/**
 * Seed script — Team 5 test data
 *
 * Usage:  npx tsx src/scripts/seed.ts
 *
 * Fixed ObjectIds so Postman environment variables work out of the box:
 *   TENANT   665000000000000000000001
 *   TICKET   665000000000000000000010
 *   AGENT_A  665000000000000000000020  (alice@company.com)
 *   AGENT_B  665000000000000000000021  (bob@company.com)
 *   CUSTOMER 665000000000000000000030
 */

import dotenv from "dotenv";
dotenv.config();

import mongoose, { Types } from "mongoose";
import TicketModel           from "../models/ticket.model";
import { TicketMessageModel } from "../models/ticketMessage.model";
import { TicketActivityModel } from "../models/ticketActivity.model";
import { AttachmentModel }    from "../models/attachment.model";
import { TicketDraftModel }   from "../models/ticketDraft.model";
import { TicketWatcherModel } from "../models/ticketWatcher.model";

// ── Fixed seed IDs ──────────────────────────────────────────────────────────
const TENANT_ID   = new Types.ObjectId("665000000000000000000001");
const TICKET_ID   = new Types.ObjectId("665000000000000000000010");
const AGENT_A_ID  = new Types.ObjectId("665000000000000000000020");
const AGENT_B_ID  = new Types.ObjectId("665000000000000000000021");
const CUSTOMER_ID = new Types.ObjectId("665000000000000000000030");

async function seed() {
    const uri = process.env["MONGO_URI"];
    if (!uri) throw new Error("MONGO_URI not set in .env");

    await mongoose.connect(uri);
    console.log("✅ Connected to MongoDB");

    // ── Clean slate ─────────────────────────────────────────────────────────
    await Promise.all([
        TicketModel.deleteMany({ tenantId: TENANT_ID }),
        TicketMessageModel.deleteMany({ tenantId: TENANT_ID }),
        TicketActivityModel.deleteMany({ tenantId: TENANT_ID }),
        AttachmentModel.deleteMany({ tenantId: TENANT_ID }),
        TicketDraftModel.deleteMany({ tenantId: TENANT_ID }),
        TicketWatcherModel.deleteMany({ tenantId: TENANT_ID }),
    ]);
    console.log("🗑  Cleared existing seed data");

    // ── Ticket ───────────────────────────────────────────────────────────────
    const ticket = await TicketModel.create({
        _id:        TICKET_ID,
        tenantId:   TENANT_ID,
        createdBy:  AGENT_A_ID,
        updatedBy:  AGENT_A_ID,
        subject:    "Cannot access customer portal after password reset",
        status:     "OPEN",
        priority:   "HIGH",
        channel:    "EMAIL",
        customerId: CUSTOMER_ID,
        assigneeId: AGENT_A_ID,
        tags:       ["portal", "auth", "password-reset"],
        sla: {
            firstResponseDue:      new Date(Date.now() + 4 * 60 * 60 * 1000),
            resolutionDue:         new Date(Date.now() + 24 * 60 * 60 * 1000),
            firstResponseBreached: false,
            resolutionBreached:    false,
        },
    });
    console.log("🎫 Ticket created:", ticket._id.toString());

    // ── Messages ─────────────────────────────────────────────────────────────
    const customerMsg = await TicketMessageModel.create({
        tenantId:         TENANT_ID,
        createdBy:        AGENT_A_ID,
        updatedBy:        AGENT_A_ID,
        ticketId:         TICKET_ID,
        messageType:      "CUSTOMER_MESSAGE",
        visibility:       "PUBLIC",
        channel:          "EMAIL",
        senderCustomerId: CUSTOMER_ID,
        senderEmail:      "customer@example.com",
        recipientEmails:  ["support@company.com"],
        subject:          "Re: Cannot access customer portal",
        bodyText:         "Hi, I still cannot log in. Please help urgently!",
        deliveryStatus:   "DELIVERED",
    });

    const agentReply = await TicketMessageModel.create({
        tenantId:       TENANT_ID,
        createdBy:      AGENT_A_ID,
        updatedBy:      AGENT_A_ID,
        ticketId:       TICKET_ID,
        messageType:    "AGENT_REPLY",
        visibility:     "PUBLIC",
        channel:        "EMAIL",
        senderUserId:   AGENT_A_ID,
        recipientEmails: ["customer@example.com"],
        subject:        "Re: Cannot access customer portal",
        bodyText:       "Hi! I have reset your session tokens. Please try again now.",
        deliveryStatus: "SENT",
    });

    const privateNote = await TicketMessageModel.create({
        tenantId:         TENANT_ID,
        createdBy:        AGENT_A_ID,
        updatedBy:        AGENT_A_ID,
        ticketId:         TICKET_ID,
        messageType:      "PRIVATE_NOTE",
        visibility:       "INTERNAL",
        channel:          "PORTAL",
        senderUserId:     AGENT_A_ID,
        mentionedUserIds: [AGENT_B_ID],
        bodyText:         "@bob — can you check the auth service logs on this one?",
        deliveryStatus:   "SENT",
    });

    console.log("💬 Messages seeded:", customerMsg._id, agentReply._id, privateNote._id);

    // ── Attachment ───────────────────────────────────────────────────────────
    const attachment = await AttachmentModel.create({
        tenantId:         TENANT_ID,
        createdBy:        CUSTOMER_ID,
        updatedBy:        CUSTOMER_ID,
        ticketId:         TICKET_ID,
        messageId:        customerMsg._id,
        uploadedByCustomerId: CUSTOMER_ID,
        fileName:         "screenshot-error.png",
        mimeType:         "image/png",
        size:             204800,
        storageProvider:  "S3",
        storageKey:       "tenants/665000000000000000000001/tickets/665000000000000000000010/screenshot-error.png",
        checksum:         "abc123checksum",
        visibility:       "PUBLIC",
        scanStatus:       "SAFE",
    });
    console.log("📎 Attachment seeded:", attachment._id.toString());

    // ── Draft ────────────────────────────────────────────────────────────────
    const draft = await TicketDraftModel.create({
        tenantId: TENANT_ID,
        ticketId: TICKET_ID,
        userId:   AGENT_B_ID,
        mode:     "REPLY",
        bodyText: "Hi, I looked at the auth logs. The session was invalidated due to...",
        bodyHtml: "<p>Hi, I looked at the auth logs. The session was invalidated due to...</p>",
    });
    console.log("📝 Draft seeded:", draft._id.toString());

    // ── Watcher ──────────────────────────────────────────────────────────────
    await TicketWatcherModel.create([
        { tenantId: TENANT_ID, ticketId: TICKET_ID, userId: AGENT_A_ID, notificationLevel: "ALL" },
        { tenantId: TENANT_ID, ticketId: TICKET_ID, userId: AGENT_B_ID, notificationLevel: "MENTIONS_ONLY" },
    ]);
    console.log("👁  Watchers seeded");

    // ── Activities ───────────────────────────────────────────────────────────
    await TicketActivityModel.insertMany([
        {
            tenantId:    TENANT_ID,
            ticketId:    TICKET_ID,
            eventType:   "TICKET_CREATED",
            actorUserId: AGENT_A_ID,
            source:      "USER",
            message:     "Ticket created",
        },
        {
            tenantId:    TENANT_ID,
            ticketId:    TICKET_ID,
            eventType:   "REPLY_ADDED",
            actorUserId: AGENT_A_ID,
            source:      "USER",
            message:     "Agent reply sent",
            metadata:    { messageId: agentReply._id.toString() },
        },
        {
            tenantId:    TENANT_ID,
            ticketId:    TICKET_ID,
            eventType:   "PRIVATE_NOTE_ADDED",
            actorUserId: AGENT_A_ID,
            source:      "USER",
            message:     "Private note added",
            metadata:    { messageId: privateNote._id.toString() },
        },
        {
            tenantId:    TENANT_ID,
            ticketId:    TICKET_ID,
            eventType:   "ATTACHMENT_UPLOADED",
            actorUserId: AGENT_A_ID,
            source:      "USER",
            message:     "Attachment uploaded: screenshot-error.png",
            metadata:    { attachmentId: attachment._id.toString(), fileName: "screenshot-error.png" },
        },
        {
            tenantId: TENANT_ID,
            ticketId: TICKET_ID,
            eventType: "ASSIGNMENT_CHANGED",
            actorUserId: AGENT_A_ID,
            source: "USER",
            changes: [{ field: "assigneeId", oldValue: null, newValue: AGENT_A_ID.toString() }],
        },
    ]);
    console.log("📋 Activities seeded");

    console.log("\n✅ Seed complete!");
    console.log("─────────────────────────────────────────────────────────");
    console.log("  Login credentials:");
    console.log("    alice@company.com  / Password123!  (AGENT)");
    console.log("    bob@company.com    / Password123!  (AGENT)");
    console.log("    admin@company.com  / AdminPass123! (ADMIN)");
    console.log("─────────────────────────────────────────────────────────");
    console.log("  Postman env vars:");
    console.log("    TENANT_ID   =", TENANT_ID.toString());
    console.log("    TICKET_ID   =", TICKET_ID.toString());
    console.log("    AGENT_A_ID  =", AGENT_A_ID.toString());
    console.log("    AGENT_B_ID  =", AGENT_B_ID.toString());
    console.log("    CUSTOMER_ID =", CUSTOMER_ID.toString());
    console.log("─────────────────────────────────────────────────────────");

    await mongoose.disconnect();
}

seed().catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
});
