# Quick Note

A simple, clean, full-stack note-taking web application built with **Python (Flask)**, **SQLite**, and vanilla **HTML, CSS, and JavaScript**.

Write a note, click **Save Note**, and view all saved notes immediately without reloading the page. Every note is stored permanently in a local SQLite database (`notes.db`) so your notes remain saved even after refreshing the browser or restarting the server.

## Features

- Single-page interface with a colourful, responsive card-style design and custom SVG illustrations
- Interactive 6-colour swatch picker (`teal`, `coral`, `marigold`, `sky`, `lavender`, `rose`) for saved notes
- Instant saving and dynamic updates using the JavaScript Fetch API (no page reloads)
- Server-side validation that trims whitespace and rejects empty notes with HTTP `400`
- Persistent SQLite storage with automatic database and table creation on startup
- Newest notes displayed first with creation timestamps
- Clear loading, empty, success, and error feedback messages
- Safe DOM rendering to prevent HTML/XSS injection

## Tech Stack

- **Backend:** Python, Flask
- **Database:** SQLite (`sqlite3`)
- **Frontend:** HTML5, CSS3, JavaScript (Fetch API)

## Project Structure

```text
quick-note-app/
│
├── app.py              # Flask backend and REST API endpoints
├── notes.db            # SQLite database (created automatically on startup)
├── requirements.txt    # Python dependencies
├── README.md           # Project documentation
├── .gitignore          # Git ignore rules
│
├── templates/
│   └── index.html      # Single-page UI
│
└── static/
    ├── style.css       # Styling and responsive layout
    ├── script.js       # Fetch API communication and dynamic UI updates
    └── images/         # Custom SVG illustrations (hero, icon, banner, empty state)
```

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd quick-note-app
```

### 2. (Optional) Create and activate a virtual environment

**Windows (PowerShell):**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**macOS / Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install flask
```

Or install from `requirements.txt`:

```bash
pip install -r requirements.txt
```

### 4. Run the application

```bash
python app.py
```

The server will automatically create `notes.db` (if it does not exist yet) and start at:

```text
http://127.0.0.1:5000
```

## API Reference

### `GET /notes`

Retrieve all saved notes, ordered newest first.

**Example Response (`200 OK`):**

```json
[
  {
    "id": 2,
    "text": "Second note",
    "created_at": "2026-12-22 10:35:00"
  },
  {
    "id": 1,
    "text": "First note",
    "created_at": "2026-12-22 10:30:00"
  }
]
```

### `POST /notes`

Validate and save a new note. Leading and trailing whitespace is trimmed on the server.

**Request Body:**

```json
{
  "text": "My first note",
  "color": "coral"
}
```

(`color` is optional and defaults to `teal`. Supported values: `teal`, `coral`, `marigold`, `sky`, `lavender`, `rose`.)

**Example Success Response (`201 Created`):**

```json
{
  "id": 1,
  "text": "My first note",
  "color": "coral",
  "created_at": "2026-12-22 10:30:00"
}
```

**Example Validation Error Response (`400 Bad Request`):**

```json
{
  "error": "Note cannot be empty or contain only spaces."
}
```

## Database Persistence

Notes are stored in `notes.db` inside the project folder using the following schema:

```sql
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT 'teal',
    created_at TEXT NOT NULL
);
```

Because `notes.db` is created automatically on startup, it is listed in `.gitignore` so personal or test notes are not accidentally committed to a public GitHub repository.
