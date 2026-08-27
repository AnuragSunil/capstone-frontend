import jwt from "jsonwebtoken";
import { JwtPayload } from "../types/auth.types";

/**
 * Verifies an incoming JWT against JWT_SECRET.
 * Throws with statusCode 401 if the token is invalid or expired.
 * The payload is expected to contain { userId, tenantId, role }.
 */
function verifyToken(token: string): JwtPayload {
    const secret = process.env["JWT_SECRET"];
    if (!secret) throw new Error("JWT_SECRET is not configured");

    try {
        return jwt.verify(token, secret, { algorithms: ["HS256"] }) as JwtPayload;
    } catch {
        throw Object.assign(new Error("Invalid or expired token"), { statusCode: 401 });
    }
}

const authService = { verifyToken };
export default authService;
