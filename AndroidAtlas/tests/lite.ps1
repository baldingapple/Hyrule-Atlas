$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
New-Item -ItemType Directory -Force build/litetest | Out-Null
Copy-Item app/src/main/assets/*,app/build/generated/lite/*,tests/mobile.test.js,tests/hero.test.js,tests/wifi.test.js,tests/sync.test.js,tests/filters.test.js build/litetest
$objects=Get-Content ../raw/release-0.3.0/objects.json -Raw
$guides=Get-Content ../raw/release-0.3.0/guides.json -Raw
$prefix="window.AtlasUpdates={info:()=>'{ }',data:key=>key==='map'?'':location.search==='?empty'?'{}':JSON.stringify(key==='objects'?($objects):($guides))};localStorage.clear();"
$prefix |Set-Content build/litetest/stub.js
$base=(Get-Content build/litetest/index.html -Raw).Replace('<script src="avatars.js">','<script src="stub.js"></script><script src="avatars.js">')
$base.Replace('</body>','<script src="mobile.test.js"></script><script src="filters.test.js"></script><script src="sync.test.js"></script><script src="wifi.test.js"></script><script src="hero.test.js"></script></body>')|Set-Content build/litetest/complete.html
$base.Replace('</body>','<script src="empty.js"></script></body>')|Set-Content build/litetest/empty.html
"paint();action('settings');if(document.querySelector('dialog .primary'))document.body.dataset.result='PASS empty data and settings'"|Set-Content build/litetest/empty.js
foreach($case in 'complete','empty'){
  $url=([uri](Get-Item "build/litetest/$case.html").FullName).AbsoluteUri
  & 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' --headless=new --disable-gpu --disable-background-networking --no-first-run "--user-data-dir=$PWD/build/edge-lite" --window-size=360,800 --dump-dom "$url`?$case" 2>$null | ForEach-Object { if($_ -match 'data-result="([^"]*)"'){$Matches[1]}}
}
