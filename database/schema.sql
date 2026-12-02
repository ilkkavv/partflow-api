-- File: schema.sql
-- Description: PartFlow ticket database schema

-- -----------------------------------------------------------------------------
-- CREATE TABLES
-- -----------------------------------------------------------------------------

DROP TABLE IF EXISTS ticket_item;

DROP TABLE IF EXISTS ticket;

CREATE TABLE ticket
(
    id SERIAL PRIMARY KEY,
    requester_id UUID NOT NULL,
    updater_id UUID,
    machine_id TEXT,
    status TEXT NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'processed', 'received-complete', 'received-partial', 'received-incomplete', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivery_destination TEXT NOT NULL,
    needed_by DATE NOT NULL,
    delivery_issue_notes TEXT,
    partial_delivery_notes TEXT,

    CONSTRAINT ticket_delivery_issue_notes_check
        CHECK (
            status <> 'received-incomplete'
            OR (
                delivery_issue_notes IS NOT NULL
                AND TRIM(delivery_issue_notes) <> ''
            )
        ),

    CONSTRAINT ticket_partial_delivery_notes_check
        CHECK (
            status <> 'received-partial'
            OR (
                partial_delivery_notes IS NOT NULL
                AND TRIM(partial_delivery_notes) <> ''
            )
        )
);

CREATE TABLE ticket_item
(
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL,
    part_id TEXT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    manufacturer_id TEXT,
    lead_time_days INTEGER
        CHECK (lead_time_days >= 0),
    quantity INTEGER NOT NULL
        CHECK (quantity > 0),
    photo BYTEA,

    CONSTRAINT ticket_item__ticket_fk
    FOREIGN KEY (ticket_id)
    REFERENCES ticket(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
);

-- End of file
