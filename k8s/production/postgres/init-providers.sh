#!/bin/sh
# Second database of the shared Postgres server, for the providers service,
# with its own user (run once, when the data directory is created).
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v user="$PROVIDERS_USER" -v db="$PROVIDERS_DB" -v password="$PROVIDERS_PASSWORD" <<'SQL'
CREATE USER :"user" WITH PASSWORD :'password';
CREATE DATABASE :"db" OWNER :"user";
SQL
