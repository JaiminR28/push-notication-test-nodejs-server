# Firebase credentials

Place your Firebase Admin **service account** JSON here as:

```
firebase/service-account.json
```

How to obtain it:

1. Firebase Console → ⚙️ **Project Settings** → **Service accounts**
2. Click **Generate new private key**
3. Save the downloaded file as `firebase/service-account.json`

> ⚠️ This file is a secret and is **gitignored**. Never commit it.

The server uses a **real-credentials-only** policy: it will refuse to start
(fail fast) if this file is missing or invalid. The path can be overridden with
`FIREBASE_SERVICE_ACCOUNT_PATH` in `.env`.
