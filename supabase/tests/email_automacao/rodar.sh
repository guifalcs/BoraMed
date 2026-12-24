#!/usr/bin/env bash
# Testa as regras dos e-mails automáticos num banco descartável, com relógio controlado
# (now() vira t.agora()). Uso: PGURL=postgresql://postgres@localhost:5432/postgres ./rodar.sh
set -euo pipefail
cd "$(dirname "$0")"; M=../../migrations; DB=email_automacao_teste
psql "$PGURL" -qc "drop database if exists $DB" -c "create database $DB"
P=(psql "${PGURL%/*}/$DB" -v ON_ERROR_STOP=1 -qAt)
{ echo "create schema t; create function t.agora() returns timestamptz language sql stable as \$\$ select coalesce(nullif(current_setting('t.agora',true),'')::timestamptz, clock_timestamp()) \$\$;"
  cat base.sql $M/20261224165037_email_recusa.sql $M/20261224174500_email_automacao.sql; } | sed 's/\bnow()/t.agora()/g' | "${P[@]}" >/dev/null
"${P[@]}" -f testes.sql | grep -E '^(OK|FALHOU)|^[0-9]+/' | tee /tmp/email_automacao.txt
psql "$PGURL" -qc "drop database $DB"
! grep -q '^FALHOU' /tmp/email_automacao.txt
