# ⚙️ PartFlow API

![PartFlow API logo](./docs/assets/logo.png)

![Version](https://img.shields.io/badge/version-0.0.2-orange)

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)

**PartFlow** is a proof-of-concept application developed for a client organization seeking to simplify and improve its spare parts procurement process.

This repository contains the containerized backend and database schema for PartFlow. The backend provides a REST API built with Node.js, Express, and TypeScript, with PostgreSQL used for persistent data storage. It is one component of the wider PartFlow solution, which also includes Microsoft Power Apps frontend applications and a Power Platform custom connector.

## Table of Contents

- [⚙️ PartFlow API](#️-partflow-api)
  - [Table of Contents](#table-of-contents)
  - [PartFlow Project](#partflow-project)
    - [Why a Custom Backend?](#why-a-custom-backend)
    - [Backend Responsibilities](#backend-responsibilities)
    - [Architecture](#architecture)
    - [Prototype Scope](#prototype-scope)
    - [Cloud Deployment](#cloud-deployment)
  - [Features](#features)
  - [API Overview](#api-overview)
    - [Authentication](#authentication)
    - [Endpoints](#endpoints)
    - [Ticket Deletion](#ticket-deletion)
  - [Data Model](#data-model)
  - [Business Rules](#business-rules)
  - [Local Development](#local-development)
    - [Prerequisites](#prerequisites)
    - [Clone the Repository](#clone-the-repository)
    - [PostgreSQL Database](#postgresql-database)
    - [Environment Variables](#environment-variables)
    - [Running with Node.js](#running-with-nodejs)
    - [Running with Docker](#running-with-docker)
      - [Connecting Docker to PostgreSQL](#connecting-docker-to-postgresql)
    - [Testing the Local API](#testing-the-local-api)
    - [Development Workflow](#development-workflow)
      - [Switch to the Development Branch](#switch-to-the-development-branch)
      - [Create a Development Branch](#create-a-development-branch)
  - [Project Structure](#project-structure)
  - [AI Usage](#ai-usage)

## PartFlow Project

PartFlow was developed in response to a client need to improve how spare-part requests are created, communicated, and processed between requesters and buyers.

The proof-of-concept application allows requesters to create purchase request tickets containing one or more spare-part items. A separate buyer application provides a shared view for updating the statuses of submitted tickets.

The project includes:

- Microsoft Power Apps applications for the user interfaces
- A Power Platform custom connector for communicating with the backend
- This Node.js and Express REST API
- A PostgreSQL database for persistent data storage
- AWS infrastructure for hosting the backend and database

PartFlow was developed as part of the **Multidisciplinary Software Project** course at **Tampere University of Applied Sciences (TAMK)**. The course was carried out in collaboration with **Hochschule München University of Applied Sciences**.

### Why a Custom Backend?

Microsoft Dataverse would have been a natural data platform for an application built with Power Apps. However, the Microsoft licenses available to the project did not include access to Dataverse.

For this reason, the project uses a custom REST API and a PostgreSQL database as its data and integration layer. The Power Apps applications communicate with the API through a Power Platform custom connector.

This approach allows the Power Apps applications to share the same data without connecting directly to the database.

### Backend Responsibilities

This backend is responsible for:

- Providing REST API endpoints for creating, retrieving, updating, and deleting purchase request tickets
- Storing tickets and their requested spare-part items in PostgreSQL
- Managing ticket statuses throughout the purchase request process
- Associating each ticket with its creator through the `requester_id` field
- Recording the user responsible for each status update through the `updater_id` field
- Requiring delivery notes when a ticket is updated to `received-incomplete`
- Enabling the requester application to identify and display tickets created by the current user
- Enabling the buyer application to view and process all submitted tickets
- Providing a shared integration point for the PartFlow Power Apps applications

The backend is implemented with Node.js, TypeScript, and Express.

### Architecture

The main data flow is:

`Power Apps → Custom Connector → REST API → PostgreSQL`

The frontend applications do not connect directly to PostgreSQL. All database operations are handled by this backend.

### Prototype Scope

PartFlow was developed as a proof of concept and is not intended to be a production-ready system.

The backend and database are intentionally limited in scope to support the requirements of the course prototype. A production implementation would require further work in areas such as identity-based authentication, fine-grained authorization, automated database migrations, monitoring, testing, scalability, and operational resilience.

### Cloud Deployment

The prototype backend and database are deployed to AWS using:

- Amazon ECR for storing the Docker image
- Amazon ECS for running the containerized backend
- Amazon RDS for PostgreSQL
- AWS security groups for controlling network access

The cloud deployment is intended for demonstration and course project use.

## Features

- REST API for creating, retrieving, updating, and deleting purchase request tickets
- Support for multiple requested spare-part items within a ticket
- Ticket status management using the `requested`, `processed`, `received-complete`, `received-incomplete`, and `cancelled` states
- Association of tickets with their creators through Microsoft Entra user IDs
- Recording the Microsoft Entra user ID responsible for each status update
- Separate notes for partial deliveries and other delivery issues, with new entries appended to existing notes
- Support for separate requester and buyer Power Apps workflows
- Status-based deletion protection that allows only `received-complete` and `cancelled` tickets to be deleted
- PostgreSQL persistence
- API key authentication using the `x-api-key` request header
- Integration with Microsoft Power Apps through a Power Platform custom connector
- Docker-based local development and cloud deployment

## API Overview

The backend provides a REST API for managing purchase request tickets and their requested items.

The API is primarily consumed by the PartFlow Power Apps applications through a Power Platform custom connector. A [Swagger 2.0 API definition](./PartFlowApi.swagger.json) is included in the repository for creating and configuring the connector.

### Authentication

All `/api` endpoints require an API key in the following request header:

```http
x-api-key: <api-key>
```

The health endpoint does not require authentication.

API keys and other credentials must not be committed to version control or included in the OpenAPI definition.

### Endpoints

| Method   | Endpoint                 | Description                                                                  |
| -------- | ------------------------ | ---------------------------------------------------------------------------- |
| `GET`    | `/`                      | Check whether the API is running                                             |
| `GET`    | `/api/ticket`            | Retrieve all tickets and their requested items                               |
| `GET`    | `/api/ticket/:id`        | Retrieve all tickets associated with a requester UUID                        |
| `POST`   | `/api/ticket`            | Create a ticket and its requested items                                      |
| `PATCH`  | `/api/ticket/:id/status` | Update a ticket's status and updater, and append any supplied delivery notes |
| `DELETE` | `/api/ticket/:id`        | Delete a ticket if its status is `received-complete` or `cancelled`          |

Example HTTP requests for development and manual testing are available in `requests.http`.

### Ticket Deletion

Tickets can only be deleted when they have one of the following statuses:

- `received-complete`
- `cancelled`

Tickets with the `requested`, `processed`, or `received-incomplete` status cannot be deleted. This restriction protects active purchase requests and unresolved deliveries from accidental deletion.

An attempt to delete a ticket that does not exist or whose status does not allow deletion returns:

```http
409 Conflict
```

Example response:

```json
{
  "message": "Only received-complete or cancelled tickets can be deleted"
}
```

## Data Model

The PostgreSQL database stores purchase request tickets and their requested spare-part items.

- Each ticket is associated with its creator through the `requester_id` field.
- The `updater_id` field identifies the user responsible for the latest status update.
- A ticket can contain one or more requested items.
- Each requested item belongs to a single ticket.
- Ticket status represents the current stage of the purchase request process.
- Every ticket has a delivery destination and a needed-by date.
- `delivery_issue_notes` records delivery issues such as incorrect or damaged items. `partial_delivery_notes` records which requested items have been delivered or are still missing. Both fields retain earlier entries when the status changes.
- `lead_time_days` is available for potential future use but is not currently used by the PartFlow Power Apps applications.

For table definitions, relationships, constraints, and database setup instructions, see the [database documentation](./database/README.md).

## Business Rules

Ticket statuses represent the current stage of a purchase request:

- `requested` – The ticket has been submitted and is waiting to be processed.
- `processed` – The ticket is being handled by a buyer.
- `received-complete` – All items requested on the ticket have been received.
- `received-incomplete` – Some requested items are missing, or the delivery has another issue such as an incorrect or damaged item.
- `cancelled` – The purchase request has been cancelled.

Every status update requires the updater's Microsoft Entra user ID in `updater_id`. The backend validates the UUID format and updates the ticket's `updated_at` timestamp.

Every PATCH request with status `received-incomplete` must include new, non-blank text in at least one of `delivery_issue_notes` or `partial_delivery_notes`, even when the ticket already has notes.

For any valid status update, the API trims incoming notes and appends non-blank text to the corresponding field, separated from earlier entries by a blank line. Omitted or blank notes preserve the stored value.

Only tickets with the `received-complete` or `cancelled` status can be deleted. Tickets that are still active or have unresolved deliveries are protected from deletion.

The requester and buyer applications use the same backend but provide different workflows:

- The requester application uses `requester_id` to identify and display tickets created by the current user.
- The buyer application can view all submitted tickets and update their statuses.

The current prototype uses a shared API key for accessing protected endpoints. A production implementation would require identity-based authentication and server-side authorization for enforcing user- and role-specific access.

## Local Development

This section explains how to set up and run the PartFlow backend locally using Node.js or Docker. It also provides development workflow instructions for contributors.

### Prerequisites

Make sure the following tools are installed:

- Git
- Node.js 26, matching the Docker image
- npm (included with Node.js)
- PostgreSQL
- Docker or Docker Desktop (optional, for containerized execution)

Verify your Git and Node.js installations:

```bash
git --version
node --version
npm --version
```

### Clone the Repository

Clone the repository and navigate to the project directory:

```bash
git clone https://gitlab.lrz.de/studi_projects/2026ws27_d3i/c3-resand/prototype/partflow-backend
cd partflow-backend
```

### PostgreSQL Database

The backend requires a PostgreSQL database with TLS enabled. The current prototype encrypts the database connection with TLS and uses `rejectUnauthorized: false`, which disables server certificate verification.

Refer to the [PostgreSQL documentation](https://www.postgresql.org/docs/) for instructions on how to:

- Install PostgreSQL
- Start the database server
- Create a new database

Once the database has been created, initialize it by running the following command from the repository root:

```bash
psql -h localhost -p 5432 -U <user> -d <database> -f database/schema.sql
```

This will create the database schema.

> [!WARNING]
> The schema initialization script drops the existing ticket tables and all data stored in them. Run it only when initializing or resetting a development database.

**Note:** For more information about the project database, see the [Database Documentation](./database/README.md).

### Environment Variables

Create a local environment file from the provided template:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the values in .env to match your local environment.

The application uses the following environment variables:

| Variable      | Required | Description                                                |
| ------------- | -------- | ---------------------------------------------------------- |
| `PORT`        | No       | Port on which the HTTP server listens. Defaults to `3000`. |
| `API_KEY`     | Yes      | API key required in the `x-api-key` request header.        |
| `DB_HOST`     | Yes      | Hostname or endpoint of the PostgreSQL database.           |
| `DB_PORT`     | No       | PostgreSQL port. Defaults to `5432`.                       |
| `DB_USER`     | Yes      | PostgreSQL username.                                       |
| `DB_PASSWORD` | Yes      | PostgreSQL password.                                       |
| `DB_NAME`     | Yes      | Name of the PostgreSQL database.                           |

Use a long, randomly generated value for `API_KEY`.

**Important:** Do not commit the `.env` file or any real credentials to version control.

### Running with Node.js

Install the project dependencies from the repository root:

```bash
npm install
```

For development, start the Express backend server with:

```bash
npm run dev
```

Alternatively, build and run the compiled application:

```bash
npm run build
npm start
```

The API should then be available at:

```text
http://localhost:3000
```

To stop the server, press **Ctrl + C** in the terminal.

### Running with Docker

The backend can also be run inside a Docker container.

Build the Docker image from the repository root:

```bash
docker build -t partflow-backend .
```

Start the container using the environment variables from `.env`:

```bash
docker run --rm \
  --name partflow-backend \
  --env-file .env \
  -p 3000:3000 \
  partflow-backend
```

For Windows PowerShell, the command can be written on a single line:

```powershell
docker run --rm --name partflow-backend --env-file .env -p 3000:3000 partflow-backend
```

The API should then be available at:

```text
http://localhost:3000
```

To view the container logs from another terminal:

```bash
docker logs -f partflow-backend
```

To stop the container:

```bash
docker stop partflow-backend
```

#### Connecting Docker to PostgreSQL

Inside a Docker container, `localhost` refers to the container itself, not the host computer.

If PostgreSQL is running directly on Windows or macOS, set the following value in `.env`:

```env
DB_HOST=host.docker.internal
```

On Linux, add the following host mapping to the `docker run` command:

```bash
--add-host=host.docker.internal:host-gateway
```

For example:

```bash
docker run --rm \
  --name partflow-backend \
  --add-host=host.docker.internal:host-gateway \
  --env-file .env \
  -p 3000:3000 \
  partflow-backend
```

Make sure `DB_HOST=host.docker.internal` is also configured in `.env`.

If the backend connects to a remote PostgreSQL server, set `DB_HOST` to the database endpoint instead.

### Testing the Local API

Once the backend is running, verify that it responds to HTTP requests.

Test the root endpoint using curl:

```bash
curl http://localhost:3000/
```

To test a protected endpoint, include the configured API key in the `x-api-key` request header:

```bash
curl -H "x-api-key: your-api-key" \
  http://localhost:3000/api/ticket
```

Replace `your-api-key` with the value configured in your `.env` file.

### Development Workflow

If you plan to contribute to the project, follow the development workflow below.

> [!IMPORTANT]
> Before contributing to the project, please read the [Development Guidelines](./docs/GUIDELINES.md) for the shared development practices, Git workflow, and coding conventions.

#### Switch to the Development Branch

Switch to the `develop` branch:

```bash
git switch develop
```

Pull the latest changes:

```bash
git pull origin develop
```

#### Create a Development Branch

Before making changes, create a new branch from the latest `develop`:

```bash
git switch -c feature/your-feature-name
```

Use the appropriate branch prefix for your changes.

For branch naming conventions, contribution rules, and Git workflow instructions, see the [Development Guidelines](./docs/GUIDELINES.md).

## Project Structure

```text
partflow-backend/
├── src/
│   ├── db/                   - Database connection and connection pool configuration.
│   ├── middleware/           - Authentication and other Express middleware.
│   ├── repositories/         - Database operations and SQL queries.
│   ├── routes/               - REST API endpoints and HTTP request handling.
│   ├── types/                - Shared TypeScript types for tickets and request items.
│   │
│   ├── app.ts                - Express application configuration and route registration.
│   └── index.ts              - Application entry point and HTTP server startup.
│
├── database/
│   ├── README.md             - Database design and setup documentation.
│   ├── NORMALIZATION.md      - Database normalization analysis.
│   ├── schema.sql            - Authoritative PostgreSQL schema definition.
│   ├── seed.sql              - Optional development seed data.
│   └── diagram.png           - Diagram of the implemented database schema.
├── docs/
│   ├── assets/
│   │   └── logo.png          - PartFlow API logo used in this README.
│   └── GUIDELINES.md         - Shared development guidelines.
├── .env.example              - Environment variable template.
├── requests.http             - Example requests for manual API testing.
├── Dockerfile                - Instructions for building the backend Docker image.
├── PartFlowApi.swagger.json  - Swagger 2.0 API definition used by the Power Platform custom connector.
├── package.json              - Project metadata, dependencies, and npm scripts.
└── tsconfig.json             - TypeScript compiler configuration.
```

## AI Usage

Various generative AI tools were used as learning and development aids throughout the project. Due to the limited project timeline, these tools were also used to accelerate research, troubleshooting, and documentation work.

AI was mainly used to:

- Clarify concepts related to Node.js, Express, TypeScript, PostgreSQL, Docker, and AWS
- Assist with troubleshooting application, database, and cloud deployment issues
- Support the creation and configuration of the Power Apps custom connector
- Review and improve project documentation

All AI-generated suggestions were reviewed, adapted to the project requirements, and tested before being included in the project.
