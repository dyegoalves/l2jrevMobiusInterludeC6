FROM eclipse-temurin:21-jdk

WORKDIR /app

COPY servidorl2/start_servers.sh /app/start_servers.sh

EXPOSE 2106 9014 7777

ENTRYPOINT ["bash", "/app/start_servers.sh"]
