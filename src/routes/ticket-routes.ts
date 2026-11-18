import { Router } from "express";
import {
    getAllTickets,
    createTicket,
    deleteTicket,
    type RequestItem,
    getTicketsByRequesterId,
    type Ticket,
    type TicketStatus,
    updateTicketStatus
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
        const requesterId = req.params.id;

        const uuidRegex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (!uuidRegex.test(requesterId)) {
            return res.status(400).json({ error: "Invalid requester ID" });
        }

        const tickets = await getTicketsByRequesterId(requesterId);

        return res.json(tickets);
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

router.patch("/:id/status", async (req, res, next) => {
    const id = req.params.id;

    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
        res.status(400).json({
            message: "Ticket id must be a positive integer"
        });
        return;
    }

    const ticketId = Number(id);

    if (!Number.isSafeInteger(ticketId) || ticketId > 2147483647) {
        res.status(400).json({
            message: "Ticket id is out of range"
        });
        return;
    }

    const { status } = req.body ?? {};

    const allowedStatuses: readonly TicketStatus[] = [
        "requested",
        "processed",
        "received",
        "cancelled"
    ];

    if (
        typeof status !== "string" ||
        !allowedStatuses.includes(status as TicketStatus)
    ) {
        res.status(400).json({
            message: "Status must be requested, processed, received or cancelled!"
        });
        return;
    }

    try {
        const ticket = await updateTicketStatus(
            ticketId,
            status as TicketStatus
        );

        if (!ticket) {
            res.status(404).json({
                message: "Ticket not found"
            });
            return;
        }

        res.status(200).json(ticket);
    } catch (error) {
        next(error);
    }
});

router.delete("/:id", async (req, res, next) => {
    const id = req.params.id;

    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
        res.status(400).json({
            message: "Ticket id must be a positive integer"
        });
        return;
    }

    const ticketId = Number(id);

    if (!Number.isSafeInteger(ticketId) || ticketId > 2147483647) {
        res.status(400).json({
            message: "Ticket id is out of range"
        });
        return;
    }

    try {
        const deleted = await deleteTicket(ticketId);

        if (!deleted) {
            res.status(409).json({
                message: "Only received or cancelled tickets can be deleted"
            });
            return;
        }

        res.status(204).send();
    } catch (error) {
        next(error);
    }
});

export default router;
