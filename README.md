# Linn Outline delivery page

The page now supports both VPN types at `https://linn-outline.github.io/linn-outline/`:

- `?key=<random-token>&type=outline` shows the Outline key.
- `?key=<random-token>&type=express` shows separate email/password copy controls.

Firebase decides the actual type (`vpnType: OUTLINE` or `EXPRESSVPN`); mismatching URL types are rejected. Legacy Outline records and links without `type` remain supported. ExpressVPN records contain `email` and `password` instead of `accessKey`. Both use the same expiry/active access rules. Optional ExpressVPN video URL: `expressTutorialUrl` in `config.js`.

A standalone, mobile-friendly GitHub Pages site. The buyer opens `https://linn-outline.github.io/?key=<random-token>`, retrieves their Outline access key from Firestore, copies it, and follows the setup guide. No customer sign-in is required. The sample short token in the request is intentionally not a working delivery token.

## Finish setup

1. Add a YouTube watch/share URL or HTTPS MP4 URL to `tutorialUrl` in `config.js`. Until then, the page shows written instructions and an honest video placeholder.
2. Deploy the `outlineDeliveries` rule added to the existing `Firebase Rule and setup/firestore.rules`. Review the current rules diff before deployment: this workspace already has unrelated changes. Do not replace production rules with a standalone snippet.
3. Upload `index.html`, `style.css`, `app.js`, `config.js`, and `model.mjs` to the root of the `linn-outline.github.io` repository and enable GitHub Pages. No build is needed. Alternatively host these five files in a subdirectory of the existing Firebase Hosting site.
4. Using trusted Firebase Admin credentials, run the seller script below to create each delivery. The script prints the delivery URL. Paste that URL into the VPN order's delivered-item text. This does not add a VPN SKU, charge a buyer, issue an Outline server key, or change existing checkout fulfillment.

## Create a delivery

Run `node scripts/create-outline-delivery.cjs` from `Firebase Rule and setup/functions`, supplying a JSON object through stdin (not command-line arguments):

```json
{
  "accessKey": "ss://YOUR_REAL_OUTLINE_KEY",
  "planName": "Outline VPN · 30 days",
  "expiresAt": "2027-01-31T23:59:59+06:30",
  "baseUrl": "https://linn-outline.github.io/"
}
```

Use an actual future expiry. The script uses Application Default Credentials and the existing firebase-admin dependency. Do not put credentials, real keys, input files, or generated delivery URLs in Git. Each generated token has 256 bits of randomness. Store the resulting URL privately with the order; rerunning creates a separate delivery.

## Data and access

`outlineDeliveries/{token}` contains only `accessKey`, `planName`, `active`, and `expiresAt` (Firestore Timestamp). The token is a bearer secret: anyone who has the URL can read the entire document. Never put customer information or internal notes in it. Public listing and all client writes are denied. Admin SDK writes require trusted credentials. The browser uses the Firestore REST API, whose unauthenticated requests are checked against Firestore rules: https://firebase.google.com/docs/firestore/use-rest-api

Set `active` to false to revoke the delivery page. Page expiry/revocation does not revoke an already copied VPN key: manage VPN validity and revocation on your Outline server separately. If Firestore App Check enforcement is enabled, the static REST client requires an App Check integration or a controlled backend before launch; do not disable protection globally to enable this page.

No analytics or local key storage are used. Referrers are suppressed. URLs remain visible in browser history and must be treated as private. Clipboard access works over HTTPS, with manual selection fallback.

## Checks

`node --test linn-outline/model.test.mjs` from the workspace root. Before selling: deploy rules, create a temporary real delivery, verify copying on mobile, verify expired/revoked records cannot load, confirm collection listing is denied, and delete the temporary record. Live Firebase and GitHub deployment have not been performed.

Official Outline installation source: https://getoutline.org/get-started/
