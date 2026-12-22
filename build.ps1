$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Copy-Item raw/sdk/lib/net462/Microsoft.Web.WebView2.Core.dll,raw/sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll,raw/sdk/runtimes/win-x64/native/WebView2Loader.dll,raw/sdk/LICENSE.txt,raw/sdk/NOTICE.txt Versions/0.1.11
Copy-Item -LiteralPath guides.json -Destination Versions/0.1.11/guides.json
Add-Type -AssemblyName System.Drawing
$b=New-Object System.Drawing.Bitmap 64,64
$g=[Drawing.Graphics]::FromImage($b)
$g.SmoothingMode="AntiAlias"
$g.Clear([Drawing.Color]::FromArgb(16,35,40))
$g.DrawEllipse([Drawing.Pen]::new([Drawing.Color]::BurlyWood,3),5,5,54,54)
$g.FillPolygon([Drawing.Brushes]::Aquamarine,[Drawing.Point[]]@('32,7','46,48','32,38','18,48'))
$i=[Drawing.Icon]::FromHandle($b.GetHicon())
$f=[IO.File]::Create("$PSScriptRoot\atlas.ico")
$i.Save($f)
$f.Close()
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /win32icon:atlas.ico /out:Versions\0.1.11\Atlas.exe /r:Versions\0.1.11\Microsoft.Web.WebView2.Core.dll /r:Versions\0.1.11\Microsoft.Web.WebView2.WinForms.dll /r:System.Web.Extensions.dll /r:System.Security.dll Host.cs ProfileServer.cs
if($LASTEXITCODE){throw 'Build failed'}


