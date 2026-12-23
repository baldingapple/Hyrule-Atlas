param([switch]$InitializeKey,[switch]$IncludeApps)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$out=Join-Path $PWD 'raw/release-0.3.0'
if($IncludeApps){
 $out=Join-Path $PWD 'raw/publish-0.3.0'
}
[IO.Directory]::CreateDirectory($out) | Out-Null
$keyPath=Join-Path $PWD 'docs/update-key.json'
$private=Join-Path $PWD 'raw/atlas-signing.dat'
$rsa=[Security.Cryptography.RSA]::Create()
$scope=[Security.Cryptography.DataProtectionScope]::CurrentUser
function B64($bytes){[Convert]::ToBase64String($bytes)}
if($InitializeKey){
 if((Test-Path $private) -or (Test-Path $keyPath)){throw 'Key already exists'}
 $rsa.KeySize=3072
 $encrypted=[Security.Cryptography.ProtectedData]::Protect($rsa.ExportPkcs8PrivateKey(),$null,$scope)
 [IO.File]::WriteAllBytes($private,$encrypted)
 $pub=$rsa.ExportParameters($false)
 [IO.File]::WriteAllText($keyPath,(@{modulus=B64 $pub.Modulus;exponent=B64 $pub.Exponent}|ConvertTo-Json -Compress))
}
$rsa.ImportPkcs8PrivateKey([Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($private),$null,$scope),[ref]$null)
$pub=$rsa.ExportParameters($false)
$known=Get-Content $keyPath -Raw|ConvertFrom-Json
if((B64 $pub.Modulus) -cne $known.modulus -or (B64 $pub.Exponent) -cne $known.exponent){throw 'Wrong key'}
node -e "const fs=require('fs');const s=fs.readFileSync('Atlas/data.js','utf8');const data=JSON.parse(s.replace(/^const tracks=/,'{\u0022tracks\u0022:').replace(/,\s*(quests|zones|records)=/g,(_,k)=>','+JSON.stringify(k)+':')+'}');if(data.quests.length!==253||!data.records.length||!data.zones||!data.tracks)throw Error('objects');fs.writeFileSync(process.argv[1],JSON.stringify(data));" "$out/objects.json"
if($LASTEXITCODE){throw 'Invalid data'}
Copy-Item guides.json "$out/guides.json"
$zip=[IO.Compression.ZipFile]::OpenRead((Join-Path $PWD 'Versions/Hyrule-Atlas-0.1.11-HD.zip'))
$target=[IO.Compression.ZipFile]::Open("$out/map.tmp-$PID",[IO.Compression.ZipArchiveMode]::Create)
try{
 $count=0
 foreach($e in $zip.Entries){
  if(!$e.FullName.StartsWith('tiles/')){continue}
  if($e.FullName -cnotmatch '^tiles/(depths|surface|sky)/[0-9]+/[0-9]+_[0-9]+\.jpg$'){throw $e.FullName}
  $entry=$target.CreateEntry($e.FullName,[IO.Compression.CompressionLevel]::NoCompression)
  $entry.LastWriteTime=[DateTimeOffset]::Parse('2000-01-01T00:00:00Z')
  $inputStream=$e.Open();$dest=$entry.Open()
  try{$inputStream.CopyTo($dest)}finally{$dest.Dispose();$inputStream.Dispose()}
  $count++
 }
 if($count -ne 16383){throw "Unexpected tile count $count"}
}finally{$target.Dispose();$zip.Dispose()}
Move-Item "$out/map.tmp-$PID" "$out/map.zip" -Force
$files=[ordered]@{map='map.zip';objects='objects.json';guides='guides.json'}
if($IncludeApps){
 Copy-Item Versions/Hyrule-Atlas-Windows.zip,AndroidAtlas/builds/Hyrule-Atlas-Android.apk $out
 $files['windows']='Hyrule-Atlas-Windows.zip'
 $files['android']='Hyrule-Atlas-Android.apk'
}
$parts=[ordered]@{}
foreach($k in $files.Keys){
 $f=Get-Item (Join-Path $out $files[$k])
 $app=$k -in 'windows','android'
 $tag=if($app){'v0.3.0'}else{'resources-1'}
 $version=if($app){'0.3.0'}else{'1.0.0'}
 $parts[$k]=[ordered]@{version=$version;file=$f.Name;size=$f.Length;sha256=(Get-FileHash $f.FullName).Hash.ToLowerInvariant();url="https://github.com/baldingapple/Hyrule-Atlas/releases/download/$tag/$($f.Name)"}
}
$bytes=[Text.Encoding]::UTF8.GetBytes((@{v=1;components=$parts}|ConvertTo-Json -Depth 6 -Compress))
$sig=$rsa.SignData($bytes,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
$rsa.Dispose()
[IO.File]::WriteAllText("$out/manifest.json",(@{v=1;payload=B64 $bytes;signature=B64 $sig}|ConvertTo-Json -Compress))

