param(
    [switch]$SkipWebBuild,
    [switch]$Preview
)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $project
$tools = Join-Path $root '_tools'
$jdk = Join-Path $tools 'jdk17'
$sdk = Join-Path $tools 'android-sdk'
if (-not (Test-Path -LiteralPath $jdk) -and $env:JAVA_HOME) { $jdk = $env:JAVA_HOME }
if (-not (Test-Path -LiteralPath $sdk) -and $env:ANDROID_HOME) { $sdk = $env:ANDROID_HOME }
$bt = Join-Path $sdk 'build-tools\34.0.0'
$androidJar = Join-Path $sdk 'platforms\android-34\android.jar'
$build = Join-Path (Join-Path $project 'build') ([guid]::NewGuid().ToString('N'))
$release = if ($Preview) { Join-Path $root 'artifacts' } else { Join-Path $root 'release' }
$manifest = Join-Path $project 'AndroidManifest.xml'
$manifestText = Get-Content -Raw -Encoding UTF8 -LiteralPath $manifest
$version = ([xml]$manifestText).manifest.versionName
if ($Preview) { $version += '-preview' }
$apkName = "zaixieyike-android-v$version.apk"
$outApk = Join-Path $release $apkName

$java = Join-Path $jdk 'bin\java.exe'
$javac = Join-Path $jdk 'bin\javac.exe'
$keytool = Join-Path $jdk 'bin\keytool.exe'
$lambdaStubs = Join-Path $bt 'core-lambda-stubs.jar'
if (-not (Test-Path $javac)) { throw "JDK not found at $jdk" }
if (-not (Test-Path (Join-Path $bt 'aapt2.exe'))) { throw "Android build-tools not found at $bt" }
if (-not (Test-Path $androidJar)) { throw "android.jar not found at $androidJar" }
$env:JAVA_HOME = $jdk
$env:Path = (Join-Path $jdk 'bin') + ';' + $env:Path

