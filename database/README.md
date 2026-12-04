# 🐘 PartFlow Database

## Table of Contents

- [🐘 PartFlow Database](#-partflow-database)
  - [Table of Contents](#table-of-contents)
  - [Overview](#overview)
  - [Project and Integration Context](#project-and-integration-context)
    - [Current Prototype](#current-prototype)
    - [Potential Production Architecture](#potential-production-architecture)
  - [Database Requirements](#database-requirements)
  - [Design Decisions](#design-decisions)
  - [Database Schema](#database-schema)
    - [Entity Relationship Diagram](#entity-relationship-diagram)
    - [Ticket Table](#ticket-table)
    - [Ticket Item Table](#ticket-item-table)
  - [Relationships and Data Integrity](#relationships-and-data-integrity)
  - [Ticket Statuses](#ticket-statuses)
  - [Database Initialization](#database-initialization)
    - [Create the Schema](#create-the-schema)
    - [Insert Development Data](#insert-development-data)
  - [Normalization](#normalization)
  - [Future Architecture and Improvements](#future-architecture-and-improvements)
    - [Business Central and Dataverse Integration](#business-central-and-dataverse-integration)
    - [Database Improvements](#database-improvements)

## Overview

This document describes the PostgreSQL database used by the PartFlow proof-of-concept application.

PartFlow is designed to simplify the spare parts procurement process. Requesters create purchase request tickets containing one or more spare-part items, while buyers use a separate Power Apps application to view submitted tickets and update their statuses.

The PartFlow Power Apps applications do not connect directly to PostgreSQL. They communicate with the PartFlow REST API through a Power Platform custom connector, and the backend performs all database operations.

The current database is intentionally limited in scope and contains two tables:

- `ticket`
- `ticket_item`

The database stores purchase request data created through the prototype. It does not contain the complete spare parts catalog or a copy of the client's production Business Central data.

## Project and Integration Context

The PartFlow prototype was developed for a client that uses **Microsoft Dynamics 365 Business Central**. The client's spare parts information is maintained as part of the item data in Business Central.

In a production implementation, Business Central would be the expected source of the spare parts catalog used by PartFlow. The Power Apps applications would retrieve or synchronize spare-part information from Business Central instead of maintaining a separate hard-coded catalog.

The project team did not have access to the client's Business Central environment during prototype development. The Microsoft licenses available to the project also did not include access to Microsoft Dataverse.

These limitations influenced the architecture of the prototype.

### Current Prototype

The current Power Apps prototype uses a static sample dataset to represent the spare parts catalog.

The sample dataset includes information such as:

- Part identifiers
- Part names
- Descriptions
- Drawing numbers
- Compatible machine identifiers
- Customer identifiers

The prototype does not store all sample catalog attributes in PostgreSQL. Only the values included in the submitted ticket item are persisted.

The current database does not store `drawing_number`, `machine_ids`, or `customer_ids`. The `manufacturer_id` and `photo` fields belong to the backend ticket item model but are not part of the current sample part structure.

When a requester selects an item and submits a ticket, the subset of item values included in the API request is stored in the `ticket_item` table. The complete sample part record is not persisted in PostgreSQL.

The current PostgreSQL database therefore stores the item information submitted with each ticket, but it does not act as the authoritative source of the spare parts catalog.

This approach allows the complete requester and buyer workflow to be demonstrated without requiring access to the client's production systems or data.

No production Business Central data is included in the prototype repository or its development seed data.

### Potential Production Architecture

If the PartFlow prototype is developed into a production application, Microsoft Dataverse could be used as the Power Platform data layer.

Business Central would remain the authoritative source for spare-part and item master data. Dataverse and Business Central would need to be connected through an appropriate supported integration method so that Power Apps could use current spare-part information without relying on hard-coded sample data.

A potential high-level data flow could be:

```text
Microsoft Dynamics 365 Business Central
                    ↓
        Dataverse integration layer
                    ↓
             Power Apps
```

The exact integration method has not yet been selected. A future implementation would need to determine whether spare-part data should be:

- Retrieved directly from Business Central when needed
- Synchronized from Business Central into Dataverse
- Exposed through virtual tables or another supported integration mechanism
- Cached temporarily for performance or offline use

The final architecture would also need to define which system owns purchase request tickets and their workflow state. Depending on the production requirements, Dataverse could replace the current PostgreSQL database or operate as an integration layer between Power Apps, Business Central, and other backend services.

## Database Requirements

The prototype database must support the following requirements:

- Store purchase request tickets.
- Associate each ticket with the Microsoft Entra ID of its creator.
- Store the Microsoft Entra ID of the user who last updated a ticket.
- Allow a ticket to contain one or more requested items.
- Store the identifying and descriptive information submitted for each item.
- Store the requested quantity of each item.
- Optionally store the expected lead time for each requested item.
- Optionally associate a ticket with a machine identifier.
- Store the destination to which the requested items should be delivered.
- Store the date by which the requested items are needed.
- Track the current processing status of a ticket.
- Store delivery issue details when a received delivery contains incorrect, damaged, or otherwise deficient items.
- Store partial delivery details when only some of the ticket's requested items have been delivered.
- Store ticket creation and modification timestamps.
- Remove a ticket's items automatically when the ticket is deleted.
- Support both requester and buyer Power Apps workflows.

The current prototype database is not required to:

- Store Microsoft user accounts or passwords
- Store application roles
- Maintain the authoritative spare parts catalog
- Replicate Business Central item data
- Store machines or manufacturers as separate entities
- Synchronize data with Business Central or Dataverse

These capabilities may be required in a future production implementation.

## Design Decisions

The database uses a simplified data model consisting of tickets and their requested items.

The following design decisions were made for the prototype:

- `requester_id` stores the Microsoft Entra user ID of the ticket creator.
- `updater_id` stores the Microsoft Entra user ID of the user who last updated the ticket. It is optional until the ticket is updated.
- User profile information is retrieved through Microsoft services and is not duplicated in PostgreSQL.
- `machine_id` is an optional external identifier in the prototype. In production, each ticket must be associated with a machine or project. Maintaining a machine registry and validating identifiers against it are outside the scope of the prototype, so the database allows NULL when no machine identifier is available. When an identifier is provided, it is stored as text.
- `delivery_destination` and `needed_by` are required for every ticket.
- Requested item information is stored directly in `ticket_item`.
- `part_id` represents an external or sample part identifier and is not a foreign key.
- `manufacturer_id` represents an external or sample manufacturer identifier and is not a foreign key.
- `lead_time_days` is included for potential future use but is not currently used by the PartFlow Power Apps applications.
- The `photo` column is reserved for possible future use. The current prototype API does not accept or store photos when tickets are created.
- The spare parts catalog is represented by static sample data in Power Apps.
- Ticket status is stored at the ticket level.
- Individual ticket items do not have separate processing statuses.
- A database check constraint limits tickets to the supported status values.
- `delivery_issue_notes` describes problems in a received delivery, such as an incorrect or damaged item.
- `partial_delivery_notes` describes which parts of a ticket have been delivered when the delivery does not yet contain all requested items.
- The `ticket_incomplete_notes_check` constraint requires at least one of the two notes fields to contain text on a stored `received-incomplete` ticket.
- Authorization and workflow rules are outside the responsibility of the database schema. The current prototype uses shared API key authentication. User- and role-specific authorization is not enforced by the database or backend; the requester and buyer Power Apps applications provide separate user experiences.

Storing the submitted item details in `ticket_item` also creates a snapshot of the information shown to the requester when the ticket was created. This can be useful in a future integration if item names or descriptions later change in Business Central.

The simplified design was selected because PartFlow is a proof of concept and the project did not have access to Dataverse or the client's Business Central environment.

## Database Schema

### Entity Relationship Diagram

The database contains a one-to-many relationship between tickets and ticket items:

![PartFlow PostgreSQL database entity relationship diagram](./diagram.png)

The diagram represents the current implemented PostgreSQL schema and the one-to-many relationship between tickets and ticket items. The external sample part model is not stored in PostgreSQL and is therefore not included in the diagram.

A ticket can technically exist without items at the database level. The backend API requires at least one requested item when a ticket is created.

### Ticket Table

The `ticket` table stores purchase request tickets.

| Column                   | Type          |    Required | Default           | Description                                                                           |
| ------------------------ | ------------- | ----------: | ----------------- | ------------------------------------------------------------------------------------- |
| `id`                     | `SERIAL`      |         Yes | Auto-generated    | Primary key and unique ticket identifier                                              |
| `requester_id`           | `UUID`        |         Yes | —                 | Microsoft Entra user ID of the ticket creator                                         |
| `updater_id`             | `UUID`        |          No | `NULL`            | Microsoft Entra user ID of the user who last updated the ticket                       |
| `machine_id`             | `TEXT`        |          No | `NULL`            | Optional external identifier of the associated machine                                |
| `status`                 | `TEXT`        |         Yes | `requested`       | Current processing status of the ticket                                               |
| `created_at`             | `TIMESTAMPTZ` |         Yes | Current timestamp | Time at which the ticket was created                                                  |
| `updated_at`             | `TIMESTAMPTZ` |         Yes | Current timestamp | Time at which the ticket was last updated                                             |
| `delivery_destination`   | `TEXT`        |         Yes | —                 | Destination to which the requested items should be delivered                          |
| `needed_by`              | `DATE`        |         Yes | —                 | Date by which the requested items are needed                                          |
| `delivery_issue_notes`   | `TEXT`        | No           | `NULL`            | Details about incorrect, damaged, or otherwise deficient items in a received delivery |
| `partial_delivery_notes` | `TEXT`        | No           | `NULL`            | Details about a delivery containing only some of the items requested on the ticket    |

The `status` column uses a check constraint that accepts only the supported ticket statuses.

Both notes columns are nullable. For a stored `received-incomplete` ticket, `ticket_incomplete_notes_check` requires at least one column to be non-empty after trimming spaces. An existing note satisfies this constraint.

The database sets `updated_at` when a ticket is created. It does not update the value automatically after every modification. The backend is responsible for updating it when relevant ticket data changes.

### Ticket Item Table

The `ticket_item` table stores the individual spare-part items contained in a ticket.

| Column            | Type      | Required | Default        | Description                                                 |
| ----------------- | --------- | -------: | -------------- | ----------------------------------------------------------- |
| `id`              | `SERIAL`  |      Yes | Auto-generated | Primary key and unique ticket item identifier               |
| `ticket_id`       | `INTEGER` |      Yes | —              | Identifier of the ticket containing the item                |
| `part_id`         | `TEXT`    |       No | `NULL`         | External or sample identifier of the requested spare part   |
| `name`            | `TEXT`    |      Yes | —              | Name of the requested item at the time of submission        |
| `description`     | `TEXT`    |      Yes | —              | Description of the requested item at the time of submission |
| `manufacturer_id` | `TEXT`    |       No | `NULL`         | External or sample manufacturer identifier                  |
| `lead_time_days`  | `INTEGER` |       No | `NULL`         | Optional expected lead time in days                         |
| `quantity`        | `INTEGER` |      Yes | —              | Number of requested units                                   |
| `photo`           | `BYTEA`   |       No | `NULL`         | Optional binary image data associated with the item         |

The `quantity` column has a check constraint requiring its value to be greater than zero.

When `lead_time_days` is provided, a check constraint requires it to be zero or greater.

In the current prototype, the item values originate from the static sample dataset used by Power Apps. In a production implementation, these values would be expected to originate from Business Central or an integration layer connected to it.

## Relationships and Data Integrity

The `ticket_item.ticket_id` column references `ticket.id`.

```text
ticket (1) ──── (0..*) ticket_item
```

The foreign key uses the following actions:

```sql
ON UPDATE CASCADE
ON DELETE CASCADE
```

This means:

- If a ticket identifier is updated, the related `ticket_id` values are updated automatically.
- If a ticket is deleted, all items belonging to it are deleted automatically.

Every ticket item must belong to an existing ticket. The database does not allow a `ticket_item` row to reference a ticket that does not exist.

The following values are external identifiers and are not enforced through foreign keys:

- `requester_id`
- `updater_id`
- `machine_id`
- `part_id`
- `manufacturer_id`

The systems or sample datasets that provide these identifiers are outside the current PostgreSQL database.

In a future Business Central integration, `part_id` should use a stable identifier that can be mapped reliably to the corresponding Business Central item.

## Ticket Statuses

The `ticket.status` column supports the following values:

| Status                | Description                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `requested`           | The ticket has been submitted and is waiting to be processed.                                  |
| `processed`           | The ticket is being handled by a buyer.                                                        |
| `received-complete`   | All items requested on the ticket have been received.                                          |
| `received-incomplete` | Some requested items are missing, or the delivery has another issue such as an incorrect or damaged item. |
| `cancelled`           | The purchase request has been cancelled.                                                       |

The default status for a new ticket is:

```text
requested
```

The database check constraint prevents unsupported status values from being stored.

Every API status update to `received-incomplete` requires new, non-blank text in at least one of `delivery_issue_notes` or `partial_delivery_notes`, even when the ticket already has notes.

For any valid status update, the backend trims incoming notes and appends non-blank text to the corresponding field, with a blank line between entries. Omitted or blank notes preserve the stored value, including when the status changes.

Rules determining which ticket statuses can be deleted belong to the application layer and are not enforced by the database schema. The database permits a direct SQL `DELETE` operation regardless of ticket status.

## Database Initialization

The database scripts are located in the `database` directory:

```text
database/
├── schema.sql
└── seed.sql
```

The following commands require PostgreSQL command-line tools and access to an existing PostgreSQL database.

### Create the Schema

Run the schema initialization script from the repository root:

```bash
psql \
  -h <host> \
  -p 5432 \
  -U <user> \
  -d <database> \
  -f database/schema.sql
```

For a local PostgreSQL installation:

```bash
psql -h localhost -p 5432 -U postgres -d partflow -f database/schema.sql
```

> [!WARNING]
> The schema initialization script drops the existing `ticket_item` and `ticket` tables before recreating them. Running the script deletes all ticket and ticket item data currently stored in those tables.

Use the script only when initializing or intentionally resetting a development database.

### Insert Development Data

After creating the schema, optional sample data can be inserted with:

```bash
psql \
  -h <host> \
  -p 5432 \
  -U <user> \
  -d <database> \
  -f database/seed.sql
```

For a local PostgreSQL installation:

```bash
psql -h localhost -p 5432 -U postgres -d partflow -f database/seed.sql
```

The seed script inserts example tickets and requested items for development and manual API testing. The data is fictional and does not originate from the client's Business Central environment.

> [!IMPORTANT]
> The seed script assumes that the database has just been initialized and that the first generated ticket identifiers are `1` and `2`. It should not be run against a production database or a database that already contains ticket data.

Database credentials must not be stored in these SQL files or committed to version control.

## Normalization

The normalization process is documented separately.

The separate document describes how the implemented database design relates to First Normal Form (1NF), Second Normal Form (2NF), Third Normal Form (3NF), and other relevant normalization considerations.

It also discusses the intentional use of external identifiers and the decision to store submitted item details as part of each ticket rather than maintaining a separate spare parts catalog in the prototype database.

For more information, see [NORMALIZATION.md](./NORMALIZATION.md).

## Future Architecture and Improvements

### Business Central and Dataverse Integration

A future production implementation should replace the static Power Apps sample data with spare-part information originating from Microsoft Dynamics 365 Business Central.

The integration design should address at least the following questions:

- Is spare-part data retrieved from Business Central in real time or synchronized periodically?
- Is Dataverse used as the primary Power Apps data layer?
- Which system is the authoritative source for purchase request tickets?
- How are Business Central item identifiers mapped to PartFlow ticket items?
- Which item fields need to be copied into a ticket as a historical snapshot?
- How are renamed, discontinued, or unavailable Business Central items handled?
- How are authentication, authorization, and auditing implemented across the systems?
- How are integration failures, retries, and conflicting updates handled?

Business Central should remain the authoritative source for the spare parts catalog unless the client's production architecture defines otherwise.

Dataverse could provide the application data layer for Power Apps and could potentially replace the current PostgreSQL database. Alternatively, PostgreSQL or another backend service could remain responsible for ticket workflow data while Dataverse acts as an integration layer.

The final choice should be based on the client's licensing, security requirements, integration capabilities, data ownership rules, and operational requirements.

### Database Improvements

If PostgreSQL remains part of the production architecture, the following improvements should be considered:

- Introduce database migrations instead of recreating tables with `schema.sql`.
- Add indexes for frequently queried columns such as `requester_id`, `status`, `created_at`, and `ticket_id`.
- Update `updated_at` automatically with a database trigger.
- Consider making `lead_time_days` required so that the earliest estimated delivery date can be calculated for requested items.
- Introduce a ticket update history or audit log that records the ticket status, `updater_id`, `updated_at`, `delivery_issue_notes`, and `partial_delivery_notes` for each update. This would associate each note entry and status change with the update that recorded it, including its author and timestamp.
- Add a status to each `ticket_item` so that ordering and delivery progress can be tracked separately for every requested item. This would allow partial, complete, incorrect, or damaged deliveries to be associated with the affected items instead of being described only in ticket-level notes. The overall ticket status could then be derived from or synchronized with its item statuses.
- Replace hard deletion with archival or soft deletion.
- Add database-level protection for terminal ticket deletion rules where appropriate.
- Store image files in object storage and keep only their references in PostgreSQL.
- Use stable Business Central item identifiers for external references.
- Add synchronization metadata if Business Central data is cached or replicated.
- Introduce separate machine or manufacturer entities if they are not managed by an external system.
- Use a dedicated PostgreSQL application user with only the permissions required by the backend.
- Manage schema changes through an automated deployment or migration process.
- Add backup, restoration, monitoring, and disaster recovery procedures.

These improvements are outside the scope of the current course prototype.
