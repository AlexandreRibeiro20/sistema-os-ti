#!/bin/sh
set -e

DOMAIN="${DOMAIN:-localhost}"
EMAIL="${EMAIL:-admin@example.com}"

# ─── Certbot: obter certificado inicial (se não existir) ──────
if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    echo ">>> Solicitando certificado Let's Encrypt para $DOMAIN ..."
    certbot certonly \
        --webroot \
        --webroot-path=/var/www/certbot \
        --email "$EMAIL" \
        --domain "$DOMAIN" \
        --agree-tos \
        --non-interactive \
        --no-eff-email \
        || echo ">>> Aviso: certbot falhou (modo staging sem DNS?). Continuando sem HTTPS."
fi

# ─── Substituir variáveis no template nginx ───────────────────
export DOMAIN
envsubst '${DOMAIN}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

# ─── Renovação automática (cron daemon) ───────────────────────
echo "0 3 * * * certbot renew --quiet --webroot --webroot-path=/var/www/certbot && nginx -s reload" > /etc/crontabs/root

# ─── Iniciar nginx em foreground ──────────────────────────────
echo ">>> Iniciando nginx..."
exec nginx -g "daemon off;"
