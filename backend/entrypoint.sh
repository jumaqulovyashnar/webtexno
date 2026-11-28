#!/bin/sh
set -e

echo "Migratsiyalar qo'llanmoqda..."
python manage.py migrate --noinput

echo "Statik fayllar yig'ilmoqda..."
python manage.py collectstatic --noinput >/dev/null

if [ "${SEED_DATA:-True}" = "True" ]; then
  python manage.py seed_data
fi

exec gunicorn core.wsgi:application --bind 0.0.0.0:8000 --workers "${GUNICORN_WORKERS:-3}" --access-logfile -
