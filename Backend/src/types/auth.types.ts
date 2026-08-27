import { Request } from "express";

export interface JwtPayload {
    userId: string;
    tenantId: string;
    role: UserRole;
    iat?: number;
    exp?: number;
}

export type UserRole = "AGENT" | "ADMIN" | "AUDITOR" | "CUSTOMER";

export interface AuthenticatedRequest extends Request {
    user: JwtPayload;
}
