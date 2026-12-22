$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/../build"
if (!(Test-Path json.jar)) {
  Invoke-WebRequest https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar -OutFile json.jar
}
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /r:System.Web.Extensions.dll /r:System.Security.dll /out:Fixture.exe ..\..\ProfileServer.cs ..\tests\Fixture.cs
if ($LASTEXITCODE) {throw 'fixture compilation failed'}
& "$env:JAVA_HOME/bin/javac.exe" -encoding UTF-8 -cp json.jar -d . ../app/src/main/java/local/atlas/PcClient.java ../tests/ContractTest.java
if ($LASTEXITCODE) {throw 'client compilation failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp '.;json.jar' local.atlas.ContractTest
if ($LASTEXITCODE) {throw 'test failed'}

