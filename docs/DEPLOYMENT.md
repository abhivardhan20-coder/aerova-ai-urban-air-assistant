# Deployment

The public repository name is reserved. Source publication and Render deployment await explicit authorization. The local checkout contains the complete build, test suite, licensed model configuration and submission materials.

The deployment artifact was built and smoke-tested locally. Docker startup on a hosted instance and anonymous public HTTPS verification are release gates.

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

Run `npm run build:site` and publish the resulting `dist` directory as a Worker version using `.openai/hosting.json`. The entry point is `dist/server/index.js`. The Worker accepts Gemini settings as secrets. Its fallback remains available when provider settings are absent or temporarily unavailable.

## Verify a release

Open the HTTPS home page in a logged-out browser. Switch from Demo to Live and compare the timestamps. Search for New Delhi and open the forecast table. Submit a harmless routine question and look for a model origin label and linked evidence. Check the seven-day community plan. Use [the competition walkthrough](SUBMISSION.md) to check the core tools. Review the actual API and browser verification in [Testing](TESTING.md).
