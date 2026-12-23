$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$src='app/src/main/java/local/atlas'
& "$HOME/.jdks/jbr-17.0.14/bin/javac.exe" -encoding UTF-8 -cp build/json.jar -d build "$src/Transfer.java" "$src/ResourceStore.java" tests/UpdateTest.java
if($LASTEXITCODE){throw 'compile failed'}
& "$HOME/.jdks/jbr-17.0.14/bin/java.exe" -cp 'build;build/json.jar' local.atlas.UpdateTest
if($LASTEXITCODE){throw 'test failed'}
