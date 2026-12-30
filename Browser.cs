using System;
using System.Linq;
using System.IO;
using System.Drawing;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Browser:Form {
 static readonly string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"WindowBrowser","Data");
 static readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=32000000};
 static CoreWebView2Environment engine;
 readonly bool inc;
 readonly string profile;
 WebView2 ui=new WebView2();
 class Tab { public int id; public string url="",title=""; public WebView2 v; public DateTime last; public bool busy; }
 List<Tab> tabs=new List<Tab>();
 Tab current,second;
 int seq,minutes=15,blocked;
 bool overlay,vertical,eco=true,filter=true;
 string[] allowed={};
 Dictionary<int,CoreWebView2DownloadOperation> jobs=new Dictionary<int,CoreWebView2DownloadOperation>();
 string State=>Path.Combine(root,"layout.json");
 void Send(object data){if(!IsDisposed&&ui.CoreWebView2!=null)ui.CoreWebView2.PostWebMessageAsJson(json.Serialize(data));}
 void Sync(){
 Send(new{inc,blocked,id=current?.id,split=second?.id,tabs=tabs.Select(t=>new{t.id,t.title,t.url,t.busy,sleep=t.v==null&&t.url!=""}).ToArray()});
 }
 static bool Web(string s)=>Uri.TryCreate(s,UriKind.Absolute,out var u)&&(u.Scheme=="https"||u.Scheme=="http")&&u.UserInfo=="";
 void Arrange(){
 int x=vertical?185:0,y=90;
 foreach(var t in tabs.Where(t=>t.v!=null)){
 bool on=t==current||t==second;
 t.v.Visible=on&&!overlay&&current?.url!="";
 if(!on)continue;
 int width=(ClientSize.Width-x)/(second==null?1:2);
 t.v.SetBounds(x+(t==second?width:0),y,width,Math.Max(1,ClientSize.Height-y));
 if(t.v.Visible){t.v.BringToFront();t.v.CoreWebView2?.Resume();}
 }}
 void Drop(Tab t){var v=t.v;t.v=null;v?.Dispose();t.busy=false;}
 void Add(string url=""){var t=new Tab{id=++seq,url=url};tabs.Add(t);SelectTab(t);}
 void SelectTab(Tab t){
 if(t==null)return;
 if(current!=null)current.last=DateTime.Now;
 second=null;current=t;overlay=false;
 if(t.url!=""&&t.v==null)Open(t,t.url);
 Arrange();Sync();
 }
 async void Open(Tab t,string url){
 if(!Web(url))return;
 t.url=url;
 if(t.v!=null){t.v.CoreWebView2?.Navigate(url);return;}
 var view=t.v=new WebView2{Visible=false,DefaultBackgroundColor=Color.FromArgb(22,22,25)};
 Controls.Add(view);Arrange();
 try{
 var opt=engine.CreateCoreWebView2ControllerOptions();opt.ProfileName=profile;opt.IsInPrivateModeEnabled=inc;
 await view.EnsureCoreWebView2Async(engine,opt);
 if(view!=t.v)return;
 var c=view.CoreWebView2;
 c.Settings.IsWebMessageEnabled=false;c.Settings.AreHostObjectsAllowed=false;
 c.Settings.IsPasswordAutosaveEnabled=false;c.Settings.IsGeneralAutofillEnabled=false;
 c.Settings.AreBrowserAcceleratorKeysEnabled=false;
 view.KeyDown+=KeysDown;
 c.NewWindowRequested+=(s,e)=>{e.Handled=true;if(e.IsUserInitiated&&Web(e.Uri))BeginInvoke(new Action(()=>Add(e.Uri)));};
 c.NavigationStarting+=(s,e)=>{if(!Web(e.Uri)){e.Cancel=true;return;}t.busy=true;Sync();};
 c.SourceChanged+=(s,e)=>{t.url=c.Source;Sync();};
 c.DocumentTitleChanged+=(s,e)=>{t.title=c.DocumentTitle;Sync();};
 c.NavigationCompleted+=(s,e)=>{t.busy=false;Sync();if(e.IsSuccess&&!inc)Send(new{visit=t.url,title=t.title});};
 c.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
 c.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
 c.WebResourceRequested+=(s,e)=>{
 if(!filter||!Uri.TryCreate(e.Request.Uri,UriKind.Absolute,out var u)||!Uri.TryCreate(t.url,UriKind.Absolute,out var site)||allowed.Contains(site.Host))return;
 if(new[]{"doubleclick.net","google-analytics.com","googlesyndication.com","mc.yandex.ru","connect.facebook.net","googletagmanager.com"}.Any(h=>u.Host==h||u.Host.EndsWith("."+h))){
 e.Response=engine.CreateWebResourceResponse(null,403,"Blocked","");blocked++;}
 };
 c.DownloadStarting+=(s,e)=>{
 var d=e.DownloadOperation;int n=++seq;jobs[n]=d;
 void Report(){Send(new{job=n,file=Path.GetFileName(d.ResultFilePath),got=d.BytesReceived,total=d.TotalBytesToReceive,status=d.State.ToString()});}
 d.BytesReceivedChanged+=(a,b)=>Report();d.StateChanged+=(a,b)=>Report(); Report();
 };
 c.Navigate(t.url);
 }catch(Exception e){if(view==t.v){Drop(t);t.url="";Sync();MessageBox.Show(e.Message);}}
 }
 void KeysDown(object s,KeyEventArgs e){
 if(e.Control&&new[]{Keys.T,Keys.W,Keys.L,Keys.K,Keys.H,Keys.J,Keys.R,Keys.N,Keys.D,Keys.Tab}.Contains(e.KeyCode)){
 e.Handled=e.SuppressKeyPress=true; Send(new{key=e.KeyCode.ToString(),shift=e.Shift});}
 }
 async void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
 if(e.Source!="https://window.invalid/index.html")return;
 try{
 var a=json.Deserialize<string[]>(e.WebMessageAsJson);
 string p=a[1];var t=tabs.Find(z=>z.id.ToString()==p);
 var c=current?.v?.CoreWebView2;
 switch(a[0]){
 case "init":Send(new{start=!inc&&File.Exists(State)?File.ReadAllText(State):"",inc});Add();break;
 case "save":if(!inc){File.WriteAllText(State+".tmp",p);if(File.Exists(State))File.Replace(State+".tmp",State,null);else File.Move(State+".tmp",State);}return;
 case "prefs":minutes=int.Parse(p);vertical=a[2]=="true";eco=a[3]=="true";filter=a[4]=="true";allowed=a[5].ToLower().Split(',').Select(x=>x.Trim()).ToArray();break;
 case "new":Add(Web(p)?p:"");return;
 case "go":if(Web(p)){overlay=false;Open(current,p);}break;
 case "home":Drop(current);current.url=current.title="";second=null;break;
 case "select":SelectTab(t);return;
 case "move":if(t!=null){tabs.Remove(t);tabs.Insert(int.Parse(a[2]),t);}break;
 case "close":if(t!=null){int i=tabs.IndexOf(t);tabs.Remove(t);Drop(t);if(t==second)second=null;if(tabs.Count==0)Add();else if(current==t)SelectTab(tabs[Math.Min(i,tabs.Count-1)]);}break;
 case "split":second=t!=current&&t?.url!=""?t:null;if(second!=null&&second.v==null)Open(second,second.url);overlay=false;break;
 case "overlay":overlay=p=="true";if(overlay)ui.Focus();Arrange();return;
 case "back":if(c?.CanGoBack==true)c.GoBack();else if(current.url!=""){Drop(current);current.url=current.title="";second=null;}break;
 case "forward":if(c?.CanGoForward==true)c.GoForward();break;
 case "refresh":c?.Reload();break;
 case "private":new Browser(true).Show();return;
 case "min":WindowState=FormWindowState.Minimized;return;
 case "max":WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;return;
 case "exit":Close();return;
 case "drag":ReleaseCapture();SendMessage(Handle,161,2,0);return;
 case "shot":if(c!=null){using(var m=new MemoryStream()){await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,m);m.Position=0;using(var b=new Bitmap(m))Clipboard.SetImage(b);}Send(new{shot=true});}return;
 case "read":if(c!=null)Send(new{article=json.Deserialize<string>(await c.ExecuteScriptAsync("(document.querySelector('article,main')||document.body).innerText.slice(0,200000)"))});return;
 case "pip":if(c!=null)await c.ExecuteScriptAsync("document.querySelector('video')?.requestPictureInPicture()");return;
 case "job":var d=jobs[int.Parse(p)];if(d.State==CoreWebView2DownloadState.Completed)System.Diagnostics.Process.Start("explorer.exe","/select,\""+d.ResultFilePath+"\"");else if(d.CanResume)d.Resume();else d.Pause();return;
 case "clear":if(c!=null)await c.Profile.ClearBrowsingDataAsync();return;
 case "stats":Send(new{stats=engine.GetProcessInfos().Select(i=>new{title=i.Kind.ToString(),mb=Memory(i.ProcessId)}).ToArray()});return;
 }
 Arrange();Sync();
 }catch(Exception ex){if(!IsDisposed)Send(new{error=ex.Message});}
 }
 static long Memory(int id){try{using(var p=System.Diagnostics.Process.GetProcessById(id))return p.WorkingSet64/1048576;}catch{return 0;}}
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool ReleaseCapture();
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern IntPtr SendMessage(IntPtr h,int m,int w,int l);
 protected override void WndProc(ref Message m){base.WndProc(ref m);if(m.Msg==132&&WindowState==FormWindowState.Normal){var p=PointToClient(Cursor.Position);if(p.X>Width-12&&p.Y>Height-12)m.Result=(IntPtr)17;}}
 Browser(bool priv=false){
 inc=priv;profile=inc?"guest"+Guid.NewGuid().ToString("N"):"normal";
 Text="window";FormBorderStyle=FormBorderStyle.None;MinimumSize=new Size(850,580);Size=new Size(1220,780);StartPosition=FormStartPosition.CenterScreen;MaximizedBounds=Screen.FromControl(this).WorkingArea;
 BackColor=Color.FromArgb(19,19,22);ui.DefaultBackgroundColor=BackColor;ui.Dock=DockStyle.Fill;Controls.Add(ui);
 Resize+=(s,e)=>Arrange();
 Shown+=async(s,e)=>{
 try{
 Directory.CreateDirectory(root);
 if(engine==null)engine=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"Web"));
 await ui.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"Shell")));
 var host=ui.CoreWebView2;ui.ZoomFactor=1;host.Settings.IsZoomControlEnabled=false;
 host.SetVirtualHostNameToFolderMapping("window.invalid",Path.Combine(Application.StartupPath,"ui"),CoreWebView2HostResourceAccessKind.Deny);
 host.NavigationStarting+=(o,n)=>n.Cancel=n.Uri!="https://window.invalid/index.html";
 host.NewWindowRequested+=(o,n)=>n.Handled=true;
 host.Settings.AreDefaultContextMenusEnabled=false;host.Settings.AreDevToolsEnabled=false;host.Settings.AreBrowserAcceleratorKeysEnabled=false;
 host.WebMessageReceived+=Receive;ui.KeyDown+=KeysDown;
 host.Navigate("https://window.invalid/index.html");
 var timer=new Timer{Interval=15000};
 timer.Tick+=(o,n)=>{foreach(var tab in tabs.Where(z=>z.v?.CoreWebView2!=null&&!z.busy&&!z.v.CoreWebView2.IsDocumentPlayingAudio)){
 if(tab!=current&&tab!=second&&minutes>0&&(DateTime.Now-tab.last).TotalMinutes>=minutes)Drop(tab);
 else if(eco&&tab!=current&&tab!=second)tab.v.CoreWebView2.TrySuspendAsync();
 }Sync();};timer.Start();FormClosed+=(o,n)=>timer.Dispose();
 if(!inc)host.NavigationCompleted+=async(o,n)=>{try{using(var h=new System.Net.Http.HttpClient()){h.DefaultRequestHeaders.UserAgent.ParseAdd("window/0.1.2");var release=json.Deserialize<Dictionary<string,object>>(await h.GetStringAsync("https://api.github.com/repos/feath3red/window/releases/latest"));if(Version.TryParse(release["tag_name"].ToString().TrimStart('v'),out var v)&&v>new Version(0,1,2))Send(new{update=v.ToString()});}}catch{}};
 }catch(Exception ex){MessageBox.Show(ex.Message+"\nMicrosoft Edge WebView2 Runtime required");Close();}
 };
 }
 [STAThread]static void Main(string[] args){Application.EnableVisualStyles();if(args.Length==1&&args[0]=="--setup"){Application.Run(new InstallWindow());return;}var ctx=new ApplicationContext();var main=new Browser();Application.Idle+=(s,e)=>{if(Application.OpenForms.Count==0)ctx.ExitThread();};main.Show();Application.Run(ctx);}
}

