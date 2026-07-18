# Database

## Current Database

The current project database is SQLite.

## Backend Persistence Stack

- FastAPI
- SQLAlchemy
- SQLite

The project structure was designed so that future migration to PostgreSQL is possible.

## Current State

- Production is not using MySQL.
- Production is not currently using PostgreSQL.
- There is therefore no current MySQL password for this project deployment.

## What Future Sessions Should Confirm

Before changing DB configuration, check:

- the SQLAlchemy engine URL
- the physical SQLite file path
- whether the running environment uses a local DB file or an override env var

## Migration Direction

If the project later needs:

- stronger concurrency
- easier remote backups
- multi-process write stability
- heavier admin usage

then PostgreSQL is the next recommended target.
