using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;
using System.Drawing;
using System.Windows.Forms;
class Setup:Form{
 [STAThread] static void Main(){
 Application.EnableVisualStyles();
 Application.Run(new Setup());
 }
 Setup(){
 Text="window";ClientSize=new Size(480,285);BackColor=Color.FromArgb(22,22,25);
 ForeColor=Color.White;StartPosition=FormStartPosition.CenterScreen;
 FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
 var dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"WindowBrowser","App");
 Controls.Add(new Label{Text="window",Font=new Font("Segoe UI",34,FontStyle.Bold),Location=new Point(28,26),AutoSize=true});
 Controls.Add(new Label{Text="0.1.0   /   Windows x64   ·   WebView2\n\n"+dir,Location=new Point(36,112),Size=new Size(414,76)});
 var b=new Button{Text="Установить и открыть   →",BackColor=Color.FromArgb(232,213,183),ForeColor=Color.Black,FlatStyle=FlatStyle.Flat,Location=new Point(36,194),Size=new Size(405,52),Font=new Font("Segoe UI",12)};
 Controls.Add(b);
 b.Click+=(s,e)=>{
 try{
 b.Enabled=false;
 Directory.CreateDirectory(dir);
 using(var z=new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))){
 foreach(var f in z.Entries){
 if(f.Name=="")continue;
 string dest=Path.GetFullPath(Path.Combine(dir,f.FullName));
 if(!dest.StartsWith(dir+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException();
 Directory.CreateDirectory(Path.GetDirectoryName(dest));using(var stream=f.Open())using(var file=File.Create(dest))stream.CopyTo(file);
 }}
 string exe=Path.Combine(dir,"window.exe");
 var shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
 object Call(object o,string n,BindingFlags action,params object[] args)=>o.GetType().InvokeMember(n,action,null,o,args);
 var link=Call(shell,"CreateShortcut",BindingFlags.InvokeMethod,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"window.lnk"));
 Call(link,"TargetPath",BindingFlags.SetProperty,exe);Call(link,"Save",BindingFlags.InvokeMethod);
 Process.Start(exe);Close();
 }catch(Exception ex){MessageBox.Show(ex.Message);b.Enabled=true;}
 };
 }}
