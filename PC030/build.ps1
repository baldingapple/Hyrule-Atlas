$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$out="../Versions/0.3.2"
[IO.Directory]::CreateDirectory((Join-Path $PWD $out))|Out-Null
Copy-Item ui/*,../raw/sdk/lib/net462/Microsoft.Web.WebView2.Core.dll,../raw/sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll,../raw/sdk/runtimes/win-x64/native/WebView2Loader.dll $out
[IO.File]::AppendAllText((Resolve-Path "$out/updates.js"),("
"+(Get-Content welcome.js -Raw -Encoding UTF8)))
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$refs=@('/nologo','/platform:x64','/r:System.Web.Extensions.dll','/r:System.Security.dll','/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll','/resource:../raw/release-0.3.0/manifest.json,seed.json','/resource:../docs/update-key.json,key.json')
& $csc @refs /define:LOCAL_TEST /out:ResourceTests.exe ServerTests.cs SwitchWifi.cs Resources.cs ProfileServer.cs Update.cs
if($LASTEXITCODE){throw 'Tests build failed'}
& $csc @refs /target:winexe /win32icon:../atlas.ico /out:$out/Atlas.exe /r:$out/Microsoft.Web.WebView2.Core.dll /r:$out/Microsoft.Web.WebView2.WinForms.dll Host.cs SwitchWifi.cs Center.cs ProfileServer.cs Resources.cs Update.cs
if($LASTEXITCODE){throw 'Build failed'}
