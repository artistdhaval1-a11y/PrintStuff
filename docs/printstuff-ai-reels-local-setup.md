# PrintStuff AI Reel Studio — local setup

The PrintStuff **AI Reels** section connects the website in the browser to a MoneyPrinterTurbo API running on the same Windows computer. The video engine and its provider credentials stay on that computer.

## What this integration does

1. Sends your Reel topic to MoneyPrinterTurbo's `POST /api/v1/scripts` endpoint.
2. Submits the generated script to `POST /api/v1/videos` with portrait (9:16) output and subtitles enabled.
3. Polls `GET /api/v1/tasks/{task_id}` until a video is ready.
4. Downloads the generated MP4 using the API key header and displays a preview.
5. Requests an Instagram caption and hashtags from `POST /api/v1/social-metadata`.

It does **not** publish to Instagram. Download the MP4 and upload it to Instagram yourself.

## 1. Install MoneyPrinterTurbo on Windows

Install:
- Python 3.11 or newer
- Git
- FFmpeg (make sure `ffmpeg` is available in PowerShell)
- uv (Python package manager)

In PowerShell:

```powershell
git clone https://github.com/harry0703/MoneyPrinterTurbo.git
cd MoneyPrinterTurbo
uv sync
Copy-Item config.example.toml config.toml
```

Open `config.toml` and configure the required providers. For example, the default project configuration uses a language-model provider for script generation and Pexels for stock footage. Add your own provider keys; do not use someone else's keys.

At minimum, configure:
- `[app]` → `api_key = "YOUR_LONG_RANDOM_SECRET"`
- `llm_provider` and the matching provider API key (the example defaults to Moonshot)
- `pexels_api_keys = ["YOUR_PEXELS_API_KEY"]`

Keep `config.toml` private. Never commit it to GitHub or paste real API keys into chat.

For a local-only API listener, set the top-level `listen_host` to `"127.0.0.1"` and `listen_port` to `8080`.

## 2. Allow only your PrintStuff website origin

MoneyPrinterTurbo uses an explicit CORS allowlist. In the same PowerShell window, set the exact origin of your deployed PrintStuff website (scheme + hostname only; no path or trailing slash):

```powershell
$env:CORS_ALLOWED_ORIGINS = "https://YOUR-PRINTSTUFF-DOMAIN"
uv run python main.py
```

If you also develop the website locally, include the local Vite origin as a second comma-separated value, for example:

```powershell
$env:CORS_ALLOWED_ORIGINS = "https://YOUR-PRINTSTUFF-DOMAIN,http://localhost:3000"
uv run python main.py
```

Keep `listen_host = "127.0.0.1"`. Do not expose port 8080 to the public internet, do not use `CORS_ALLOWED_ORIGINS=*`, and do not use a public tunnel for this owner-only setup. The browser may ask permission to access a local-network device; allow it for PrintStuff if prompted.

Open `http://127.0.0.1:8080/docs` to verify that the API is running.

## 3. Use AI Reels on PrintStuff

1. Open the PrintStuff website on the **same computer** where MoneyPrinterTurbo is running.
2. Select **AI Reels** in the top navigation, or scroll to **Make your next Reel**.
3. Expand **Local engine connection**.
4. Keep the API URL as `http://127.0.0.1:8080`.
5. Enter the same API key configured as `[app].api_key` in MoneyPrinterTurbo's `config.toml`.
6. Enter a product/topic, select English, Hindi or Gujarati, and choose script length.
7. Select **Generate Instagram Reel**. The page writes a script, queues a portrait video task, waits for completion, then previews the MP4 and creates a caption.

The API key is held in the page's memory only; this component does not save it to local storage or send it to PrintStuff's server. It is still visible to the browser while you use the page, so only enter your own local API key on a trusted computer and browser.

## Troubleshooting

- **Failed to fetch / CORS error:** Confirm the exact PrintStuff origin is in `CORS_ALLOWED_ORIGINS`, restart MoneyPrinterTurbo after changing it, and approve the browser's local-network permission if prompted.
- **401 invalid API key:** The key in the AI Reels connection panel must exactly match `[app].api_key`.
- **Connection refused:** Start MoneyPrinterTurbo and confirm `http://127.0.0.1:8080/docs` opens on the same computer.
- **Script/video generation fails:** Check the selected LLM provider key and Pexels API key in `config.toml`, then review the MoneyPrinterTurbo terminal output.
- **No stock footage:** Confirm your footage provider has a valid API key and that the selected source is configured in MoneyPrinterTurbo.

## Notes

- This is an owner-operated local workstation integration. Visitors using PrintStuff from their own devices cannot use your computer's local engine.
- Generated videos and temporary task files remain on the computer running MoneyPrinterTurbo.
- Provider usage may incur charges depending on the LLM or media providers you configure. Check their current terms, limits and pricing.
- Use footage, music, product images and brand assets that you have rights to use in commercial Instagram content.
