import pool from "../db/connection.js";

export interface RequestItem {
    part_id?: string;
    name?: string;
    description?: string;
    manufacturer_id?: string;
    quantity: number;
}

export type TicketStatus = "requested" | "processed" | "received";

export interface Ticket {
    id: number;
    requester_id: string;
    machine_id: string | null;
    status: TicketStatus;
    created_at: Date;
    updated_at: Date;
    needed_by: string | null;
}

export async function getAllTickets(): Promise<Ticket[]> {
    const result = await pool.query<Ticket>(
        "SELECT * FROM ticket"
    );

    return result.rows;
}

export async function getTicketById(id: number): Promise<Ticket | null> {
    const result = await pool.query<Ticket>(
        "SELECT * FROM ticket WHERE id = $1",
        [id]
    );

    return result.rows[0] ?? null;
}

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

export async function deleteTicket(ticketId: number): Promise<boolean> {
    const result = await pool.query(
        "DELETE FROM ticket WHERE id = $1",
        [ticketId]
    );

    return result.rowCount === 1;
}
