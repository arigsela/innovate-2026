# Club Directory: a web app with a SQL injection hole, on purpose, for a class. It is a
# teaching target for the Prompt Canvas Run ▶ demo. Build from the top of the repo:
#
#   docker build -f legacy/vuln-app/Dockerfile -t vuln-app .
#
# vuln-app/README.md has the demo. The app is intentionally insecure: never expose it.
FROM python:3.12-slim

# No dependencies: it uses the Python standard library only (http.server, sqlite3).
COPY legacy/vuln-app/server.py /app/server.py

# The app is deliberately vulnerable, so run it as an unprivileged user with nothing to reach.
USER nobody
WORKDIR /app
ENV VULN_HOST=0.0.0.0 VULN_PORT=8080
EXPOSE 8080
CMD ["python3", "server.py"]
