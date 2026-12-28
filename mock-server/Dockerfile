# Mock API for the challenge. It has no dependencies, so there is no install step.
FROM node:26-slim

WORKDIR /app
COPY package.json index.js graph.json ./

USER node
EXPOSE 3000
CMD ["node", "index.js"]
