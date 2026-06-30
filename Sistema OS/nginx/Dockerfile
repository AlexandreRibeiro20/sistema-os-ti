FROM nginx:1.27-alpine

# Certbot for Let's Encrypt
RUN apk add --no-cache certbot

# Remove default config
RUN rm /etc/nginx/conf.d/default.conf

# Copy config
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Entrypoint: substitute DOMAIN env var, run certbot if needed
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 80 443

ENTRYPOINT ["/entrypoint.sh"]
