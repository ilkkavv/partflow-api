import pool from "../db/connection.js";

export async function getAllTickets() {
    const result = await pool.query(
        "SELECT * FROM tickets"
    );

    return result.rows;
}
