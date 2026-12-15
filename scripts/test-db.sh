#!/usr/bin/env bash
# Pruebas de la base: crea una base vacía, aplica todas las migraciones en orden y corre supabase/tests.
# Requiere psql y un Postgres 15+ al que se pueda conectar como superusuario.
# Uso: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."

DB="${TEST_DB_NAME:-orvia_pruebas}"
PSQL=(psql -X -v ON_ERROR_STOP=1 -q)

"${PSQL[@]}" -d postgres -c "drop database if exists ${DB}" -c "create database ${DB}"
"${PSQL[@]}" -d "$DB" -f supabase/tests/00_auth_simulado.sql
for m in supabase/migrations/*.sql; do
  echo "migración: $m"
  "${PSQL[@]}" -d "$DB" -f "$m"
done
for t in supabase/tests/0[1-9]*.sql; do
  echo "prueba: $t"
  "${PSQL[@]}" -d "$DB" -f "$t"
done
"${PSQL[@]}" -d postgres -c "drop database ${DB}"
