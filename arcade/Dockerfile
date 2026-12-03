# Tap Rush, the arcade app of the session. Build from the top of the repo:
#
#   docker build -f arcade/Dockerfile -t arcade .
#
# It runs the code in arcade/app: the copy that a pull request changes. arcade/README.md
# has the story. The app has no packages, so there is nothing to install.
FROM node:22-slim
COPY arcade/app /app
USER node
WORKDIR /app
ENV ARCADE_HOST=0.0.0.0 ARCADE_PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
