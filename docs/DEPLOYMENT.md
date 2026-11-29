# Deployment

The public ChatGPT Sites release serves the full app without an account and runs Gemini 3.5 Flash-Lite with a server-side secret. Site versions record their source commit. The app source, CI workflow and submission materials are public. [Live app](https://aerova-air-companion.restedmoth2.chatgpt.site/) · [AEROVA AI on GitHub](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant)

The Render release in Singapore supplies live forecasts to Sites and also serves the app with SmolLM2-360M-Instruct through llama.cpp. It was built from `3910ad4` and deploys from the public repository by manual trigger. After the free service sleeps, the first live forecast may require a retry. [Render release](https://aerova-ai-urban-air.onrender.com/) · [Linux CI](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant/actions/runs/46135396203) · [Render free service behavior](https://render.com/docs/free)

## Next.js

Use Node 22.13 or later, the checked-in lockfile, and the following commands.

```sh
npm ci
npm run build
npm start
```

For Vercel, import the public repository with the Next.js preset. For a Node host, bind `next start` to the assigned port. Terminate TLS at the platform edge. Configure `GEMINI_API_KEY` in environment settings to enable Gemini. For licensed Open-Meteo customer endpoints, set `OPEN_METEO_API_KEY`. Protect the public assistant with platform request quotas aligned with the model account. Keep all sensitive values out of source code.

## Docker or Render

The Dockerfile bundles the same prerendered app and API handlers. It pins the llama.cpp CPU server image by digest and downloads a checksum-verified instruct model in an image stage. Model weights are delivered separately from the source repository. Build the image and expose the app on its `PORT`. The local model serves only on `127.0.0.1:1234` inside the container. Allow reasonable memory and CPU for an inference request and for a cold start. Set `AEROVA_AI_PROVIDER=gemini` with a valid key to use the cloud adapter. [Render Docker deployment](https://render.com/docs/docker) · [llama.cpp](https://github.com/ggml-org/llama.cpp) · [Pinned model card](https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF)

## Sites Worker

Run `npm run build:site` and publish the resulting `dist` directory as a Worker version using `.openai/hosting.json`. The entry point is `dist/server/index.js`. Set `GEMINI_API_KEY` as a Sites secret, choose `AEROVA_AI_PROVIDER=gemini` and set `GEMINI_MODEL=gemini-3.5-flash-lite`. The assistant serves sourced fallback guidance when Gemini is unavailable.

The public Sites deployment tries the Render release configured by `AEROVA_FORECAST_ORIGIN` first. A temporary server or network failure, a timeout, or an invalid snapshot can fall back to Open-Meteo. An explicit rate-limit response follows the cached-data or unavailable path. Sites sends rounded coordinates and the selected time zone. Leave this variable unset on the backend so that it obtains forecasts directly from Open-Meteo. City search also uses Open-Meteo directly.

## Verify a release

Open the HTTPS home page in a logged-out browser. Switch from Demo to Live and compare the timestamps. Search for New Delhi and open the forecast table. Submit a harmless routine question and look for a model origin label and linked evidence. Check the seven-day community plan. Use [the competition walkthrough](SUBMISSION.md) to check the core tools. Review the actual API and browser verification in [Testing](TESTING.md).
