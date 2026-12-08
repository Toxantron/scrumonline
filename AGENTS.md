# ScrumOnline Agents

ScrumOnline is a PHP web application for planning poker that enables Scrum teams to estimate story complexities collaboratively. This document outlines the key agents and components that make up this application.

## Overview

ScrumOnline provides a collaborative planning poker experience with two main user roles:
- **Scrum Master**: Manages sessions, starts polls, and oversees the estimation process
- **Team Members**: Participate in estimation by selecting cards

The application features a responsive web interface built with server-rendered PHP views and vanilla JavaScript ES modules, and communicates with a PHP backend via a RESTful API.

## Commit Conventions

This repository follows [Conventional Commits](https://www.conventionalcommits.org/). Every commit message must use:

```
<type>(<scope>): <subject>

<body>

<footer>
```

- **Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
- **Scope** is optional, but use it when it narrows the change: `fix(docker)`, `docs(api)`, `chore(composer)`
- **Subject**: imperative mood ("add", not "added"), lowercase, no trailing period, 72 characters max
- **Body**: explain *what* and *why*, not *how* — the diff already shows how. Wrap at 72 characters
- **Footer**: `BREAKING CHANGE: <description>` for incompatible changes; reference issues with `Refs: #123`

Examples taken from this history:

```
feat: upgrade all dependencies
chore: migrate php 8.1x
fix(docker): keep the database gate schema-free and TLS-agnostic
```

Keep one logical change per commit. Do not mix formatting churn or dependency
bumps with behavioural changes.

## File Conventions

Tracked files use LF line endings, enforced by `.gitattributes`. Never commit
CRLF: a surviving `\r` becomes part of the token inside the container, which
previously broke `entrypoint.sh` under `/bin/sh` (`[ "0\r" -eq 0 ]` reports
"Illegal number"). `.bat` and `.cmd` files are the only exceptions and keep
CRLF for `cmd.exe`.

## Development Environment

Develop and verify inside WSL, not on the Windows host. PHP and Docker are
installed in WSL and are not available from PowerShell.

Start by displaying the current Windows path with `Get-Location` in PowerShell
(or `cd` in `cmd.exe`). Translate that path to WSL by prefixing `/mnt/`,
lowercasing the drive letter, dropping the colon, and replacing backslashes
with forward slashes — for example, `C:\work\repo` becomes `/mnt/c/work/repo`.

Then start a shell and change into the translated path:

```bash
wsl
cd /mnt/c/work/repo
```

If the required tooling is not in the default distro, list the installed ones
with `wsl -l -v` and pass `-d <distro>`. Docker runs inside WSL as well; run
`docker` and `docker compose` there, not from Windows.

For one-off commands, hand them to WSL from the Windows side with the same
translated path:

```bash
wsl -e bash -lc "cd /mnt/c/work/repo && php -l src/views/master.php"
```

Do not install PHP, Node, or Docker on Windows just to verify a change. Keep
Windows paths (`C:\...`) out of commands that run inside WSL.

## Core Components

### 1. Session Management Agent
- **Purpose**: Manages session lifecycle (creation, joining, removal)
- **Responsibilities**:
  - Create new planning poker sessions
  - Handle team member registration and joining
  - Manage session access control (private sessions with passwords)
  - Track active sessions
  - Wipe sessions and associated data

### 2. Poll Management Agent
- **Purpose**: Coordinates estimation polling processes
- **Responsibilities**:
  - Start new polls with topics and descriptions
  - Handle card selection and voting
  - Flip cards to reveal estimates (with min/max highlighting)
  - Close polls and calculate consensus
  - Track vote status and timing

### 3. Voting Agent
- **Purpose**: Manages individual team member votes
- **Responsibilities**:
  - Process card selections from team members
  - Handle vote confirmation and removal
  - Track voting status for each team member
  - Maintain session membership validation

### 4. Statistics Agent
- **Purpose**: Calculates and presents estimation statistics
- **Responsibilities**:
  - Calculate team estimation patterns and metrics
  - Generate session statistics
  - Provide historical data analysis

### 5. Ticketing Plugin Agent
- **Purpose**: Integrates with ticketing systems (JIRA, etc.)
- **Responsibilities**:
  - Fetch issues from ticketing systems
  - Provide UI for ticket selection
  - Enable integration with external project management tools

### 6. API Gateway Agent
- **Purpose**: Handles all HTTP communications between frontend and backend
- **Responsibilities**:
  - Route API requests to appropriate controllers
  - Validate requests and responses
  - Manage session tokens and authentication
  - Provide JSON REST API for external integrations

## Architecture

The system follows a client-server architecture:
- **Frontend**: server-rendered PHP views with vanilla JavaScript ES modules and Bootstrap 3 CSS
- **Backend**: PHP-based API server with database persistence
- **Database**: MySQL for session, member, and poll data storage

## API Endpoints

### Session Endpoints
- `GET /api/session/active` - List active sessions
- `POST /api/session/create` - Create new session
- `PUT /api/session/member/{id}` - Add member to session
- `DELETE /api/session/member/{id}/{mid}` - Remove member from session

### Poll Endpoints
- `POST /api/poll/topic/{id}` - Start new poll with topic
- `POST /api/poll/vote/{id}/{mid}` - Place vote
- `DELETE /api/poll/vote/{id}/{mid}` - Remove vote
- `GET /api/poll/current/{id}` - Get current poll status

### Statistics Endpoints
- `GET /api/statistics/calculate/{id}` - Calculate session statistics

## Technologies Used

- **Frontend**: server-rendered PHP views plus vanilla JavaScript ES modules, Bootstrap 3 CSS
- **Backend**: PHP ^8.6
- **Database**: MySQL 8.0.33
- **API**: RESTful JSON API with OpenAPI/Swagger documentation
- **Deployment**: Docker-compatible with Apache/Nginx support

## Development Integration

The application exposes a comprehensive API that can be used for:
- Mobile app development (iOS/Android)
- Integration with ticketing systems (JIRA, GitLab, GitHub)
- Custom UI implementations
- Automation scripts

For more detailed API documentation, refer to the [Developer Documentation](doc/Developer-Documentation.md) and [Swagger specification](doc/swagger.yaml).

## Migration Plan

The ScrumOnline application has been modernized with a comprehensive frontend migration. For detailed information about the migration process, please refer to the [Migration Plan](MigrationPlan.md) and the migration task files ([MigrationTask-*.md](MigrationTask-*.md)).