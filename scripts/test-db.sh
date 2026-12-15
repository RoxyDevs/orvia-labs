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
# Concurrencia: 8 altas simultáneas de la misma persona nueva deben dejar una sola prueba gratis.
echo "prueba: altas simultáneas de cuenta"
"${PSQL[@]}" -d "$DB" -c "insert into auth.users values ('cccccccc-0000-4000-8000-000000000003', 'c@prueba.test')"
ALTA="set role authenticated; select set_config('request.jwt.claims', '{\"sub\":\"cccccccc-0000-4000-8000-000000000003\",\"aal\":\"aal2\"}', false); select public.crear_cuenta('Simultánea');"
pids=()
for i in 1 2 3 4 5 6 7 8; do
  psql -X -q -d "$DB" -c "$ALTA" >/dev/null 2>&1 &
  pids+=($!)
done
for p in "${pids[@]}"; do wait "$p" || true; done
PRUEBAS=$(psql -X -At -d "$DB" -c "select count(*) from public.cuentas where creada_por = 'cccccccc-0000-4000-8000-000000000003' and prueba_hasta > now()")
CUENTAS=$(psql -X -At -d "$DB" -c "select count(*) from public.cuentas where creada_por = 'cccccccc-0000-4000-8000-000000000003'")
if [ "$PRUEBAS" != "1" ] || [ "$CUENTAS" != "5" ]; then
  echo "FALLO: altas simultáneas dejaron $PRUEBAS pruebas gratis y $CUENTAS cuentas (esperado 1 y 5)"; exit 1
fi
echo "OK: 8 altas simultáneas -> 5 cuentas (límite) y 1 sola prueba gratis"

"${PSQL[@]}" -d postgres -c "drop database ${DB}"
