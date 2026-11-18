# PartFlow Database Normalization

This document describes the normalization process for the PostgreSQL database used by the PartFlow prototype application.

The analysis focuses on transforming a purchase request containing multiple requested items into the implemented `ticket` and `ticket_item` relations.

## Table of Contents

- [PartFlow Database Normalization](#partflow-database-normalization)
  - [Table of Contents](#table-of-contents)
  - [Scope and Assumptions](#scope-and-assumptions)
  - [Starting Point](#starting-point)
  - [Normalization](#normalization)
    - [Unnormalized Form](#unnormalized-form)
    - [First Normal Form](#first-normal-form)
    - [Second Normal Form](#second-normal-form)
    - [Third Normal Form](#third-normal-form)
      - [Ticket Relation](#ticket-relation)
      - [Ticket Item Relation](#ticket-item-relation)
    - [Fourth Normal Form](#fourth-normal-form)
  - [Resulting Database Design](#resulting-database-design)
  - [Summary](#summary)

## Scope and Assumptions

This analysis covers only the relations implemented in the PartFlow PostgreSQL database:

- `ticket`
- `ticket_item`

The spare-parts sample catalog used by the prototype is maintained outside PostgreSQL and is not included in the implemented database schema. Its complete normalization is therefore outside the scope of this document.

The analysis uses the following assumptions:

1. Each ticket is uniquely identified by `ticket.id`.
2. Each ticket item is uniquely identified by `ticket_item.id`.
3. Every ticket item belongs to exactly one ticket.
4. A ticket can contain multiple ticket items.
5. The backend requires at least one item when creating a ticket.
6. The database does not enforce a minimum number of items per ticket.
7. `requester_id`, `machine_id`, `part_id`, and `manufacturer_id` are external identifiers.
8. `part_id` is not a candidate key in `ticket_item`.
9. Item names and descriptions represent values captured when the ticket was submitted.
10. The same `part_id` can appear in multiple tickets.
11. A ticket may contain the same `part_id` more than once unless the application prevents it.

These assumptions are necessary because the implemented database stores purchase request data rather than an authoritative spare-parts catalog.

For the wider project and integration context, see the [project README](../README.md). For the implemented database schema, see the [database documentation](./README.md).

## Starting Point

The normalization process starts from the conceptual purchase request record that the database is designed to store.

Some attributes included in the database model are not yet populated through the current prototype API but are included in the schema to support the intended ticket structure.

Conceptually, one purchase request contains ticket-level information and a repeating collection of requested items:

```text
PURCHASE_REQUEST(
    ticket_id,
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by,

    request_items {
        part_id,
        name,
        description,
        manufacturer_id,
        quantity,
        photo
    }
)
```

The `request_items` attribute is a collection rather than a single atomic value.

An example purchase request could contain:

```text
PURCHASE_REQUEST(
    ticket_id = 1,
    requester_id = "550e8400-e29b-41d4-a716-446655440001",
    machine_id = "MACHINE-001",
    status = "requested",
    created_at = "2026-11-18 10:00:00+02",
    updated_at = "2026-11-18 10:00:00+02",
    needed_by = "2026-12-15",

    request_items = [
        {
            part_id = "PART-001",
            name = "Hydraulic pump",
            description = "Replacement hydraulic pump",
            manufacturer_id = "HP-4500",
            quantity = 1,
            photo = null
        },
        {
            part_id = "PART-002",
            name = "Hydraulic hose",
            description = "High-pressure hydraulic hose",
            manufacturer_id = "HH-220",
            quantity = 4,
            photo = null
        }
    ]
)
```

This nested structure is suitable for transferring data through an API, but it is not a normalized relational database structure.

## Normalization

### Unnormalized Form

The initial purchase request is in unnormalized form because `request_items` is a repeating group containing multiple nested records.

```text
PURCHASE_REQUEST(
    ticket data,
    request_items[]
)
```

Storing the item collection in a single database column would make individual requested items more difficult to query, validate, update, and reference.

The repeating item group must therefore be converted into individual relational rows.

### First Normal Form

First Normal Form requires:

- Every attribute to contain an atomic value
- Repeating groups to be removed
- Every row to be uniquely identifiable
- Values in a column to represent the same type of information

The repeating `request_items` group can first be flattened into a conceptual relation:

```text
TICKET_REQUEST_ITEM(
    ticket_id,
    item_number,
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by,
    part_id,
    name,
    description,
    manufacturer_id,
    quantity,
    photo
)
```

At this stage, the conceptual primary key is:

```text
(ticket_id, item_number)
```

The `item_number` identifies one requested item within a ticket.

Example rows:

| ticket_id | item_number | requester_id | machine_id  | status    | part_id  | name           |
| --------- | ----------- | ------------ | ----------- | --------- | -------- | -------------- |
| 1         | 1           | requester-a  | MACHINE-001 | requested | PART-001 | Hydraulic pump |
| 1         | 2           | requester-a  | MACHINE-001 | requested | PART-002 | Hydraulic hose |

Each requested item is now stored as an individual row, and all attributes contain atomic values.

Binary image data stored as `BYTEA` is treated as one atomic value.

The relation satisfies First Normal Form. However, ticket-level attributes are repeated for every item belonging to the same ticket:

- `requester_id`
- `machine_id`
- `status`
- `created_at`
- `updated_at`
- `needed_by`

This duplication can cause update, insertion, and deletion anomalies.

### Second Normal Form

Second Normal Form requires:

1. The relation to satisfy First Normal Form.
2. Every non-key attribute to depend on the complete candidate key.
3. No non-key attribute to depend on only part of a composite key.

The conceptual 1NF relation uses the composite key:

```text
(ticket_id, item_number)
```

Ticket-level attributes depend only on `ticket_id`:

```text
ticket_id →
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by
```

Item-level attributes depend on the complete item identity:

```text
(ticket_id, item_number) →
    part_id,
    name,
    description,
    manufacturer_id,
    quantity,
    photo
```

Because the ticket-level attributes depend only on part of the composite key, the relation contains a partial dependency and does not satisfy Second Normal Form.

The relation is decomposed into two relations:

```text
TICKET(
    id,
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by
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
    quantity,
    photo
)
```

The implementation uses the generated `ticket_item.id` surrogate key instead of the conceptual `item_number`.

The `ticket_item.ticket_id` column references the ticket containing the item.

After decomposition, the functional dependencies are:

```text
ticket.id →
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by
```

```text
ticket_item.id →
    ticket_id,
    part_id,
    name,
    description,
    manufacturer_id,
    quantity,
    photo
```

Each relation has a single-column primary key. No non-key attribute depends on only part of a composite key.

The resulting relations satisfy Second Normal Form.

### Third Normal Form

Third Normal Form requires:

1. The relations to satisfy Second Normal Form.
2. Non-key attributes to depend only on candidate keys.
3. No non-key attribute to determine another non-key attribute.

#### Ticket Relation

The `ticket` relation contains:

```text
TICKET(
    id,
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by
)
```

The functional dependency is:

```text
id →
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by
```

The relation does not store requester names, email addresses, machine names, or other information that would depend on `requester_id` or `machine_id`.

These values are external identifiers rather than references to locally stored entities.

No transitive dependency requiring decomposition exists in the `ticket` relation.

#### Ticket Item Relation

The `ticket_item` relation contains:

```text
TICKET_ITEM(
    id,
    ticket_id,
    part_id,
    name,
    description,
    manufacturer_id,
    quantity,
    photo
)
```

The functional dependency is:

```text
id →
    ticket_id,
    part_id,
    name,
    description,
    manufacturer_id,
    quantity,
    photo
```

It might appear that the following dependency exists:

```text
part_id →
    name,
    description,
    manufacturer_id
```

This dependency is not assumed in the implemented database.

The same `part_id` can occur in multiple ticket item records with values captured at different submission times. Because these snapshot values may differ, `part_id` is not assumed to determine `name`, `description`, or `manufacturer_id` in the local database.

The remaining item attributes represent a snapshot of the information submitted with the ticket. Item names and descriptions may change in an external catalog without changing historical ticket data.

For this reason:

- `part_id` is not treated as a candidate key in `ticket_item`.
- No separate `part` relation is introduced.
- Item names and descriptions remain part of the submitted ticket item.

No transitive dependency requiring further decomposition is assumed under the current requirements.

Both implemented relations satisfy Third Normal Form.

### Fourth Normal Form

Fourth Normal Form requires:

1. The relations to satisfy the previous normal forms.
2. The relations to contain no independent multivalued dependencies that require further decomposition.

A ticket can contain multiple requested items. This relationship is represented by the separate `ticket_item` relation:

```text
ticket (1) ──── (0..*) ticket_item
```

Each requested item is represented by its own row and belongs to one ticket.

The implemented PostgreSQL relations do not contain array-valued attributes or multiple independent repeating groups.

The `photo` column contains one optional binary value for one ticket item and does not represent a multivalued dependency.

The external sample catalog contains multivalued `machine_ids` and `customer_ids` attributes. Because the sample catalog is not stored in PostgreSQL, these attributes are excluded from this normalization process.

If the sample catalog were later stored in a relational database, it would require a separate normalization analysis and could result in relations such as:

```text
PART(
    part_id,
    name,
    description,
    drawing_number
)
```

```text
PART_MACHINE(
    part_id,
    machine_id
)
```

```text
PART_CUSTOMER(
    part_id,
    customer_id
)
```

No multivalued dependencies requiring additional decomposition have been identified in the implemented `ticket` and `ticket_item` relations.

The resulting database design satisfies Fourth Normal Form under the documented assumptions.

## Resulting Database Design

The normalization process results in two implemented relations:

```text
TICKET(
    id,
    requester_id,
    machine_id,
    status,
    created_at,
    updated_at,
    needed_by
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
    quantity,
    photo
)
```

The relationship is implemented using:

```text
ticket_item.ticket_id → ticket.id
```

The foreign key uses:

```sql
ON UPDATE CASCADE
ON DELETE CASCADE
```

This means:

- Every ticket item must reference an existing ticket.
- Updating a ticket identifier updates the related foreign keys.
- Deleting a ticket also deletes all ticket items belonging to it.

The backend API requires at least one ticket item when creating a ticket. This minimum cardinality is an application-level rule and is not enforced directly by the database schema.

The implemented SQL definition is available in [`schema.sql`](./schema.sql).

## Summary

The normalization process begins with an unnormalized purchase request containing ticket data and a repeating collection of requested items:

```text
PURCHASE_REQUEST(
    ticket data,
    request_items[]
)
```

First Normal Form removes the repeating group by representing every requested item as an individual row.

Second Normal Form separates ticket-level attributes from item-level attributes, producing:

```text
TICKET
TICKET_ITEM
```

No additional decomposition is required for Third Normal Form because:

- User and machine details are not stored locally.
- External identifiers do not determine local entity records.
- `part_id` is not a candidate key in `ticket_item`.
- Ticket item information is stored as a submission-time snapshot.
- PostgreSQL does not maintain the authoritative spare-parts catalog.

No multivalued dependencies requiring further decomposition have been identified in the implemented relations.

The resulting schema satisfies 1NF, 2NF, 3NF, and 4NF under the documented prototype requirements and dependency assumptions.

The external spare-parts sample catalog is outside the implemented PostgreSQL database scope. Its array-valued machine and customer identifiers would require a separate normalization analysis if the catalog were later stored in a relational database.
