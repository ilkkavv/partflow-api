import pool from "../db/connection.js";

export interface RequestItem {
    part_id?: string;
    name?: string;
    description?: string;
    manufacturer_id?: string;
    quantity: number;
}

export type TicketStatus = "requested" | "processed" | "received" | "cancelled";

export interface TicketItem {
    id: number;
    ticket_id: number;
    part_id: string | null;
    name: string | null;
    description: string | null;
    manufacturer_id: string | null;
    quantity: number;
    photo: Buffer | null;
}

export interface Ticket {
    id: number;
    requester_id: string;
    machine_id: string | null;
    status: TicketStatus;
    created_at: Date;
    updated_at: Date;
    needed_by: string | null;
    items: TicketItem[];
}

/**
 * Retrieves all tickets with their associated items.
 * Items are aggregated into a JSON array, and photos are encoded as Base64.
 *
 * @returns All tickets ordered by ID in ascending order.
 */
export async function getAllTickets(): Promise<Ticket[]> {
    const result = await pool.query<Ticket>(`
        SELECT
            ticket.*,
            COALESCE(
                json_agg(
                    json_build_object(
                        'id', ticket_item.id,
                        'ticket_id', ticket_item.ticket_id,
                        'part_id', ticket_item.part_id,
                        'name', ticket_item.name,
                        'description', ticket_item.description,
                        'manufacturer_id', ticket_item.manufacturer_id,
                        'quantity', ticket_item.quantity,
                        'photo', encode(ticket_item.photo, 'base64')
                    )
                ) FILTER (WHERE ticket_item.id IS NOT NULL),
                '[]'
            ) AS items
        FROM ticket
        LEFT JOIN ticket_item
            ON ticket_item.ticket_id = ticket.id
        GROUP BY ticket.id
        ORDER BY ticket.id;
    `);

    return result.rows;
}

/**
 * Retrieves all tickets belonging to a specific requester.
 * Items are aggregated into a JSON array, and photos are encoded as Base64.
 *
 * @param requesterId - UUID of the requester.
 * @returns Matching tickets ordered by creation date, newest first.
 */
export async function getTicketsByRequesterId(
    requesterId: string
): Promise<Ticket[]> {
    const result = await pool.query<Ticket>(`
        SELECT
            ticket.*,
            COALESCE(
                json_agg(
                    json_build_object(
                        'id', ticket_item.id,
                        'ticket_id', ticket_item.ticket_id,
                        'part_id', ticket_item.part_id,
                        'name', ticket_item.name,
                        'description', ticket_item.description,
                        'manufacturer_id', ticket_item.manufacturer_id,
                        'quantity', ticket_item.quantity,
                        'photo', encode(ticket_item.photo, 'base64')
                    )
                ) FILTER (WHERE ticket_item.id IS NOT NULL),
                '[]'
            ) AS items
        FROM ticket
        LEFT JOIN ticket_item
            ON ticket_item.ticket_id = ticket.id
        WHERE ticket.requester_id = $1
        GROUP BY ticket.id
        ORDER BY ticket.created_at DESC;
    `, [requesterId]);

    return result.rows;
}

/**
 * Creates a ticket and its associated items in a single transaction.
 * Rolls back all changes if any database operation fails.
 *
 * @param requesterId - UUID of the requester.
 * @param items - Items to include in the ticket.
 * @returns The created ticket with its saved items.
 */
export async function createTicket(
    requesterId: string,
    items: RequestItem[]
) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const ticketResult = await client.query(
            `INSERT INTO ticket (requester_id)
             VALUES ($1)
             RETURNING *`,
            [requesterId]
        );

        const ticket = ticketResult.rows[0];
        const savedItems = [];

        for (const item of items) {
            const itemResult = await client.query(
                `INSERT INTO ticket_item (
                    ticket_id,
                    part_id,
                    name,
                    description,
                    manufacturer_id,
                    quantity
                 )
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING *`,
                [
                    ticket.id,
                    item.part_id ?? null,
                    item.name ?? null,
                    item.description ?? null,
                    item.manufacturer_id ?? null,
                    item.quantity
                ]
            );

            savedItems.push(itemResult.rows[0]);
        }

        await client.query("COMMIT");

        return {
            ...ticket,
            request_item: savedItems
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Updates the status of an existing ticket.
 *
 * @param ticketId - ID of the ticket to update.
 * @param status - New status for the ticket.
 * @returns The updated ticket, or undefined if no matching ticket exists.
 */
export async function updateTicketStatus(
    ticketId: number,
    status: TicketStatus
) {
    const result = await pool.query(
        `UPDATE ticket
         SET status = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [status, ticketId]
    );

    return result.rows[0];
}

/**
 * Deletes a ticket only if its status is cancelled or received.
 * Associated ticket items are also deleted through the database foreign key cascade.
 *
 * @param ticketId - ID of the ticket to delete.
 * @returns True if a ticket was deleted, otherwise false.
 */
export async function deleteTicket(ticketId: number): Promise<boolean> {
    const result = await pool.query(
        `DELETE FROM ticket
         WHERE id = $1
         AND status IN ('cancelled', 'received')`,
        [ticketId]
    );

    return result.rowCount === 1;
}
