FROM node:24-alpine

RUN apk add --no-cache docker-cli

WORKDIR /app

COPY server.js ./
COPY public ./public

EXPOSE 8090

CMD ["node", "server.js"]
