# Cube3 on Meta Quest

The headset app is a thin wrapper. It opens the live game at
<https://xrai-studio.github.io/tic-tac-toe/?app=quest> inside the headset's own browser engine,
with no browser around it, and goes straight into AR. So publishing a new version of the site
updates the app too. A new app has to be uploaded to Meta only when something in this folder
changes, such as the name, the icon or the permissions.

| File | What it is |
|---|---|
| `twa-manifest.json` | The app's name, address, icon, version and package name. Meta fixes the package name, `studio.xrai.cube3`, at the first upload |
| `finish-project.py` | Brings the generated Android project in line with what the store asks for |
| `assetlinks.json` | Proof that the site and the app belong together. See below |

`.github/workflows/quest-app.yml` builds the app with Meta's
[Bubblewrap](https://github.com/meta-quest/bubblewrap) and puts it, unsigned, on the `quest-build`
branch.

## The proof that site and app belong together

The app does not open unless the site vouches for it. A copy of `assetlinks.json` has to be at
<https://xrai-studio.github.io/.well-known/assetlinks.json>, which GitHub serves from a
repository named `xrai-studio.github.io` (with an empty `.nojekyll` file beside it, or the
folder is skipped). It lists the fingerprint of every key the app may be signed with. The one
here now belongs to a temporary key for test copies. Add the store key's before the first upload.

## Signing

Meta ties the app to the key that signed its first upload: every update must be signed with the
same one, and nobody can replace it if it is lost. Keep the key and its password out of this
repository, in two safe places.

```bash
# once
keytool -genkeypair -keystore cube3-store.keystore -storetype PKCS12 -alias cube3 -keyalg RSA -keysize 4096 -validity 10950
# its fingerprint, for assetlinks.json
keytool -list -v -keystore cube3-store.keystore
# for every version
apksigner sign --ks cube3-store.keystore --v2-signing-enabled true --out Cube3.apk cube3-unsigned.apk
```

Before each new upload, raise `appVersionCode` in `twa-manifest.json`.
