import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import "dotenv/config";

const expectedKey = process.env.API_KEY;

if (!expectedKey) {
    throw new Error("API_KEY environment variable is required");
}

const expectedKeyBuffer = Buffer.from(expectedKey);

/**
 * Validates the API key provided in the request header.
 * Uses a timing-safe comparison to prevent timing attacks.
 *
 * @returns Continues to the next middleware if the key is valid,
 * otherwise responds with HTTP 401.
 */
const apiKeyMiddleware: RequestHandler = (req, res, next) => {
    const providedKey = req.get("x-api-key");

    if (!providedKey) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    const providedKeyBuffer = Buffer.from(providedKey);

    if (
        providedKeyBuffer.length !== expectedKeyBuffer.length ||
        !timingSafeEqual(providedKeyBuffer, expectedKeyBuffer)
    ) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    next();
};

export default apiKeyMiddleware;
