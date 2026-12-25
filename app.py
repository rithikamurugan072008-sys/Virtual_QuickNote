import os
import sqlite3
import tempfile
from datetime import datetime
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

ALLOWED_COLORS = ("teal", "coral", "marigold", "sky", "lavender", "rose")
DEFAULT_COLOR = "teal"

# Store SQLite alongside app.py locally, or in the writable temp directory on Vercel
# (Note: Vercel's /tmp storage is ephemeral and resets on cold starts.)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if os.environ.get("VERCEL"):
    DB_PATH = os.path.join(tempfile.gettempdir(), "notes.db")
else:
    DB_PATH = os.path.join(BASE_DIR, "notes.db")

CREATE_TABLE_SQL = """
    CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT 'teal',
        created_at TEXT NOT NULL
    )
"""


def _ensure_schema(conn):
    """Ensure the notes table and color column exist."""
    conn.execute(CREATE_TABLE_SQL)
    columns = {
        row["name"] for row in conn.execute("PRAGMA table_info(notes)").fetchall()
    }
    if "color" not in columns:
        conn.execute(
            "ALTER TABLE notes ADD COLUMN color TEXT NOT NULL DEFAULT 'teal'"
        )
    conn.commit()


def normalize_color(value):
    """Return a validated note colour name, falling back to the default."""
    if isinstance(value, str) and value in ALLOWED_COLORS:
        return value
    return DEFAULT_COLOR


def get_db_connection():
    """Open a connection to the SQLite database with dict-like row access."""
    needs_init = not os.path.exists(DB_PATH)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    if needs_init:
        _ensure_schema(conn)
    return conn


def init_db():
    """Create or migrate the notes table automatically if needed."""
    conn = get_db_connection()
    try:
        _ensure_schema(conn)
    finally:
        conn.close()


# Ensure the database and table exist when the application starts
init_db()


@app.route("/")
def index():
    """Serve the single-page Quick Note interface."""
    return render_template("index.html")


@app.route("/notes", methods=["GET"])
def get_notes():
    """Return all saved notes from SQLite, newest first."""
    conn = None
    try:
        conn = get_db_connection()
        rows = conn.execute(
            "SELECT id, text, color, created_at FROM notes ORDER BY created_at DESC, id DESC"
        ).fetchall()

        notes = [
            {
                "id": row["id"],
                "text": row["text"],
                "color": normalize_color(row["color"]),
                "created_at": row["created_at"],
            }
            for row in rows
        ]
        return jsonify(notes), 200
    except sqlite3.Error as exc:
        app.logger.error("Database error while fetching notes: %s", exc)
        return jsonify({"error": "Failed to load notes from the database."}), 500
    finally:
        if conn is not None:
            conn.close()


@app.route("/notes", methods=["POST"])
def save_note():
    """Validate and save a new note to SQLite."""
    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not isinstance(data.get("text"), str):
        return (
            jsonify({"error": "Invalid request. Please provide note text as JSON."}),
            400,
        )

    # Server-side validation: trim leading/trailing spaces and reject empty notes
    note_text = data["text"].strip()
    if not note_text:
        return (
            jsonify({"error": "Note cannot be empty or contain only spaces."}),
            400,
        )

    color = normalize_color(data.get("color"))
    created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.execute(
            "INSERT INTO notes (text, color, created_at) VALUES (?, ?, ?)",
            (note_text, color, created_at),
        )
        conn.commit()
        note_id = cursor.lastrowid

        saved_note = {
            "id": note_id,
            "text": note_text,
            "color": color,
            "created_at": created_at,
        }
        return jsonify(saved_note), 201
    except sqlite3.Error as exc:
        if conn is not None:
            conn.rollback()
        app.logger.error("Database error while saving note: %s", exc)
        return jsonify({"error": "Failed to save note to the database."}), 500
    finally:
        if conn is not None:
            conn.close()


if __name__ == "__main__":
    init_db()
    app.run(debug=True)
