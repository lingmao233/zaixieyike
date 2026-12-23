# Local signing key

`nienie-release.jks` + `signing.properties` are the local self-use signing key for the APK in `release/`.
They are intentionally left out of the source bundle (`release/zaixieyike-source-v1.0.0.zip`) and from the online repo.

To rebuild a differently signed APK, copy `signing.properties.example` to `signing.properties`, set your own
passwords/alias, and run `android/build_android.ps1`. The script creates the keystore with `keytool` if it
does not exist. Keep the same key if you want to update the installed app without uninstalling it first.
