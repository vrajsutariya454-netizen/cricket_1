# 🏏 CoverDrive - Next-Gen Cricket Analytics

CoverDrive is a high-performance, full-stack cricket analytics platform designed to upload, process, and analyze ball-by-ball match scorecards. It features a modern Single Page Application (SPA) dashboard for performance tracking and a robust FastAPI backend backed by an intelligent, incremental ETL pipeline that transforms raw datasets into a clean Dimension-Fact Star Schema database.

---

## 🚀 Key Features

*   **Interactive Analytics Dashboard**: Built using React 19, TypeScript, and Tailwind CSS (v4) with type-safe routing powered by TanStack Router and sleek, responsive visualizations built using Recharts.
*   **Incremental ETL Data Pipeline**: Ingests raw ball-by-ball delivery CSVs, deduplicates rows, performs data cleaning, and maps variables using Pandas and NumPy. Features intelligent duplicate checks that skip already-imported matches to optimize processing overhead.
*   **Star Schema Database Design**: Maps data into clean Dimension tables (`dim_players`, `dim_teams`, `dim_venues`, `dim_matches`) and Fact tables (`fact_deliveries`, `clean_deliveries`) for efficient analytical queries.
*   **Materialized SQL Views**: Automatically creates/refreshes views (such as `vw_batting_stats`, `vw_bowling_stats`, `vw_team_stats`) upon data insertion for seamless ingestion by BI tools like Power BI.
*   **Secure API Endpoint**: Built using FastAPI with modular routers, CORS middleware, and secure authentication.

---

## 📐 Architecture & Data Flow

```mermaid
graph TD
    A[Raw Delivery CSV] -->|Upload| B(React Frontend SPA)
    B -->|REST API - Multipart Form| C(FastAPI Backend)
    C -->|Run ETL| D[Pandas & NumPy Pipeline]
    D -->|Deduplicate & Transform| E[(PostgreSQL / SQLite Database)]
    
    subgraph Star Schema
        E -->|Dim Tables| F[dim_players / dim_teams / dim_matches]
        E -->|Fact Tables| G[fact_deliveries / clean_deliveries]
    end
    
    E -->|Refreshed SQL Views| H[SQL Views - Batting/Bowling/Team Stats]
    H -->|Exposed via API / BI Tools| I[Analytics Dashboard & Visualizations]
```

---

## 📁 Repository Structure

```text
├── backend/                      # Python FastAPI Backend
│   ├── app/
│   │   ├── api/                  # Routes (auth, upload, stats)
│   │   ├── core/                 # Config, security, logging
│   │   ├── db/                   # SQLAlchemy models, schemas, and sessions
│   │   ├── migrations/           # Alembic migration scripts
│   │   ├── services/             # Core business logic (ETL pipeline, stats engine)
│   │   ├── utils/                # Utility helpers & validators
│   │   └── main.py               # FastAPI application entrypoint
│   ├── alembic.ini               # Alembic configuration
│   └── cricket.db                # Local SQLite database (for dev preview)
├── src/                          # React + TypeScript Frontend
│   ├── assets/                   # Images and static vectors
│   ├── components/ui/            # Reusable Radix UI components (Badge, Button, Separator, etc.)
│   ├── lib/                      # Tailwind CSS merging utilities
│   ├── routes/                   # Routing configuration & views (Dashboard, Login, Root)
│   ├── App.css / index.css       # Core styling & Tailwind imports
│   └── main.tsx                  # Vite frontend entrypoint
├── package.json                  # Frontend dependencies and scripts
└── vite.config.ts                # Vite build config
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React (v19), TypeScript, Vite, Tailwind CSS (v4), TanStack Router, Radix UI, Recharts, Lucide Icons |
| **Backend** | Python (v3.10+), FastAPI, SQLAlchemy ORM, Alembic, Pandas, NumPy |
| **Database** | PostgreSQL / SQLite |
| **Authentication** | JWT (JSON Web Tokens) |

---

## ⚙️ Setup & Installation

### 1. Prerequisites
Ensure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (v18+)
*   [Python](https://www.python.org/) (v3.10+)
*   [PostgreSQL](https://www.postgresql.org/) (if running in production)

---

### 2. Backend Setup
1.  Navigate to the `backend` directory:
    ```bash
    cd backend
    ```
2.  Create and activate a virtual environment:
    ```bash
    # Windows
    python -m venv venv
    venv\Scripts\activate

    # macOS/Linux
    python3 -m venv venv
    source venv/bin/activate
    ```
3.  Install dependencies:
    ```bash
    pip install fastapi uvicorn sqlalchemy alembic pandas numpy psycopg2-binary
    ```
4.  Configure your environment variables in `backend/.env`:
    ```env
    DATABASE_URL=postgresql://postgres:<your_password>@localhost:5432/cricket
    JWT_SECRET_KEY=9f8a3b7c2d1e0f4a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a
    JWT_ALGORITHM=HS256
    ACCESS_TOKEN_EXPIRE_MINUTES=1440
    ```
5.  Run database migrations using Alembic:
    ```bash
    alembic upgrade head
    ```
6.  Start the FastAPI development server:
    ```bash
    uvicorn app.main:app --reload
    ```
    The API docs will be available at `http://127.0.0.1:8000/docs`.

---

### 3. Frontend Setup
1.  Navigate back to the project root directory:
    ```bash
    cd ..
    ```
2.  Install the package dependencies:
    ```bash
    npm install
    ```
3.  Start the Vite local development server:
    ```bash
    npm run dev
    ```
4.  Open your browser and navigate to the output address (usually `http://localhost:5173`).

---

## 📊 Database Schema Details

Data is stored using a structured Star Schema optimized for aggregate retrieval:

*   **`upload_history`**: Tracking details of uploaded raw files, row counts, duplicate count, processing speeds, and completion statuses.
*   **`etl_logs`**: Step-by-step transaction logs mapping raw ingestion phases.
*   **`dim_players` / `dim_teams` / `dim_venues` / `dim_matches`**: Structured master tables representing Cricket players, competing franchises, match locations, and season dates.
*   **`clean_deliveries`**: Transformed and clean delivery logs containing over, ball count, over phase (Powerplay, Middle, Death), runs, and boundary flags.
*   **`fact_deliveries`**: Consolidates clean delivery data with calculated aggregates (e.g., batsman match strike rate and bowler match economy rate) for analytical visualizations.