class InstallWindow:Form{
 readonly WebView2 view=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=Color.FromArgb(18,19,21)};
 readonly string target=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"WindowBrowser","App");
 bool busy,done;
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool ReleaseCapture();
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern IntPtr SendMessage(IntPtr h,int m,int w,int l);
 public InstallWindow(){
 Text="window setup";ClientSize=new Size(780,490);StartPosition=FormStartPosition.CenterScreen;
 FormBorderStyle=FormBorderStyle.None;BackColor=view.DefaultBackgroundColor;
 using(var shape=new System.Drawing.Drawing2D.GraphicsPath()){
 shape.AddArc(0,0,44,44,180,90);shape.AddArc(736,0,44,44,270,90);shape.AddArc(736,446,44,44,0,90);shape.AddArc(0,446,44,44,90,90);shape.CloseFigure();Region=new Region(shape);}
 Controls.Add(view);FormClosing+=(s,e)=>e.Cancel=busy;
 Shown+=async(s,e)=>{
 try{
 await view.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null,Path.Combine(Application.StartupPath,"cache")));
 var core=view.CoreWebView2;
 core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.AreDevToolsEnabled=false;core.Settings.IsZoomControlEnabled=false;core.Settings.AreBrowserAcceleratorKeysEnabled=false;
 core.SetVirtualHostNameToFolderMapping("setup.invalid",Path.Combine(Application.StartupPath,"ui"),CoreWebView2HostResourceAccessKind.Deny);
 const string page="https://setup.invalid/install.html";
 core.NavigationStarting+=(o,n)=>n.Cancel=n.Uri!=page;
 core.NewWindowRequested+=(o,n)=>n.Handled=true;
 core.WebMessageReceived+=async(o,n)=>{
 if(n.Source!=page)return;
 string command=n.TryGetWebMessageAsString();
 if(command=="drag"){ReleaseCapture();SendMessage(Handle,161,2,0);return;}
 if(busy)return;
 if(command=="exit"){Close();return;}
 if(command=="min"){WindowState=FormWindowState.Minimized;return;}
 if(command=="launch"&&done){try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(Path.Combine(target,"window.exe")){WorkingDirectory=target});Close();}catch{core.PostWebMessageAsString("launchError");}return;}
 if(command!="install"&&command!="shortcut")return;
 busy=true;
 try{
 var report=new Progress<int>(v=>{if(!done&&!IsDisposed)core.PostWebMessageAsString(v.ToString());});
 await Task.Run(()=>Install(report));
 done=true;
 if(command=="shortcut")try{Shortcut();}catch{core.PostWebMessageAsString("noShortcut");return;}
 core.PostWebMessageAsString("done");
 }catch{core.PostWebMessageAsString("error");}finally{busy=false;}
 };
 core.Navigate(page);
 }catch{MessageBox.Show("Setup requires the Microsoft Edge WebView2 Evergreen Runtime. Install it and reopen setup.","window");Close();}
 };
 }
 void Install(IProgress<int> progress){
 var stage=target+"-"+Guid.NewGuid().ToString("N");
 var backup=stage+".old";
 Directory.CreateDirectory(stage);
 try{
 using(var zip=new System.IO.Compression.ZipArchive(File.OpenRead(Path.Combine(Application.StartupPath,"payload.zip")))){
 long size=zip.Entries.Sum(x=>x.Length),bytes=0;
 foreach(var entry in zip.Entries){
 if(entry.Name=="")continue;
 string dest=Path.GetFullPath(Path.Combine(stage,entry.FullName));
 if(!dest.StartsWith(stage+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException();
 Directory.CreateDirectory(Path.GetDirectoryName(dest));
 using(var input=entry.Open())using(var output=File.Create(dest))input.CopyTo(output);
 bytes+=entry.Length;progress.Report((int)(bytes*98/size));
 }}
 if(Directory.Exists(target))Directory.Move(target,backup);
 try{Directory.Move(stage,target);}catch{if(Directory.Exists(backup))Directory.Move(backup,target);throw;}
 // Preserve the previous installation for rollback.
 }finally{if(Directory.Exists(stage))Directory.Delete(stage,true);}
 }
 void Shortcut(){
 var shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
 object Call(object o,string n,System.Reflection.BindingFlags action,params object[] args)=>o.GetType().InvokeMember(n,action,null,o,args);
 var link=Call(shell,"CreateShortcut",System.Reflection.BindingFlags.InvokeMethod,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"window.lnk"));
 Call(link,"TargetPath",System.Reflection.BindingFlags.SetProperty,Path.Combine(target,"window.exe"));
 Call(link,"Save",System.Reflection.BindingFlags.InvokeMethod);
 }
}
