# The Explaining and Debugging labs in a container. One image runs either lab: LAB_SCENARIO
# says which. Build from the top of the repo, because the page uses the fonts in assets/fonts:
#
#   docker build -f legacy/prompt-lab/Dockerfile -t prompt-lab .
#
# prompt-lab/README.md has the commands to run it. legacy/compose.yml starts them.
FROM node:22-slim

RUN npm install -g @anthropic-ai/claude-code && npm cache clean --force

# The Debugging lab's checks click through the page in a browser. There is no Google Chrome
# for every kind of computer, so the image has Chromium, and LAB_CHROME points at it.
RUN apt-get update && apt-get install -y --no-install-recommends chromium \
 && rm -rf /var/lib/apt/lists/*

# playwright-core drives the browser. It downloads no browser of its own.
COPY legacy/_orchestrator/package.json legacy/_orchestrator/package-lock.json /app/_orchestrator/
RUN cd /app/_orchestrator && npm ci --omit=dev && npm cache clean --force

COPY assets/fonts /app/assets/fonts
COPY legacy/prompt-lab/package.json legacy/prompt-lab/server.mjs legacy/prompt-lab/tester-prompt.md legacy/prompt-lab/compare-prompt.md /app/prompt-lab/
COPY legacy/prompt-lab/public /app/prompt-lab/public
COPY legacy/prompt-lab-explain /app/prompt-lab-explain
COPY legacy/prompt-lab-debug /app/prompt-lab-debug

# The Claude login and the saved runs live in /home/node. Mount a volume there to keep them.
USER node
WORKDIR /app/prompt-lab
# LAB_WATCH=0: a container has no screen, so "Watch checks" is hidden.
ENV LAB_HOST=0.0.0.0 LAB_PORT=4173 LAB_WATCH=0 LAB_CHROME=/usr/bin/chromium LAB_SCENARIO=/app/prompt-lab-explain
EXPOSE 4173
CMD ["node", "server.mjs"]
