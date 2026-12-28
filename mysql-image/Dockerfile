# Imagem derivada do MySQL oficial: gosu reconstruído com Go corrigido (CVE-2025-68121)
# e remoção do mysql-shell/Python/certifi, não usados pelo servidor (CVE-2026-144304)
FROM golang:1.25-alpine@sha256:1ae0735f00daffa3aaf1363a5184c0d2dc55c78e3db4ec70241cdac97bf84b59 AS gosu-build
RUN apk add --no-cache git
RUN git clone https://github.com/tianon/gosu /src \
    && git -C /src checkout 29b939aa5bd4dc588af765b8248f6e39150d2565
WORKDIR /src
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/gosu .

FROM mysql:8.4@sha256:40cbe63f35f4ebcf8261d4bf3eceabce8a7d0043fef38b36315206a0c91a60ea
COPY --from=gosu-build /out/gosu /usr/local/bin/gosu
RUN microdnf remove -y mysql-shell \
    && microdnf clean all
