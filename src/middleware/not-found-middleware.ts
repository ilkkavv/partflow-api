import type { RequestHandler } from "express";

/**
 * Handles requests that do not match any registered route.
 * Returns HTTP 404 with a JSON error message.
 */
const notFoundMiddleware: RequestHandler = (_req, res) => {
    res.status(404).json({
        message: "Route not found",
    });
};

export default notFoundMiddleware;