if (-not $SkipWebBuild) {
    Write-Host '[1/8] Building web bundle...'
    & node (Join-Path $root 'zaixieyike\build_web.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'web build failed' }
}

New-Item -ItemType Directory -Force -Path $build, (Join-Path $build 'gen'), (Join-Path $build 'classes'), (Join-Path $build 'dex'), $release | Out-Null
$assets = Join-Path $build 'assets'
$www = Join-Path $assets 'www'
New-Item -ItemType Directory -Force -Path $www | Out-Null
Get-ChildItem -LiteralPath (Join-Path $root 'dist') -File | Where-Object {
    $_.Name -in @('index.html', 'manifest.webmanifest', 'sw.js') -or $_.Name -match '^icon-\d+\.png$'
} | Copy-Item -Destination $www
if ($Preview) {
    # Separate package and keystore. A preview cannot replace a signed release.
    $manifest = Join-Path $build 'AndroidManifest.xml'
    $manifestText = $manifestText.Replace('package="com.lingmao.zaixieyike"', 'package="com.lingmao.zaixieyike.preview"')
    $manifestText = $manifestText.Replace('android:label="@string/app_name"', 'android:label="@string/preview_app_name"')
    $manifestText = $manifestText -replace 'android:versionName="[^"]+"', ('android:versionName="' + $version + '"')
    [System.IO.File]::WriteAllText($manifest, $manifestText, [System.Text.UTF8Encoding]::new($false))
}

Write-Host '[2/8] Compiling Android resources (aapt2)...'
& (Join-Path $bt 'aapt2.exe') compile --dir (Join-Path $project 'res') -o (Join-Path $build 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

Write-Host '[3/8] Linking resources and manifest (aapt2)...'
& (Join-Path $bt 'aapt2.exe') link -o (Join-Path $build 'base.apk') -I $androidJar --manifest $manifest -R (Join-Path $build 'res.zip') --auto-add-overlay --java (Join-Path $build 'gen')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[4/8] Compiling Java (javac)...'
$javaFiles = @()
$javaFiles += (Get-ChildItem (Join-Path $build 'gen') -Recurse -Filter '*.java' | ForEach-Object { $_.FullName })
$javaFiles += (Get-ChildItem (Join-Path $project 'src') -Recurse -Filter '*.java' | ForEach-Object { $_.FullName })
# Keep names for synthetic parameters too (D8 34 cannot read a null name from recent javac).
& $javac -parameters -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$androidJar;$lambdaStubs" -classpath $androidJar -d (Join-Path $build 'classes') @javaFiles
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '[5/8] Dexing with d8...'
$classFiles = @(Get-ChildItem (Join-Path $build 'classes') -Recurse -Filter '*.class' | ForEach-Object { $_.FullName })
& (Join-Path $bt 'd8.bat') --min-api 26 --lib $androidJar --output (Join-Path $build 'dex') @classFiles
if ($LASTEXITCODE -ne 0 -or -not (Test-Path (Join-Path $build 'dex\classes.dex'))) { throw 'd8 failed' }

Write-Host '[6/8] Packing offline assets and classes.dex, aligning...'
$unsigned = Join-Path $build 'unsigned.apk'
Copy-Item (Join-Path $build 'base.apk') $unsigned -Force
$py = @'
import sys, zipfile
from pathlib import Path
apk, dex, web = sys.argv[1:]
# Write the ZIP paths once. Appending to AAPT2's Windows asset paths used
# to leave backslashes in the local headers and slashes in the directory.
files = sorted(Path(web).iterdir())
if not (Path(web) / 'index.html').is_file():
    raise SystemExit('Missing dist/index.html: run the web build first.')
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    for path in files:
        mode = zipfile.ZIP_STORED if path.suffix == '.png' else zipfile.ZIP_DEFLATED
        z.write(path, 'assets/www/' + path.name, compress_type=mode)
    z.write(dex, 'classes.dex')
with zipfile.ZipFile(apk) as z:
    if z.testzip() is not None:
        raise SystemExit('Inconsistent APK entries')
print('Packed', len(files), 'web assets and classes.dex')
'@
$py | python - $unsigned (Join-Path $build 'dex\classes.dex') $www
if ($LASTEXITCODE -ne 0) { throw 'dex pack failed' }
$aligned = Join-Path $build 'aligned.apk'
& (Join-Path $bt 'zipalign.exe') -f -p 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

Write-Host '[7/8] Signing APK...'
$signDir = Join-Path $project 'signing'
if ($Preview) {
    New-Item -ItemType Directory -Force -Path $tools | Out-Null
    $ks = Join-Path $tools 'local-preview.p12'
    $keyAlias = 'androiddebugkey'
    $ksPass = $keyPass = 'android'
    if (-not (Test-Path -LiteralPath $ks)) {
        & $keytool -genkeypair -keystore $ks -storetype PKCS12 -storepass $ksPass -keypass $keyPass -alias $keyAlias -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Android Debug, OU=Preview, O=Local'
        if ($LASTEXITCODE -ne 0) { throw 'preview key generation failed' }
    }
} else {
    $props = @{}
    Get-Content (Join-Path $signDir 'signing.properties') | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
        $kv = $_ -split '=', 2
        $props[$kv[0].Trim()] = $kv[1].Trim()
    }
    $ks = Join-Path $signDir $props['storeFile']
    $ksPass = $props['storePassword']
    $keyAlias = $props['keyAlias']
    $keyPass = $props['keyPassword']
    if (-not (Test-Path -LiteralPath $ks)) {
        & $keytool -genkeypair -v -keystore $ks -storetype PKCS12 -storepass $ksPass -keypass $keyPass -alias $keyAlias -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=EDY, OU=Personal, O=Nienie, L=Shenzhen, ST=Guangdong, C=CN'
        if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
    }
}
& (Join-Path $bt 'apksigner.bat') sign --ks $ks --ks-key-alias $keyAlias --ks-pass "pass:$ksPass" --key-pass "pass:$keyPass" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out $outApk $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner sign failed' }

Write-Host '[8/8] Verifying package...'
& (Join-Path $bt 'zipalign.exe') -c -p 4 $outApk
if ($LASTEXITCODE -ne 0) { throw 'APK alignment verification failed' }
$verifyText = & (Join-Path $bt 'apksigner.bat') verify --verbose --print-certs $outApk 2>&1 | Out-String
if ($LASTEXITCODE -ne 0) { Write-Host $verifyText; throw 'apksigner verify failed' }
$badgingText = & (Join-Path $bt 'aapt.exe') dump badging $outApk 2>&1 | Out-String
$permText = & (Join-Path $bt 'aapt.exe') dump permissions $outApk 2>&1 | Out-String
$hash = (Get-FileHash $outApk -Algorithm SHA256).Hash
$info = @(
    'APK: ' + $apkName
    'Size: ' + (Get-Item $outApk).Length + ' bytes'
    'SHA256: ' + $hash
    ''
    '--- apksigner verify ---'
    $verifyText.Trim()
    ''
    '--- aapt badging (selected) ---'
    (($badgingText -split "`n" | Where-Object { $_ -match '^(package:|sdkVersion:|targetSdkVersion:|application-label:|launchable-activity:|uses-permission:)' }) -join "`n")
    ''
    '--- all requested permissions ---'
    $permText.Trim()
)
$infoPath = Join-Path $release "apk-verification-v$version.txt"
$info | Set-Content -Path $infoPath -Encoding UTF8
Write-Host ($info -join "`n")
Write-Host "`nAPK ready: $outApk"
if ($permText -match 'INTERNET') { throw 'Unexpected INTERNET permission in APK' }
