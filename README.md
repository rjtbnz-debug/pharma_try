# pharma_try Notification Service

This project provides a lightweight FastAPI backend dedicated to managing device registrations and dispatching push notifications for order, inventory, and pharmacy approval workflows.

## Features

- Device token registration, update, listing, and deletion endpoints.
- CRUD API for notifications with support for custom messages.
- Domain event endpoints that publish notifications for:
  - Order status changes
  - Low stock alerts
  - Pharmacy approval decisions
- Firebase Cloud Messaging (FCM) integration with a pluggable push provider interface.
- SQLite persistence via SQLAlchemy and comprehensive test coverage using pytest.

## Getting started

### Installation

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e .
```

### Running the service

```bash
uvicorn app.main:app --reload
```

### Running tests

```bash
pytest
```

Environment variables such as `FCM_SERVER_KEY` can be placed in a local `.env` file to enable outbound delivery through Firebase Cloud Messaging. Without a configured key, the application falls back to an in-memory logging push provider.
