# DEAR DANE / FORSAKEN

## Run locally
```bash
npm install
npm start
```
Open http://localhost:3000

## Deploy publicly (Render)
1. Upload this folder to a GitHub repository.
2. In Render choose **New > Web Service** and connect the repository.
3. Build command: `npm install`; Start command: `npm start`.
4. Deploy, then share the HTTPS URL. Microphone access requires HTTPS.

The server stores ranking stats in `stats.json`. On ephemeral free hosting this file may reset on redeploy/restart. Configure a persistent disk and `DATA_DIR` to retain it.
