$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/../build"
$env:JAVA_HOME="$HOME/.jdks/jbr-17.0.14"
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /platform:x64 /r:System.Web.Extensions.dll /r:System.Security.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /resource:..\..\raw\release-0.3.0\manifest.json,seed.json /resource:..\..\docs\update-key.json,key.json /out:ResourceFixture.exe ..\..\PC030\ProfileServer.cs ..\..\PC030\Resources.cs ..\..\PC030\Update.cs ..\tests\ResourceFixture.cs
if($LASTEXITCODE){throw 'fixture'}
$src='../app/src/main/java/local/atlas'
& "$env:JAVA_HOME/bin/javac.exe" -encoding UTF-8 -cp json.jar -d . "$src/Transfer.java" "$src/ResourceStore.java" "$src/PcClient.java" ../tests/ResourceContract.java
if($LASTEXITCODE){throw 'client'}
& "$env:JAVA_HOME/bin/java.exe" -cp '.;json.jar' local.atlas.ResourceContract
if($LASTEXITCODE){throw 'test failed'}
