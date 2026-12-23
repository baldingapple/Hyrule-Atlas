$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
New-Item -ItemType Directory -Force build/wizard,screenshots/0.3.0 | Out-Null
Copy-Item app/src/main/assets/*,tests/wizard-*.js build/wizard
$m=Get-Content ../raw/release-0.3.0/manifest.json -Raw | ConvertFrom-Json
"const fixtureCatalog="+[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($m.payload))+".components;"|Set-Content build/wizard/catalog.js
(Get-Content build/wizard/updates.html -Raw).Replace('<script src="avatars.js">','<script src="catalog.js"></script><script src="wizard-mock.js"></script><script src="avatars.js">').Replace('</body>','<script src="wizard-test.js"></script></body>')|Set-Content build/wizard/test.html
$url=([uri](Get-Item build/wizard/test.html).FullName).AbsoluteUri
foreach($case in 'ru','en','style','old','center','skipnew','skip','edit','again','import'){
  $opt=@('--headless=new','--disable-gpu','--disable-background-networking','--no-first-run',"--user-data-dir=$PWD/build/edge-wizard",'--window-size=500,960','--hide-scrollbars','--lang=en-US','--dump-dom')
  if($case -in 'ru','en','style','old','center'){$opt+="--screenshot=$PWD/screenshots/0.3.0/$case.png"}
  & 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' @opt "$url`?$case" 2>$null | ForEach-Object { if($_ -match 'data-result="([^"]*)"'){$Matches[1]}}
}

