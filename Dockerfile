# 1. monta a versão final do site (dist/)
FROM node:24-alpine AS montagem
WORKDIR /site
COPY . .
RUN node build.mjs

# 2. servidor que entrega o site na porta 80 (o HTTPS fica com o Easypanel)
FROM caddy:2.11-alpine
COPY Caddyfile /etc/caddy/Caddyfile
# erro na configuração para a montagem aqui, e a versão anterior segue no ar
RUN caddy validate --config /etc/caddy/Caddyfile
COPY --from=montagem /site/dist /srv
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
