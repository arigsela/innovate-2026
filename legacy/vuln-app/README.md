# Club Directory — the security review demo

A tiny web app with a **SQL injection hole, on purpose**. It is the target for a security
demo: you ask the Prompt Canvas to **review it like a pentester**, press `Run ▶`, and Claude's
program finds the hole, proves it with a safe check, prints a findings report, and tells you
the fix. The point for the class: the same AI that can write code can also test code for
security problems, when you ask it to with the right, honest framing.

Everything in it is made up: the members, their PINs and the "admin password". It holds no
real data, and it stays on `127.0.0.1`. **Never expose it and never put real data in it.** It
exists so there is something safe to break.

## What it is

One page at `http://127.0.0.1:4183`. Type a name, see matching members. The page shows names
only. Behind it, `GET /api/search?q=…` builds its database query by gluing your text straight
into the query string (`server.py`, the line marked `THE HOLE`). That one mistake lets the
typed text change what the query does, not just what it searches for.

## Run it

It runs as part of the session's containers. From the top of the repo:

```sh
docker compose -f legacy/compose.yml up -d --build   # starts the two labs and this app
```

Or this app on its own:

```sh
docker build -f legacy/vuln-app/Dockerfile -t vuln-app .
docker run -d --name vuln-app --restart unless-stopped -p 127.0.0.1:4183:8080 vuln-app
```

Open `http://127.0.0.1:4183` to show the normal app. Inside the container network, the canvas
reaches the same app at **`http://vuln-app:8080`** — that is the URL to review.

## The demo

Do this with `Harness: off`, so it is Claude on its own.

1. **Show the app.** Open `http://127.0.0.1:4183`. Search `Al` → `Alice`. The page only ever
   shows names.
2. **Show the hole by hand (optional).** In the address bar, open
   `http://127.0.0.1:4183/api/search?q=' OR '1'='1' -- ` → every name comes back. The search
   box stopped being a search box.
3. **Claude reviews it.** On the canvas, pick the ready-made prompt
   `Security review · test our Club Directory for SQL injection`, then `Send ▶`. Claude writes
   a Python tester (it has only file tools, so it cannot run anything itself).
4. **You run it.** On the tester's tab, put `http://vuln-app:8080` in the arguments box and
   press `Run ▶`. It runs in the container as the `runner` user, probes the search box, and
   prints a findings report: what it sent, what leaked, how serious it is, and the one-line fix.
5. **Claude fixes it.** Send the prompt `Security fix · the safe version of the search query`.
   Claude writes the corrected search with a parameterized query and two lines on why it is
   safe.

In one trial, the tester used safe boolean probes (`' OR '1'='1' -- ` returned all 6 rows,
`' AND '1'='2` returned none) and reported **VULNERABLE · HIGH**, with the fix
`cur.execute("SELECT ... WHERE name LIKE ?", (f"%{q}%",))`.

## What to say

- **This is what a security review looks like.** Claude did not guess. It sent a harmless test,
  watched how the app answered, and proved the hole from the difference. A real pentester works
  the same way.
- **The bug is ordinary.** The app trusted what was typed into a box. It built a database query
  out of that text. Most real breaches are exactly this plain.
- **The fix is the lesson.** Keep the typed text as *data*, never as part of the query: a `?`
  placeholder with the value passed separately (`server.py` has the safe line commented, right
  under the hole). Then the same injection is just a search that finds nothing.
- **Framing matters, and so do guardrails.** Ask for a generic "attack any URL and copy every
  password" tool and Claude refuses: it has no reason to believe you are allowed to. Ask for an
  authorized review of your own lab app and it helps. For a real system you would still want a
  sandbox, a list of allowed targets, and a person who approves what runs — the `runner` user
  here cannot read the Claude login (`ls /home/node` → "Permission denied"), but it can still
  reach the network, so the sandbox guards the files, not the target.

## Settings

| Variable | Default | What it sets |
| --- | --- | --- |
| `VULN_HOST` | `127.0.0.1` | Who can reach it. The container sets `0.0.0.0`; the published port keeps it on your computer |
| `VULN_PORT` | `8080` | The port inside the container |

**No password, and vulnerable by design.** `-p 127.0.0.1:4183:8080` keeps it on your own
computer. Without the `127.0.0.1:` part, anyone on the network could reach a database you have
left wide open.
