FROM node:22-bookworm-slim AS build
WORKDIR /project
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build:site

# The local model is pinned by revision and SHA-256. Weights stay outside Git.
FROM node:22-bookworm-slim AS weights
ADD https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF/resolve/7be6f65f1db715fe5dc5a4634c0d459b4eed42ec/SmolLM2-360M-Instruct-Q4_K_M.gguf /model.gguf
RUN echo "2fa3f013dcdd7b99f9b237717fa0b12d75bbb89984cc1274be1471a465bac9c2  /model.gguf" | sha256sum -c - && chmod 444 /model.gguf

FROM ghcr.io/ggml-org/llama.cpp:server@sha256:ce3817b50dae557848c3a5b7df6264f25b08792c9fc39d35b4e67e1d19b15b20
# The pinned image keeps the server's shared libraries next to its executable.
RUN printf '%s\n' /app > /etc/ld.so.conf.d/aerova-llama.conf && ldconfig
WORKDIR /opt/aerova
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /project/package.json ./package.json
COPY --from=build /project/dist/server/index.js ./dist/server/index.js
COPY --from=build /project/scripts/serve-worker.mjs ./scripts/serve-worker.mjs
COPY --from=weights /model.gguf /opt/aerova/model.gguf
ENV NODE_ENV=production AEROVA_AI_PROVIDER=lmstudio LM_STUDIO_MODEL=aerova-local AEROVA_MODEL_FILE=/opt/aerova/model.gguf AEROVA_BIND=0.0.0.0 PORT=8080
ENV LLAMA_ARG_HOST=127.0.0.1 LLAMA_ARG_PORT=1234
USER 65534:65534
RUN ["/app/llama-server", "--version"]
HEALTHCHECK NONE
EXPOSE 8080
ENTRYPOINT ["node","scripts/serve-worker.mjs"]
