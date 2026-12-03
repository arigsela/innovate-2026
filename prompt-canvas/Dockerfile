# Prompt Canvas in a container. Build from the top of the repo, because the page uses
# the fonts in assets/fonts:
#
#   docker build -f prompt-canvas/Dockerfile -t prompt-canvas .
#
# prompt-canvas/README.md has the commands to run it and to log in.
FROM node:22-slim

RUN npm install -g @anthropic-ai/claude-code && npm cache clean --force

# Run ▶ runs a program the AI wrote. It runs as the user "runner", never as "node": runner
# cannot read /home/node, where the Claude login is. sudo is only the way from node to runner.
RUN apt-get update && apt-get install -y --no-install-recommends python3 sudo \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 4179 --no-create-home --shell /usr/sbin/nologin runner \
 && echo 'node ALL=(runner) NOPASSWD: ALL' > /etc/sudoers.d/canvas-run && chmod 440 /etc/sudoers.d/canvas-run

COPY assets/fonts /app/assets/fonts
COPY prompt-canvas/package.json prompt-canvas/server.mjs prompt-canvas/check-prompt.md prompt-canvas/harness.md /app/prompt-canvas/
COPY prompt-canvas/public /app/prompt-canvas/public
COPY prompt-canvas/requirements /app/prompt-canvas/requirements
COPY prompt-canvas/prompts /app/prompt-canvas/prompts
# The Tap Rush scenario: the app the canvas starts from, and its steps, rules and prompts.
# LAB_SCENARIO=/app/arcade/lab switches it on. ../compose.yml does that for the "mission" service.
COPY arcade/seed /app/arcade/seed
COPY arcade/lab /app/arcade/lab

# The Claude login and the saved pages live in /home/node. Mount a volume there to keep them.
USER node
WORKDIR /app/prompt-canvas
ENV LAB_HOST=0.0.0.0 LAB_RUN_USER=runner
EXPOSE 4179
CMD ["node", "server.mjs"]
