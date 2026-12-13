# BWDB Estimation – content updates

Update feed for **BWDB Estimation Software_V1** (Windows) and the free Android rate-search app.
This repository holds **public government content only**: rate schedules and circulars/guidelines on estimation. It holds no software code and no personal data.

## Layout

| Path | Content |
|---|---|
| `feed.json` | List of all published updates (newest first) |
| `feed.json.sig` | Ed25519 signature of `feed.json` by the owner's key. The apps reject a feed without a valid signature. |
| `circulars/` | PDF of each rule / circular / guideline (estimation, estimate committee, e-GP/CPTU) |
| `ratepacks/` | Rate-schedule packs (JSON), one file per department and version |

## How the apps use it

- The apps download `feed.json` and its signature every 6 hours. They do this at start-up and in the background on Android.
- They verify the signature, then fetch any new item (checked by its SHA-256) and notify the user.
- A new rate pack is added as a **new schedule version**. Older versions stay, so existing estimates are not changed.

## Publishing

1. Use the owner's "Publish update" tool, which signs with the owner's **private** key. That key never goes into this repository.
2. Commit the files here.
3. GitHub Pages serves them.

> Status: structure only. The feed format is finalised together with the app-side code (see `ueem/docs/OWNER_DECISIONS_2026-12-13.md` in the main repository).
