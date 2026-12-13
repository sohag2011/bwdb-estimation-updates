# BWDB Estimation – content updates

Update feed for **BWDB Estimation Software_V1** (Windows) and the free Android rate-search app.
This repository holds **public government content only**: rate schedules and circulars/guidelines on estimation. It holds no software code and no personal data.

Served by GitHub Pages at `https://sohag2011.github.io/bwdb-estimation-updates/feed.json`.

## Layout

| Path | Content |
|---|---|
| `feed.json` | List of all published updates (newest first) |
| `feed.json.sig` | Ed25519 signature of `feed.json` by the owner's key. The apps reject a feed without a valid signature. |
| `circulars/` | PDF of each rule / circular / guideline (estimation, estimate committee, e-GP/CPTU) |
| `ratepacks/` | Rate-schedule packs (`ueem-rate-pack/1` JSON), one file per department and version |
| `watch/` | Automatic watch of the official rate pages (BWDB, PWD, LGED, RHD, Bangladesh Railway): `sources.json`, `watch.mjs`, result `news.json` |
| `.github/workflows/watch.yml` | Runs the watch every 6 hours; opens an issue for each new find |
| `.gitattributes` | Keeps every file byte-for-byte, so signatures and SHA-256 checks stay valid |

## Feed format 1

```json
{
  "format": 1,
  "publisher": "BWDB Estimation Software",
  "seq": 3,
  "updated": "2026-12-20T09:00:00Z",
  "items": [
    {
      "id": "circ-2026-12-10-cptu-2026-123",
      "type": "circular",
      "title": "CPTU circular on …",
      "titleBn": "…",
      "date": "2026-12-10",
      "published": "2026-12-20T09:00:00Z",
      "issuer": "CPTU",
      "ref": "CPTU/2026/123",
      "summary": "…",
      "file": "circulars/circ-2026-12-10-cptu-2026-123.pdf",
      "sha256": "<64 hex>",
      "size": 123456
    },
    {
      "id": "rp-bwdb-2027-07",
      "type": "ratepack",
      "title": "BWDB – Standard Schedule of Rates (2027-2028)",
      "date": "2027-07-01",
      "published": "…",
      "department": "BWDB",
      "financialYear": "2027-2028",
      "packId": "bwdb-2027-07",
      "file": "ratepacks/bwdb-2027-07.json",
      "sha256": "<64 hex>",
      "size": 987654
    }
  ]
}
```

`feed.json.sig`: `{"v":1,"alg":"Ed25519","key":"owner-1","sig":"<base64url>"}`. It signs the exact bytes of `feed.json`.

Rules the apps enforce:

- The signature must match a public key built into the app (`owner-1`).
- `seq` goes up by 1 with every publication. An app ignores a feed with a lower `seq` than one it already accepted, so an old feed cannot be replayed.
- Each file is downloaded once, and its size and SHA-256 must equal the signed values. Otherwise it is not used and is tried again at the next check.
- An `id` is never reused. An item that has been applied is not replaced. An item removed from the feed stays on users' devices, marked "withdrawn".
- A rate pack is added to the Rate Library as a **new schedule**. Existing schedules and estimates are not changed.

## How the apps use it

- The apps check the feed at start-up when a check is due, and every 6 hours while running. After a failed check (for example, offline) they retry after 1 hour.
- They verify the signature, then fetch any new item and notify the user.

## Publishing (owner)

1. Open `ueem/tools/publish-update/index.html` from the main repository on your own computer. Load the **private** key: the same file as the License Manager. That key never goes into this repository.
2. Load the current feed, add the circular PDF or rate pack, then **Sign and download** the update package (.zip).
3. Unzip the package. Then on GitHub use **Add file → Upload files**, drag everything inside the unzipped folder onto the page, and click **Commit changes**.
4. After 1–2 minutes, use **Check the published feed** in the tool.

> The current `feed.json` is the unsigned empty starting skeleton. The apps report "not signed" until the first publication with the tool.

## Automatic watch of official websites

- Every 6 hours, GitHub Actions runs `node watch/watch.mjs`. It reads the pages listed in `watch/sources.json` and records rate-related entries in `watch/news.json`. Only links on official government hosts are recorded.
- New entries open an issue titled "New rate information on official websites", so the owner gets an e-mail.
- The apps show the entries as alerts with links. They are **not** signed and carry **no rates**. A new schedule reaches the apps only after the owner checks it and publishes a signed rate pack with the Publish update tool.
- Run it by hand: Actions → *Watch official rate pages* → *Run workflow*. Test: `node --test watch/watch.test.mjs`.

