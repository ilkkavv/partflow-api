# PartFlow Database Normalization

This document describes the normalization of the PostgreSQL database used by the PartFlow prototype. The database stores purchase request tickets in the `ticket` and `ticket_item` tables.

## Table of Contents

- [Scope and Assumptions](#scope-and-assumptions)
- [Starting Point](#starting-point)
- [Normalization](#normalization)
  - [Unnormalized Form](#unnormalized-form)
  - [First Normal Form](#first-normal-form)
  - [Second Normal Form](#second-normal-form)
  - [Third Normal Form](#third-normal-form)
  - [Fourth Normal Form](#fourth-normal-form)
- [Resulting Database Design](#resulting-database-design)
- [Summary](#summary)

## Scope and Assumptions

The analysis covers only the implemented PostgreSQL tables:

- `ticket`
- `ticket_item`

The spare-parts catalog is maintained outside PostgreSQL and is not included in this normalization analysis.

The following assumptions apply:

- Each ticket and ticket item has its own generated primary key.
- Every ticket item belongs to exactly one ticket.
- A ticket can contain multiple ticket items.
- The backend requires at least one item when creating a ticket, but the database does not enforce this minimum.
- `requester_id`, `updater_id`, `machine_id`, `part_id`, and `manufacturer_id` are external identifiers.
- `part_id` is not a candidate key in `ticket_item`.
- Item details are stored as a submission-time snapshot and may differ between tickets.

## Starting Point

A purchase request contains ticket-level data and a repeating collection of requested items:

```text
PURCHASE_REQUEST(
    ticket data,
    request_items[]
)
```

Ticket-level data includes the requester, updater, machine, status, timestamps, delivery destination, needed-by date, and delivery notes. Each requested item includes identifying and descriptive information, lead time, and quantity. The schema reserves an optional photo column for possible future use, but the current prototype API does not accept photos.

The repeating `request_items` collection is suitable for API data transfer but is not a normalized relational structure.

## Normalization

### Unnormalized Form

The initial purchase request is in unnormalized form because it contains a repeating collection of requested items within one record.

Storing the collection in a single column would make individual items difficult to query, validate, and update. Each requested item must therefore be represented as a separate relational row.

### First Normal Form

In First Normal Form, the repeating item collection is flattened so that each row represents one item on one ticket:

```text
TICKET_REQUEST_ITEM(
    ticket_id,
    item_number,
    ticket attributes,
    item attributes
)
```

The conceptual key is `(ticket_id, item_number)`, and every column contains one atomic value. However, ticket-level attributes such as `requester_id`, `status`, `delivery_destination`, and `needed_by` are repeated for every item on the same ticket.

This repetition can cause update, insertion, and deletion anomalies.

### Second Normal Form

Second Normal Form requires every non-key attribute to depend on the complete candidate key.

In the flattened relation, ticket-level attributes depend only on `ticket_id`, while item-level attributes depend on the complete item identity. The relation therefore contains a partial dependency.

The data is decomposed into two relations:

```text
TICKET(
    id,
    ticket attributes
)
```

```text
TICKET_ITEM(
    id,
    ticket_id,
    item attributes
)
```

The implementation uses the generated `ticket_item.id` primary key instead of the conceptual `item_number`. After decomposition, every non-key attribute depends on the primary key of its own relation.

### Third Normal Form

Third Normal Form requires non-key attributes to depend only on candidate keys and not on other non-key attributes.

In `ticket`, all ticket attributes depend on `ticket.id`. External user and machine details are not duplicated locally, so `requester_id`, `updater_id`, and `machine_id` do not introduce transitive dependencies.

In `ticket_item`, all item attributes depend on `ticket_item.id`. Although a `part_id` may be associated with a name, description, or manufacturer in an external catalog, it is not treated as a candidate key in this database. These values form a historical snapshot of the item information submitted with the ticket.

The `received-incomplete` status covers partial deliveries and other delivery issues. The `ticket_incomplete_notes_check` constraint requires the stored ticket to have text in at least one of `delivery_issue_notes` or `partial_delivery_notes`. Both fields depend on `ticket.id` and remain attributes of `ticket` in Third Normal Form.

### Fourth Normal Form

Fourth Normal Form requires relations to contain no independent multivalued dependencies that require further decomposition.

The only repeating collection stored by the database is the set of items belonging to a ticket, and it is already represented by separate rows in `ticket_item`. The implemented tables contain no array-valued attributes or independent repeating groups.

The external spare-parts catalog may contain multivalued machine or customer identifiers, but that catalog is outside the scope of this database.

## Resulting Database Design

The normalized schema consists of the following relations:

```text
TICKET(
    id,
    requester_id,
    updater_id,
    machine_id,
    status,
    created_at,
    updated_at,
    delivery_destination,
    needed_by,
    delivery_issue_notes,
    partial_delivery_notes
)
```

```text
TICKET_ITEM(
    id,
    ticket_id,
    part_id,
    name,
    description,
    manufacturer_id,
    lead_time_days,
    quantity,
    photo
)
```

The one-to-many relationship is implemented through the foreign key:

```text
ticket_item.ticket_id -> ticket.id
```

The foreign key uses `ON UPDATE CASCADE` and `ON DELETE CASCADE`, ensuring that every ticket item references an existing ticket and that deleting a ticket also deletes its items.

## Summary

The repeating item collection is separated from ticket-level data into the `ticket` and `ticket_item` tables. This removes repeated ticket data while preserving submitted item details as historical snapshots.

Under the documented assumptions, the implemented database satisfies First, Second, Third, and Fourth Normal Form. The current delivery statuses, note fields, and lead-time field do not change the normalized structure.

The implemented SQL definition is available in [`schema.sql`](./schema.sql).
