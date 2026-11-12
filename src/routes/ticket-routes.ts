import { Router } from "express";
import { getAllTickets } from "../repositories/ticket-repository.js";

const router = Router();

router.get("/", async (_req, res, next) => {
    try {
        const tickets = await getAllTickets();

        res.status(200).json(tickets);
    } catch (error) {
        next(error);
    }
});

export default router;
