FROM node:24-alpine

RUN apk upgrade --no-cache && apk add --no-cache docker-cli \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

WORKDIR /app

COPY server.js ./

EXPOSE 8092

CMD ["node", "server.js"]
