import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import "dotenv/config";

const expectedKey = process.env.API_KEY;

if (!expectedKey) {
    throw new Error("API_KEY environment variable is required");
}

const expectedKeyBuffer = Buffer.from(expectedKey);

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
