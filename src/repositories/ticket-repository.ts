import pool from "../db/connection.js";
import type {
    RequestItem,
    Ticket,
    TicketStatus
} from "../types/ticket.js";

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
                        'lead_time_days', ticket_item.lead_time_days,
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
                        'lead_time_days', ticket_item.lead_time_days,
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
 * @param deliveryDestination - Where the requested parts should be delivered.
 * @param neededBy - Required delivery date.
 * @param machineId - Optional machine identifier.
 * @returns The created ticket with its saved items.
 */
export async function createTicket(
    requesterId: string,
    items: RequestItem[],
    deliveryDestination: string,
    neededBy: string,
    machineId: string | null = null
): Promise<Ticket> {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const ticketResult = await client.query(
            `INSERT INTO ticket (
                requester_id,
                machine_id,
                delivery_destination,
                needed_by
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [requesterId, machineId, deliveryDestination, neededBy]
        );

        const ticket = ticketResult.rows[0];
        const savedItems: Ticket["items"] = [];

        for (const item of items) {
            const itemResult = await client.query(
                `INSERT INTO ticket_item (
                    ticket_id,
                    part_id,
                    name,
                    description,
                    manufacturer_id,
                    lead_time_days,
                    quantity
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *`,
                [
                    ticket.id,
                    item.part_id ?? null,
                    item.name,
                    item.description,
                    item.manufacturer_id ?? null,
                    item.lead_time_days ?? null,
                    item.quantity
                ]
            );

            savedItems.push({
                ...itemResult.rows[0],
                photo: null
            });
        }

        await client.query("COMMIT");

        return {
            ...ticket,
            items: savedItems
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Updates a ticket's status and updater information.
 * Appends new delivery notes to their respective fields when provided.
 *
 * @param ticketId - ID of the ticket to update.
 * @param status - New ticket status.
 * @param updaterId - UUID of the user performing the update.
 * @param deliveryIssueNotes - Optional delivery issue notes to append.
 * @param partialDeliveryNotes - Optional partial delivery notes to append.
 * @returns The updated ticket, or undefined if no ticket was found.
 */
export async function updateTicketStatus(
    ticketId: number,
    status: TicketStatus,
    updaterId: string,
    deliveryIssueNotes?: string,
    partialDeliveryNotes?: string
): Promise<Ticket | undefined> {
    const result = await pool.query<Ticket>(
        `UPDATE ticket
         SET status = $1,
             updater_id = $2,
             updated_at = CURRENT_TIMESTAMP,
             delivery_issue_notes = CASE
                 WHEN $4::text IS NULL THEN delivery_issue_notes
                 ELSE concat_ws(
                     E'\n\n',
                     NULLIF(delivery_issue_notes, ''),
                     $4::text
                 )
             END,
             partial_delivery_notes = CASE
                 WHEN $5::text IS NULL THEN partial_delivery_notes
                 ELSE concat_ws(
                     E'\n\n',
                     NULLIF(partial_delivery_notes, ''),
                     $5::text
                 )
             END
         WHERE id = $3
         RETURNING *`,
        [
            status,
            updaterId,
            ticketId,
            deliveryIssueNotes?.trim() || null,
            partialDeliveryNotes?.trim() || null
        ]
    );

    return result.rows[0];
}

/**
 * Deletes a ticket only if its status is received-complete or cancelled.
 * Associated ticket items are also deleted through the database foreign key cascade.
 *
 * @param ticketId - ID of the ticket to delete.
 * @returns True if a ticket was deleted, otherwise false.
 */
export async function deleteTicket(ticketId: number): Promise<boolean> {
    const result = await pool.query(
        `DELETE FROM ticket
         WHERE id = $1
         AND status IN ('received-complete', 'cancelled')`,
        [ticketId]
    );

    return result.rowCount === 1;
}
