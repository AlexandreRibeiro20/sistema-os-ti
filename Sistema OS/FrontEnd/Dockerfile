FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine AS production
RUN adduser -D -u 1001 -g 1001 nginxuser
COPY --from=build /app/dist/client /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN chown -R nginxuser:nginxuser /usr/share/nginx/html
USER nginxuser
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
