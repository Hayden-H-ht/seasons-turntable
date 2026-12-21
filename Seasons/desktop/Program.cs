using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Diagnostics;

namespace SeasonsPlayer;

internal sealed class PlayerWindow : Form
{
    private readonly WebView2 view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(7,9,13) };
    private bool fullScreen;
    private Rectangle previous;
    private FormWindowState previousMode;

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr handle, int key, ref int value, int size);

    [STAThread]
    public static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new PlayerWindow());
    }
    public PlayerWindow()
    {
        Text = "四季转盘";
        Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = view.DefaultBackgroundColor;
        var area = Screen.PrimaryScreen!.WorkingArea;
        var factor = DeviceDpi/96d;
        ClientSize = new Size(Math.Min((int)(1160*factor), (int)(area.Width*.89)),
                              Math.Min((int)(780*factor), (int)(area.Height*.86)));
        MinimumSize = new Size((int)(334*factor), (int)(405*factor));
        Controls.Add(view);
        Shown += (_, _) => Start();
    }
    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        int dark = 1, color = 0x0d0907;
        DwmSetWindowAttribute(Handle, 20, ref dark, 4);
        DwmSetWindowAttribute(Handle, 35, ref color, 4);
    }
    private async void Start()
    {
        try
        {
            using var page = Assembly.GetExecutingAssembly().GetManifestResourceStream("Player.html")!;
            using var reader = new StreamReader(page);
            var html = reader.ReadToEnd().Replace("<body data-season=", "<body data-desktop=\"true\" data-season=");
            string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SeasonsPlayer", "WebView");
            var env = await CoreWebView2Environment.CreateAsync(null, data);
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            var core = view.CoreWebView2;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            // 这是应用内部的地址，所有资源由内存响应，页面不依赖服务器或磁盘路径。
            const string home = "https://seasons-player.invalid/";
            byte[] document = System.Text.Encoding.UTF8.GetBytes(html);
            core.AddWebResourceRequestedFilter(home+"*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, e) =>
            {
                e.Response = e.Request.Uri == home
                    ? env.CreateWebResourceResponse(new MemoryStream(document, false),200,"OK",
                        "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store")
                    : env.CreateWebResourceResponse(null,204,"No Content","");
            };
            core.NavigationStarting += (_, e) => { e.Cancel = e.Uri != home; };
            core.NewWindowRequested += (_, e) => { e.Handled = true; };
            core.WebMessageReceived += (_, e) =>
            {
                if (e.Source != home) return;
                var message=e.TryGetWebMessageAsString();
                if(message.StartsWith("provider|",StringComparison.Ordinal))
                {
                    var url=message[9..];
                    var allowed=new[]{"https://music.163.com/","https://www.kugou.com/","https://y.qq.com/","https://www.qishui.com/","https://music.apple.com/"};
                    if(allowed.Any(url.StartsWith))
                        Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
                    return;
                }
                switch (message)
                {
                    case "pin":
                        TopMost = !TopMost;
                        core.PostWebMessageAsString(TopMost ? "pinned" : "unpinned");
                        break;
                    case "fullscreen":
                        ToggleFullScreen();
                        break;
                }
            };
            core.DocumentTitleChanged += (_, _) => { if (core.DocumentTitle.Length > 0) Text = core.DocumentTitle; };
            view.KeyDown += (_, e) =>
            {
                if (e.KeyCode != Keys.F11) return;
                e.Handled = true;
                ToggleFullScreen();
            };
            core.Navigate(home);
        }
        catch (Exception e)
        {
            if (IsDisposed) return;
            MessageBox.Show(this,"播放器窗口无法启动，可以直接用浏览器打开「四季转盘-播放器.html」。\n\n"+e.Message,
                "四季转盘",MessageBoxButtons.OK,MessageBoxIcon.Information);
            Close();
        }
    }
    private void ToggleFullScreen()
    {
        if (!fullScreen)
        {
            var bounds = Screen.FromControl(this).Bounds;
            previousMode = WindowState;
            previous = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = previous;
            WindowState = previousMode;
        }
        fullScreen = !fullScreen;
        view.CoreWebView2.PostWebMessageAsString(fullScreen ? "fullscreen" : "normal");
    }
}
