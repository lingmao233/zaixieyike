param(
    [switch]$SkipWebBuild
)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $project
$tools = Join-Path $root '_tools'
$jdk = Join-Path $tools 'jdk17'
$sdk = Join-Path $tools 'android-sdk'
$bt = Join-Path $sdk 'build-tools\34.0.0'
$androidJar = Join-Path $sdk 'platforms\android-34\android.jar'
$build = Join-Path $project 'build'
$release = Join-Path $root 'release'
$version = '1.0.0'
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

if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Force -Path $build, (Join-Path $build 'gen'), (Join-Path $build 'classes'), (Join-Path $build 'dex'), $release | Out-Null
$www = Join-Path $project 'assets\www'
if (Test-Path $www) { Remove-Item -Recurse -Force $www }
New-Item -ItemType Directory -Force -Path $www | Out-Null
Copy-Item (Join-Path $root 'dist\*') $www -Recurse -Force

Write-Host '[2/8] Compiling Android resources (aapt2)...'
& (Join-Path $bt 'aapt2.exe') compile --dir (Join-Path $project 'res') -o (Join-Path $build 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

Write-Host '[3/8] Linking resources, manifest and assets (aapt2)...'
& (Join-Path $bt 'aapt2.exe') link -o (Join-Path $build 'base.apk') -I $androidJar --manifest (Join-Path $project 'AndroidManifest.xml') -R (Join-Path $build 'res.zip') --auto-add-overlay --java (Join-Path $build 'gen') -A (Join-Path $project 'assets')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[4/8] Compiling Java (javac)...'
$javaFiles = @()
$javaFiles += (Get-ChildItem (Join-Path $build 'gen') -Recurse -Filter '*.java' | ForEach-Object { $_.FullName })
$javaFiles += (Get-ChildItem (Join-Path $project 'src') -Recurse -Filter '*.java' | ForEach-Object { $_.FullName })
& $javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$androidJar;$lambdaStubs" -classpath $androidJar -d (Join-Path $build 'classes') @javaFiles
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '[5/8] Dexing with d8...'
$classFiles = @(Get-ChildItem (Join-Path $build 'classes') -Recurse -Filter '*.class' | ForEach-Object { $_.FullName })
& (Join-Path $bt 'd8.bat') --min-api 26 --lib $androidJar --output (Join-Path $build 'dex') @classFiles
if ($LASTEXITCODE -ne 0 -or -not (Test-Path (Join-Path $build 'dex\classes.dex'))) { throw 'd8 failed' }

Write-Host '[6/8] Packing classes.dex, aligning...'
$unsigned = Join-Path $build 'unsigned.apk'
Copy-Item (Join-Path $build 'base.apk') $unsigned -Force
$py = @'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
print('packed', dex, 'into', apk)
'@
$py | python - $unsigned (Join-Path $build 'dex\classes.dex')
if ($LASTEXITCODE -ne 0) { throw 'dex pack failed' }
$aligned = Join-Path $build 'aligned.apk'
& (Join-Path $bt 'zipalign.exe') -f -p 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

Write-Host '[7/8] Signing with local release key...'
$signDir = Join-Path $project 'signing'
$props = @{}
Get-Content (Join-Path $signDir 'signing.properties') | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
    $kv = $_ -split '=', 2
    $props[$kv[0].Trim()] = $kv[1].Trim()
}
$ks = Join-Path $signDir $props['storeFile']
$ksPass = $props['storePassword']
$keyAlias = $props['keyAlias']
$keyPass = $props['keyPassword']
if (-not (Test-Path $ks)) {
    & $keytool -genkeypair -v -keystore $ks -storetype PKCS12 -storepass $ksPass -keypass $keyPass -alias $keyAlias -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=EDY, OU=Personal, O=Nienie, L=Shenzhen, ST=Guangdong, C=CN'
    if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
}
& (Join-Path $bt 'apksigner.bat') sign --ks $ks --ks-key-alias $keyAlias --ks-pass "pass:$ksPass" --key-pass "pass:$keyPass" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out $outApk $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner sign failed' }

Write-Host '[8/8] Verifying package...'
$verifyText = & (Join-Path $bt 'apksigner.bat') verify --verbose --print-certs $outApk 2>&1 | Out-String
if ($LASTEXITCODE -ne 0) { Write-Host $verifyText; throw 'apksigner verify failed' }
$badgingText = & (Join-Path $bt 'aapt.exe') dump badging $outApk 2>&1 | Out-String
$permText = & (Join-Path $bt 'aapt.exe') dump permissions $outApk 2>&1 | Out-String
$hash = (Get-FileHash $outApk -Algorithm SHA256).Hash
$info = @(
    'APK: ' + $outApk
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
$infoPath = Join-Path $release 'apk-verification.txt'
$info | Set-Content -Path $infoPath -Encoding UTF8
Write-Host ($info -join "`n")
Write-Host "`nAPK ready: $outApk"
if ($permText -match 'INTERNET') { throw 'Unexpected INTERNET permission in APK' }
