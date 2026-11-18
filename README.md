# PartFlow Backend

**PartFlow** is a proof-of-concept application designed to simplify and streamline the spare parts procurement process.

This repository contains the containerized backend and database schema for PartFlow. The backend provides a REST API built with Node.js, Express, and TypeScript, with PostgreSQL used for persistent data storage. It is one component of the wider PartFlow solution, which also includes Microsoft Power Apps frontend applications and a Power Platform custom connector.

> [!IMPORTANT]
> Before contributing to the project, please read the [Development Guidelines](./docs/GUIDELINES.md) for the shared development practices, Git workflow, and coding conventions.

## Table of Contents

- [PartFlow Backend](#partflow-backend)
  - [Table of Contents](#table-of-contents)
  - [Project Structure](#project-structure)
  - [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Clone the Repository](#clone-the-repository)
    - [Create a Development Branch](#create-a-development-branch)
    - [Install Dependencies](#install-dependencies)
    - [Start the Development Server](#start-the-development-server)

## Project Structure

```text
partflow-backend/
├── src/
│   ├── db/             - Database connection and connection pool configuration.
│   ├── middleware/     - Authentication and other Express middleware.
│   ├── repositories/   - Database operations and SQL queries.
│   ├── routes/         - REST API endpoints and HTTP request handling.
│   │
│   ├── app.ts          - Express application configuration and route registration.
│   └── index.ts        - Application entry point and HTTP server startup.
│
├── database/
├── Dockerfile
├── compose.yml
├── package.json
└── tsconfig.json
```

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Git
- Node.js 24 LTS
- npm (included with Node.js)

Verify your installations:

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

Switch to the development branch:

```bash
git switch develop
```

### Create a Development Branch

Before making changes, create a new branch from the latest develop:

```bash
git pull origin develop
git switch -c feature/your-feature-name
```

Use the appropriate branch prefix for your changes. See the [Development Guidelines](./docs/GUIDELINES.md) for branch naming conventions and Git workflow instructions.

### Install Dependencies

Install the project dependencies from the repository root:

```bash
npm install
```

### Start the Development Server

Start the Express backend server from the repository root:

```bash
npm run dev
```

The server will start locally at:

```text
http://localhost:3000
```

Open the URL in your browser to verify that the server is running.

To stop the development server, press **Ctrl + C** in the terminal.
