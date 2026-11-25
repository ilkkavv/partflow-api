import { Router } from "express";
import {
    getAllTickets,
    createTicket,
    deleteTicket,
    getTicketsByRequesterId,
    updateTicketStatus
} from "../repositories/ticket-repository.js";

import type {
    RequestItem,
    TicketStatus
} from "../types/ticket.js";

const router = Router();

/**
 * Retrieves all tickets with their associated items.
 *
 * @returns HTTP 200 with all tickets, or forwards errors to error middleware.
 */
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

/**
 * Retrieves all tickets belonging to a specific requester.
 *
 * @param req.params.id - Requester's UUID.
 * @returns HTTP 200 with matching tickets, or HTTP 400 if the UUID is invalid.
 */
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

/**
 * Creates a ticket with its associated request items.
 *
 * @body requester_id - UUID of the requester.
 * @body request_items - Non-empty array of requested items with positive integer quantities.
 * @body machine_id - Optional machine identifier. Accepts a string or null.
 * @body needed_by - Optional calendar date in YYYY-MM-DD format. Accepts null.
 * @returns HTTP 201 with the created ticket, or HTTP 400 if the input is invalid.
 */
router.post("/", async (req, res, next) => {
    const { requester_id, request_items, machine_id, needed_by } = req.body ?? {};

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

    if (machine_id != null && typeof machine_id !== "string") {
        res.status(400).json({
            message: "machine_id must be a string or null"
        });
        return;
    }

    if (
        needed_by != null &&
        (
            typeof needed_by !== "string" ||
            !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(needed_by) ||
            new Date(needed_by).toJSON()?.slice(0, 10) !== needed_by
        )
    ) {
        res.status(400).json({
            message: "needed_by must be a valid date in YYYY-MM-DD format or null"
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
            request_items as RequestItem[],
            machine_id ?? null,
            needed_by ?? null
        );

        res.status(201).json(ticket);
    } catch (error) {
        next(error);
    }
});

/**
 * Updates the status of an existing ticket.
 *
 * @param req.params.id - ID of the ticket to update.
 * @body status - New ticket status.
 * @returns HTTP 200 with the updated ticket, HTTP 400 for invalid input,
 * or HTTP 404 if the ticket does not exist.
 */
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

    const { status, updater_id } = req.body ?? {};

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

    if (
        typeof updater_id !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(updater_id)
    ) {
        res.status(400).json({
            message: "Updater ID must be a valid UUID"
        });
        return;
    }

    try {
        const ticket = await updateTicketStatus(
            ticketId,
            status as TicketStatus,
            updater_id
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

/**
 * Deletes a ticket if its status is received-complete or cancelled.
 *
 * @param req.params.id - ID of the ticket to delete.
 * @returns HTTP 204 if deleted, HTTP 409 if deletion is not allowed
 * or the ticket does not exist, and HTTP 400 for an invalid ID.
 */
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
                message: "Only received-complete or cancelled tickets can be deleted"
            });
            return;
        }

        res.status(204).send();
    } catch (error) {
        next(error);
    }
});

export default router;
