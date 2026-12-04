# Development Guidelines

This document defines the shared development practices for the **PartFlow backend repository**. All contributors should follow these guidelines to keep the codebase consistent, maintainable, and easy to collaborate on.

These guidelines will be reviewed and updated throughout the project as development progresses and the team's needs evolve.

> [!IMPORTANT]
> **Need Help?**
>
> If you are unsure about anything, whether it's creating a new branch, using Git commands, following the development guidelines, or any other part of the development process, don't hesitate to reach out to other team members for advice or assistance.
>
> Questions are always welcome, and everyone is encouraged to ask for help whenever needed.

## Table of Contents

- [Development Guidelines](#development-guidelines)
  - [Table of Contents](#table-of-contents)
  - [Git Workflow](#git-workflow)
    - [Branch Naming Convention](#branch-naming-convention)
    - [Atomic Commits](#atomic-commits)
    - [Commit Message Style](#commit-message-style)
  - [Code Style and Conventions](#code-style-and-conventions)
    - [General Guidelines](#general-guidelines)
    - [Naming Conventions](#naming-conventions)
    - [Comments and Documentation](#comments-and-documentation)

## Git Workflow

All development work should be done in a separate branch created from `develop`. Once the changes are complete and tested, the development branch should be merged back into develop through a Merge Request (MR).

Developers are allowed to create and merge their own Merge Requests into the `develop` branch without requiring a review from another team member. However, if a change is complex, potentially risky, or could affect other parts of the application, developers are encouraged to request a code review from other team members before merging.

Direct pushes to `develop` and `main` are prohibited and restricted through the GitLab repository settings. All changes to these branches must go through Merge Requests.

The `develop` branch serves as the main integration branch for ongoing development, while `main` represents the stable state of the project. When a new release is ready, the changes from `develop` are merged into `main` through a Merge Request.

### Branch Naming Convention

Use [Conventional Branch](https://conventionalbranch.org/) naming conventions to keep branch names consistent and descriptive.

Branch names should follow this format:

`<type>/<short-description>`

Common branch types:

- feature/: new features or functionality
- bugfix/: bug fixes
- hotfix/: urgent fixes
- chore/: maintenance, tooling, or configuration changes
- docs/: documentation changes
- refactor/: code restructuring without changing behavior
- test/: adding or updating tests

Use lowercase letters and hyphens to separate words. Keep branch names short but descriptive.

Examples:

```text
feature/ticket-status
bugfix/status-validation
chore/configure-eslint
docs/api-documentation
refactor/ticket-repository
test/ticket-validation
```

### Atomic Commits

Follow the principle of [Atomic Commits](https://medium.com/@sandrodz/a-developers-guide-to-atomic-git-commits-c7b873b39223) to keep the Git history clean, understandable, and easy to maintain.

Each commit should represent a single logical change that can be understood and reviewed independently.

- Keep commits small and focused on one purpose.
- Avoid combining unrelated changes in the same commit.
- Ensure each commit leaves the codebase in a working state whenever possible.
- Write clear commit messages that describe the change.
- Use separate commits for unrelated fixes, features, or refactoring.

For example, adding a new feature and fixing an unrelated bug should be committed separately, even if both changes are made in the same development session.

### Commit Message Style

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for commit messages.

Common commit types:

- `feat`: a new feature or user-facing capability
- `fix`: a bug fix or a change that fixes broken behavior
- `refactor`: code restructuring that does not change behavior
- `chore`: maintenance tasks, tooling changes, configuration changes, or other non-feature work
- `docs`: documentation changes
- `test`: test additions or test changes

Use `refactor` only when changing code structure without changing observable behavior.

The optional scope should describe the feature, module, or area of the backend affected by the change (e.g., `api`, `database`, `ticket`, or `auth`). Avoid using individual file names (e.g., `ticket-routes.ts`) as scopes. Scopes should provide meaningful context about the change rather than identify specific files.

Examples:

```text
feat(ticket): append delivery notes on status updates
fix(ticket): validate notes for incomplete deliveries
refactor(repository): simplify ticket queries
chore(tooling): configure ESLint
docs(api): update Swagger definition
test(api): add status validation cases
```

## Code Style and Conventions

The following conventions should be followed to keep the **PartFlow** codebase consistent, readable, and maintainable.

### General Guidelines

- Use TypeScript for backend development.
- Write clear, readable, and self-explanatory code.
- Keep functions and modules small and focused on a single responsibility.
- Avoid unnecessary code duplication.
- Prefer meaningful names over excessive comments.
- Use English for variable names, function names, comments, and documentation.
- Avoid using `any` in TypeScript unless there is a justified reason.

### Naming Conventions

Use consistent naming conventions throughout the project:

- **PascalCase** for types and interfaces (e.g., `Ticket`, `TicketItem`).
- **camelCase** for variables and functions (e.g., `requesterId`, `updateTicketStatus`).
- **UPPER_SNAKE_CASE** for fixed application-wide constants (e.g., `MAX_TICKET_ID`).
- **kebab-case** for multi-word TypeScript filenames (e.g., `ticket-routes.ts`, `error-middleware.ts`).
- **snake_case** for PostgreSQL columns and corresponding JSON API fields (e.g., `requester_id`, `needed_by`).

### Comments and Documentation

Use [JSDoc](https://jsdoc.app/) to document important functions, classes (when applicable), and API endpoints.

Code should be clear and understandable without relying on comments. Comments should provide additional context and explain why something is done rather than simply describing what the code does.

- Document the purpose and behavior of important functions and classes when applicable.
- Explain parameters, return values, and side effects when their meaning is not immediately clear.
- Document API endpoints, including their purpose, expected inputs, and responses.
- Use inline comments to explain complex or non-obvious logic.
- Avoid unnecessary comments that simply repeat what the code already expresses.
- Do not duplicate TypeScript type information in JSDoc comments.
- Keep comments accurate and update them when the related code changes.
