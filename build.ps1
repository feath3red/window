$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
$wv="1.0.4443.33"
Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$wv/microsoft.web.webview2.$wv.nupkg" -OutFile web.zip
Expand-Archive web.zip web -Force
Copy-Item web/lib/net462/Microsoft.Web.WebView2.Core.dll,web/lib/net462/Microsoft.Web.WebView2.WinForms.dll,web/runtimes/win-x64/native/WebView2Loader.dll,web/LICENSE.txt,web/NOTICE.txt dist
$csc=(Get-ChildItem "$env:ProgramFiles/dotnet/sdk/*/Roslyn/bincore/csc.dll" | Select-Object -Last 1).FullName
$ref="${env:ProgramFiles(x86)}/Reference Assemblies/Microsoft/Framework/.NETFramework/v4.8"
$flags=@("/nologo","/nostdlib","/lib:$ref","/r:mscorlib.dll,System.dll,System.Core.dll,System.Drawing.dll,System.Windows.Forms.dll,System.Net.Http.dll,System.Web.Extensions.dll,System.IO.Compression.dll","/target:winexe","/platform:x64","/win32icon:window.ico")
dotnet $csc @flags /r:dist/Microsoft.Web.WebView2.Core.dll,dist/Microsoft.Web.WebView2.WinForms.dll /out:dist/window.exe Browser.cs
if($LASTEXITCODE){throw "Browser build failed"}
Compress-Archive dist/* payload.zip -Force
dotnet $csc @flags /resource:payload.zip,payload.zip /out:window-Setup-x64.exe Setup.cs
if($LASTEXITCODE){throw "Setup build failed"}
