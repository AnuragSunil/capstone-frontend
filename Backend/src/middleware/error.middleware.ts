import { Request, Response, NextFunction } from "express";
import multer from "multer";

interface AppError extends Error {
    statusCode?: number;
    status?: number;
    code?: string;
}

const errorMiddleware = (
    err: AppError,
    req: Request,
    res: Response,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _next: NextFunction,
): void => {
    // Log full detail server-side only — never leak stack traces to clients
    console.error({
        method:  req.method,
        path:    req.path,
        message: err.message,
        stack:   err.stack,
    });

    // ── Multer errors (file-type rejection, size exceeded) ──
    if (err instanceof multer.MulterError) {
        const msg = err.code === "LIMIT_FILE_SIZE"
            ? "File exceeds the 10 MB size limit"
            : `Upload error: ${err.message}`;
        res.status(400).json({ success: false, message: msg });
        return;
    }

    // ── Custom file-filter rejection (non-MulterError thrown by fileFilter) ──
    if (err.message?.startsWith("Unsupported file type")) {
        res.status(400).json({ success: false, message: err.message });
        return;
    }

    const status =
        typeof err.statusCode === "number" ? err.statusCode :
        typeof err.status     === "number" ? err.status     : 500;

    res.status(status).json({
        success: false,
        message: status < 500 ? err.message : "An unexpected error occurred",
    });
};

export default errorMiddleware;
