#!/bin/sh
set -e

# Migrations are on by default; set RUN_MIGRATIONS=false when the platform runs them as a release step
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  npm run knex:migrate:latest
fi

# Placeholder users, makerspaces and equipment for testing. Never enable this in production.
if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
  npm run db:seed:demo
fi

exec "$@"
