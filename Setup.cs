using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;
using System.Windows.Forms;
class Setup{
 [STAThread]static void Main(){
 var folder=Path.Combine(Path.GetTempPath(),"window-"+Guid.NewGuid().ToString("N"));
 try{
 Directory.CreateDirectory(folder);
 string package=Path.Combine(folder,"payload.zip");
 using(var src=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
 using(var dst=File.Create(package))src.CopyTo(dst);
 using(var zip=new ZipArchive(File.OpenRead(package))){
 foreach(string name in new[]{"window.exe","WebView2Loader.dll","Microsoft.Web.WebView2.Core.dll","Microsoft.Web.WebView2.WinForms.dll","ui/install.html","ui/mist.jpg","ui/logo.png"}){
 string target=Path.Combine(folder,name);
 Directory.CreateDirectory(Path.GetDirectoryName(target));
 var entry=zip.GetEntry(name)??zip.GetEntry(name.Replace('/','\\'));
 using(var src=entry.Open())using(var dst=File.Create(target))src.CopyTo(dst);
 }}
 using(var p=Process.Start(new ProcessStartInfo(Path.Combine(folder,"window.exe"),"--setup"){WorkingDirectory=folder,UseShellExecute=false}))p.WaitForExit();
 }catch(Exception){MessageBox.Show("Setup could not start. Extract the installer to a writable folder and try again.","window");}
 finally{try{Directory.Delete(folder,true);}catch(IOException){}catch(UnauthorizedAccessException){}}
 }}
