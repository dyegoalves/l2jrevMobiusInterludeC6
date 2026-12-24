FROM eclipse-temurin:21-jdk@sha256:a23dfdaf46f0fed2a5332565fe504fc02cfe0149ca68f6a58722ab96020cf68d

RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY servidorl2/start_servers.sh /app/start_servers.sh

EXPOSE 2106 9014 7777

ENTRYPOINT ["bash", "/app/start_servers.sh"]
