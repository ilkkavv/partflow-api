-- File: seed.sql

-- -----------------------------------------------------------------------------
-- INSERT: ticket
-- -----------------------------------------------------------------------------

INSERT INTO ticket
    (requester_id, updater_id, machine_id, status, delivery_destination, needed_by)
VALUES
    (
        '550e8400-e29b-41d4-a716-446655440001',
        NULL,
        'MACHINE-001',
        'requested',
        'Warehouse A',
        '2026-12-15'
    ),
    (
        '550e8400-e29b-41d4-a716-446655440002',
        '550e8400-e29b-41d4-a716-446655440000',
        'MACHINE-002',
        'processed',
        'Workshop B',
        '2026-12-20'
    );


-- -----------------------------------------------------------------------------
-- INSERT: ticket_item
-- -----------------------------------------------------------------------------

-- Ticket 1 --------------------------------------------------------------------

INSERT INTO ticket_item
    (ticket_id, part_id, name, description, manufacturer_id, lead_time_days, quantity)
VALUES
    (1, 'PART-001', 'Hydraulic pump', 'Replacement hydraulic pump', 'HP-4500', 14, 1),
    (1, 'PART-002', 'Hydraulic hose', 'High-pressure hydraulic hose', 'HH-220', 5, 4),
    (1, 'PART-003', 'Oil filter', 'Hydraulic oil filter element', 'OF-100', 3, 2);


-- Ticket 2 --------------------------------------------------------------------

INSERT INTO ticket_item
    (ticket_id, part_id, name, description, manufacturer_id, lead_time_days, quantity)
VALUES
    (2, 'PART-004', 'Conveyor belt', 'Rubber conveyor belt 500mm', 'CB-500', 10, 1),
    (2, 'PART-005', 'Roller bearing', 'Conveyor roller bearing', 'RB-6205', 7, 8);


-- End of file
