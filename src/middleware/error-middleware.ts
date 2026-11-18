import type { ErrorRequestHandler } from "express";

/**
 * Handles errors passed through Express middleware and route handlers.
 * Logs the error and returns a generic HTTP 500 response.
 * Forwards the error if response headers have already been sent.
 */
const errorMiddleware: ErrorRequestHandler = (
    err,
    _req,
    res,
    next
) => {
    console.error(err);

    if (res.headersSent) {
        next(err);
        return;
    }

    res.status(500).json({
        message: "Internal server error",
    });
};

export default errorMiddleware;
