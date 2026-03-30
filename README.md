# Collaborative Document Store

A production-ready collaborative wiki backend built with Node.js, Express, and MongoDB.

## Features

- Optimistic Concurrency Control (OCC) for conflict-free editing
- Full-text search with relevance scoring
- Analytics aggregation pipelines
- Schema migration strategy (lazy on-read + background script)
- Fully containerized with Docker

## Prerequisites

- Docker Desktop installed and running
- Docker Compose v2+

## How to Run

1. Clone the repository and navigate into the folder:

```
cd wiki-backend
```

2. Copy the example env file:

```
copy .env.example .env
```

3. Build and start all services:

```
docker-compose up --build
```

4. The API will be available at:

```
http://localhost:3000
```

The database will be automatically seeded with 1000+ documents on first run.

## API Endpoints

| Method | Endpoint                        | Description             |
| ------ | ------------------------------- | ----------------------- |
| POST   | /api/documents                  | Create a new document   |
| GET    | /api/documents/:slug            | Get a document by slug  |
| PUT    | /api/documents/:slug            | Update with OCC         |
| DELETE | /api/documents/:slug            | Delete a document       |
| GET    | /api/search?q=                  | Full-text search        |
| GET    | /api/search?q=&tags=            | Search with tag filter  |
| GET    | /api/analytics/most-edited      | Top 10 most edited docs |
| GET    | /api/analytics/tag-cooccurrence | Tag co-occurrence stats |

## Architecture Overview

- **Express.js** handles all HTTP routing and middleware
- **MongoDB** stores documents with embedded revision history
- **Optimistic Concurrency Control** uses atomic findOneAndUpdate with version matching
- **Full-text search** uses MongoDB native text indexes
- **Lazy migration** transforms old author schema on read
- **Background migration** script updates all old schema documents in batches

## Running the Migration Script

To run the background author schema migration, first ensure MongoDB is running, then execute:

```
docker exec wiki_api node scripts/migrate_author_schema.js
```

Or locally with:

```
node scripts/migrate_author_schema.js
```

## Environment Variables

See `.env.example` for all required variables.
