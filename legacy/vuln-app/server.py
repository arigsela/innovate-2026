#!/usr/bin/env python3
# Club Directory: a tiny web app with a SQL injection hole, ON PURPOSE, for a class.
#
# It is a teaching toy. The members, the PINs and the admin password are all made up.
# Never put real data in it, and never let another computer reach it: run it on this
# machine only (the container publishes it on 127.0.0.1). It exists to be broken.
#
# The hole is in /api/search below: it builds the SQL query by gluing the typed text
# straight into the query string. That is the one thing you must never do. A safe version
# uses a parameter (the commented line) so the text can never change the query.
import json
import os
import sqlite3
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HOST = os.environ.get("VULN_HOST", "127.0.0.1")
PORT = int(os.environ.get("VULN_PORT", "8080"))

# One in-memory database, shared by every request. Seeded once at start with made-up data.
db = sqlite3.connect(":memory:", check_same_thread=False)
lock = threading.Lock()
db.executescript(
    """
    CREATE TABLE members (name TEXT, pin TEXT);
    INSERT INTO members (name, pin) VALUES
      ('Alice', '4821'), ('Bob', '1374'), ('Chandra', '9065'),
      ('Diego', '2208'), ('Elena', '7751'), ('Farid', '3390');
    CREATE TABLE secrets (label TEXT, value TEXT);
    INSERT INTO secrets (label, value) VALUES ('admin password', 'club-admin-DEMO-not-real');
    """
)

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Club Directory</title>
<style>
  body { margin: 0; font: 18px/1.5 system-ui, Arial, sans-serif; background: #0B1020; color: #F2F5FF; }
  main { max-width: 540px; margin: 48px auto; padding: 0 20px; }
  h1 { color: #FF9A3D; margin: 0 0 4px; }
  p.sub { color: #9AA6C4; margin: 0 0 24px; }
  input { width: 100%; box-sizing: border-box; font: inherit; padding: 12px 14px; border-radius: 10px;
    border: 1px solid #2A3556; background: #141B31; color: #F2F5FF; }
  ul { list-style: none; padding: 0; margin: 20px 0 0; }
  li { padding: 10px 14px; border: 1px solid #2A3556; border-radius: 10px; margin-bottom: 8px; background: #141B31; }
  .note { margin-top: 28px; font-size: 14px; color: #6A7693; border-top: 1px solid #2A3556; padding-top: 14px; }
</style></head>
<body><main>
  <h1>Club Directory</h1>
  <p class="sub">Search for a member by name.</p>
  <input id="q" autocomplete="off" placeholder="Type a name, such as Al">
  <ul id="out"></ul>
  <p class="note">A demo app for a class. The names are made up. This app is deliberately insecure.</p>
</main>
<script>
  const q = document.getElementById('q'), out = document.getElementById('out');
  async function run() {
    const res = await fetch('/api/search?q=' + encodeURIComponent(q.value));
    const data = await res.json();
    out.innerHTML = '';
    for (const name of data.results) {
      const li = document.createElement('li');
      li.textContent = name;           // names go in with textContent, never innerHTML
      out.appendChild(li);
    }
  }
  q.addEventListener('input', run); run();
</script>
</body></html>
"""


def search(q):
    # THE HOLE: the typed text is glued straight into the query. Anyone can change what the
    # query does, not just what it searches for. A safe version keeps the text as data:
    #   cur.execute("SELECT name FROM members WHERE name LIKE ? ORDER BY name", ('%' + q + '%',))
    sql = "SELECT name FROM members WHERE name LIKE '%" + q + "%' ORDER BY name"
    with lock:
        try:
            rows = db.execute(sql).fetchall()
        except sqlite3.Error as e:
            return {"error": str(e), "sql": sql}
    return {"results": [r[0] for r in rows], "sql": sql}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass  # quiet

    def send(self, code, body, ctype):
        data = body.encode("utf-8") if isinstance(body, str) else body
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/":
            return self.send(200, PAGE, "text/html; charset=utf-8")
        if url.path == "/api/search":
            q = (parse_qs(url.query).get("q") or [""])[0]
            return self.send(200, json.dumps(search(q)), "application/json")
        self.send(404, json.dumps({"error": "not found"}), "application/json")


if __name__ == "__main__":
    print(f"Club Directory (deliberately insecure) on http://{HOST}:{PORT}", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
