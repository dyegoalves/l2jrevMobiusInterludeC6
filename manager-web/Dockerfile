FROM node:24-alpine

WORKDIR /app

COPY package.json ./
RUN apk upgrade --no-cache && npm install --omit=dev \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY server.js ./
COPY public ./public

EXPOSE 8090

CMD ["node", "server.js"]
