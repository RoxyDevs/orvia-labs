#!/usr/bin/env bash
# Pruebas de la base: crea bases NUEVAS con nombre único, aplica las migraciones y corre supabase/tests.
# Nunca borra una base que no haya creado este mismo script (si el nombre ya existe, se detiene).
# Requiere psql y un Postgres 15+ al que se pueda conectar como superusuario. Nunca apuntarlo a Supabase.
# Uso: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."

SUFIJO="$(date +%s)_$$"
DB="orvia_test_${SUFIJO}"
DB_MIG="orvia_test_mig_${SUFIJO}"
DB_PREVIA="orvia_test_previa_${SUFIJO}"
PSQL=(psql -X -v ON_ERROR_STOP=1 -q)
CREADAS=()

crear_base() {
  local nombre="$1"
  if [ "$(psql -X -At -d postgres -c "select count(*) from pg_database where datname = '${nombre}'")" != "0" ]; then
    echo "ABORTADO: ya existe una base llamada ${nombre}; no se toca." >&2
    exit 2
  fi
  "${PSQL[@]}" -d postgres -c "create database ${nombre}"
  CREADAS+=("$nombre")
}
limpiar() {
  for b in "${CREADAS[@]:-}"; do
    [ -n "$b" ] && psql -X -q -d postgres -c "drop database if exists ${b}" >/dev/null 2>&1 || true
  done
}
trap limpiar EXIT

migrar() { # migrar <base> [hasta_prefijo_exclusivo]
  local base="$1" hasta="${2:-}"
  "${PSQL[@]}" -d "$base" -f supabase/tests/00_auth_simulado.sql
  for m in supabase/migrations/*.sql; do
    if [ -n "$hasta" ] && [[ "$(basename "$m")" > "$hasta" || "$(basename "$m")" == "$hasta"* ]]; then break; fi
    "${PSQL[@]}" -d "$base" -f "$m"
  done
}

# Firma del esquema public: políticas, permisos de tablas y columnas, funciones (código y permisos), columnas e índices.
firma_esquema() {
  psql -X -At -d "$1" <<'SQL'
select 'pol ' || tablename || ' ' || policyname || ' ' || permissive || ' ' || cmd || ' ' || coalesce(qual, '') || ' ' || coalesce(with_check, '')
  from pg_policies where schemaname = 'public'
union all
select 'tab ' || c.relname || ' ' || (select string_agg(x::text, ',' order by x::text) from unnest(coalesce(c.relacl, acldefault('r', c.relowner))) x) || ' rls=' || c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'
union all
select 'col ' || c.relname || '.' || a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || ' ' || coalesce((select string_agg(x::text, ',' order by x::text) from unnest(a.attacl) x), '')
  from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
union all
select 'fun ' || p.oid::regprocedure::text || ' ' || md5(pg_get_functiondef(p.oid)) || ' ' || (select string_agg(x::text, ',' order by x::text) from unnest(coalesce(p.proacl, acldefault('f', p.proowner))) x)
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
union all
select 'idx ' || indexname || ' ' || indexdef from pg_indexes where schemaname = 'public'
order by 1;
SQL
}

# ---------- 1) Base con todas las migraciones + pruebas ----------
crear_base "$DB"
for m in supabase/migrations/*.sql; do echo "migración: $m"; done
migrar "$DB"
for t in supabase/tests/0[1-9]*.sql; do
  echo "prueba: $t"
  "${PSQL[@]}" -d "$DB" -f "$t"
done

# El inventario detecta una sobrecarga nueva con el nombre de una función ya inventariada.
echo "prueba: sobrecarga no inventariada"
"${PSQL[@]}" -d "$DB" -c "create function public.crear_cuenta(p_nombre text, p_plan text) returns uuid language sql security definer set search_path = public as 'select null::uuid'" -c "revoke all on function public.crear_cuenta(text, text) from public, anon"
if SALIDA=$("${PSQL[@]}" -d "$DB" -f supabase/tests/02_funciones_privilegiadas.sql 2>&1); then
  echo "FALLO: una sobrecarga de crear_cuenta pasó el inventario"; exit 1
fi
echo "$SALIDA" | grep -q "crear_cuenta(text,text) es security definer y no está en el inventario" || { echo "FALLO: el inventario falló por otro motivo: $SALIDA"; exit 1; }
"${PSQL[@]}" -d "$DB" -c "drop function public.crear_cuenta(text, text)"
echo "OK: una sobrecarga nueva (crear_cuenta(text, text)) hace fallar el inventario"

# Concurrencia: 8 altas simultáneas de la misma persona nueva deben dejar 5 organizaciones y una sola prueba gratis.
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

# ---------- 2) 0014 sobre datos existentes y vuelta atrás completa ----------
echo "prueba: 0014 sobre datos existentes y vuelta atrás"
crear_base "$DB_MIG"
migrar "$DB_MIG" 0014_
"${PSQL[@]}" -d "$DB_MIG" -f supabase/tests/migracion/antes_0014.sql
"${PSQL[@]}" -d "$DB_MIG" -f supabase/migrations/0014_segundo_factor_en_la_base.sql
"${PSQL[@]}" -d "$DB_MIG" -f supabase/tests/migracion/despues_0014.sql
"${PSQL[@]}" -d "$DB_MIG" -f supabase/rollback/0014_revertir.sql
"${PSQL[@]}" -d "$DB_MIG" -f supabase/tests/migracion/despues_rollback.sql

# La vuelta atrás tiene que dejar el esquema idéntico al de una base con 0001-0013.
crear_base "$DB_PREVIA"
migrar "$DB_PREVIA" 0014_
if ! diff <(firma_esquema "$DB_PREVIA") <(firma_esquema "$DB_MIG"); then
  echo "FALLO: después del rollback el esquema no es igual al anterior a 0014 (diferencias arriba: < antes, > después)"; exit 1
fi
echo "OK: el rollback deja políticas, permisos, funciones, columnas e índices exactamente como antes de 0014"

# ---------- 3) Vuelta atrás del resto de las migraciones: cada rollback deja el esquema como antes ----------
for r in supabase/rollback/*_revertir.sql; do
  n="$(basename "$r" | cut -c1-4)"
  [ "$n" = "0014" ] && continue # ya probado arriba, con datos
  siguiente="$(printf '%04d' $((10#$n + 1)))_"
  echo "prueba: rollback de $n"
  crear_base "${DB}_r${n}"
  migrar "${DB}_r${n}" "$siguiente"
  "${PSQL[@]}" -d "${DB}_r${n}" -f "$r"
  crear_base "${DB}_p${n}"
  migrar "${DB}_p${n}" "${n}_"
  if ! diff <(firma_esquema "${DB}_p${n}") <(firma_esquema "${DB}_r${n}"); then
    echo "FALLO: después del rollback de $n el esquema no es igual al anterior (< antes, > después)"; exit 1
  fi
  echo "OK: el rollback de $n deja el esquema exactamente como antes de $n"
done
