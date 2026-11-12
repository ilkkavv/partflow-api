import { Router } from "express";
import {
    getAllTickets,
    createTicket,
    type RequestItem,
    getTicketById,
    type Ticket,
    type TicketStatus
} from "../repositories/ticket-repository.js";

const router = Router();

router.get("/", async (_req, res, next) => {
    try {
        console.log("GET /api/ticket received");

        const tickets = await getAllTickets();

        res.status(200).json(tickets);
    } catch (error) {
        console.error("Failed to fetch tickets:", error);
        next(error);
    }
});

router.get("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ error: "Invalid ticket ID" });
        }

        const ticket = await getTicketById(id);

        if (!ticket) {
            return res.status(404).json({ error: "Ticket not found" });
        }

        return res.json(ticket);
    } catch (error) {
        next(error);
    }
});

router.post("/", async (req, res, next) => {
    const { requester_id, request_items } = req.body ?? {};

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        typeof requester_id !== "string" ||
        !uuidPattern.test(requester_id)
    ) {
        res.status(400).json({
            message: "requester_id must be a valid UUID"
        });
        return;
    }

    if (!Array.isArray(request_items) || request_items.length === 0) {
        res.status(400).json({
            message: "request_item must contain at least one item"
        });
        return;
    }

    const optionalTextFields = [
        "part_id",
        "name",
        "description",
        "manufacturer_id"
    ] as const;

    const itemsAreValid = request_items.every((item: unknown) => {
        if (
            typeof item !== "object" ||
            item === null ||
            Array.isArray(item)
        ) {
            return false;
        }

        const value = item as Record<string, unknown>;
        const quantity = value.quantity;

        return (
            typeof quantity === "number" &&
            Number.isInteger(quantity) &&
            quantity > 0 &&
            quantity <= 2147483647 &&
            optionalTextFields.every(
                (field) =>
                    value[field] === undefined ||
                    typeof value[field] === "string"
            )
        );
    });

    if (!itemsAreValid) {
        res.status(400).json({
            message:
                "Each item must have a positive integer quantity; optional text fields must be strings"
        });
        return;
    }

    try {
        const ticket = await createTicket(
            requester_id,
            request_items as RequestItem[]
        );

        res.status(201).json(ticket);
    } catch (error) {
        next(error);
    }
});

export default router;
