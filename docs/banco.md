# Banco de dados

MySQL 8.4 (LTS) no container `l2docker-db`, usando a imagem local `l2docker-mysql:8.4-patched` (build em `mysql-image/Dockerfile` sobre `mysql:8.4`, sem `mysql-shell`), dados persistidos em `./mysql/`.
O usuario do `.env` e criado com `caching_sha2_password` (padrao do 8.4); como as URLs do
servidor usam `useSSL=false`, elas precisam de `allowPublicKeyRetrieval=true`.

## Inicializacao

Na primeira subida (volume `mysql/` vazio), o MySQL cria o banco e o usuario do `.env`
e importa `servidorl2/db_installer/sql/database.sql`.

Para reinicializar do zero, mova o volume antigo (nao apague sem backup):

```bash
docker compose down
mv mysql "mysql.bak-$(date +%F-%H%M)"
docker compose up -d
```

## Acesso

```bash
docker compose exec l2docker-db bash
chmod 600 /root/.my.cnf

cd /docker-entrypoint-initdb.d
mysql l2servidor < database.sql          # restore
mysqldump l2servidor > database.sql      # backup
```

Ou de qualquer cliente externo: host `<IP_DO_HOST>`, porta `3306`,
usuario `lineage` (ou `root`) e a senha do `.env`.

## Backup para o host

```bash
set -a; . ./.env; set +a
docker compose exec -T l2docker-db mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" l2servidor > backup.sql
```

Restore (banco vazio ou sobrescrevendo):

```bash
set -a; . ./.env; set +a
docker compose exec -T l2docker-db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" l2servidor < backup.sql
```

## Observacoes

- O `database.sql` so roda automaticamente com volume vazio.
- `servidorl2/db_installer/.my.cnf` e apenas conveniencia para o cliente `mysql` dentro do container.
- Trocar `MYSQL_DATABASE`/`MYSQL_USER` no `.env` exige atender aos mesmos valores nas
  configs do servidor e recriar o banco (secao Inicializacao).
