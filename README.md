# 四季转盘

一个可离线运行的四季转盘和音乐播放器。两只毛茸茸的小猫会在春、夏、秋、冬之间散步、互动、追逐指针，也可以通过鼠标轻抚、抱起、喂鱼和玩毛线球。

## 在线打开\r\n\n[打开 GitHub Pages](https://hayden-h-ht.github.io/seasons-turntable/)\r\n\r\n## 直接使用

- `index.html` 是播放器页面，支持播放、暂停、拖动进度、音量、倍速、随机播放和循环模式
- `四季转盘.html` 是完整四季互动页面
- `四季转盘-跳跃慢放.html` 用来查看猫咪跳跃动作
- `四季转盘-播放器.exe` 是 Windows 独立播放器

网页文件自带模型、着色器和四季器乐曲，可以直接用 Chrome 或 Edge 打开。播放器支持拖入 MP3、WAV、M4A、FLAC、AAC、OGG 和 OPUS 文件，音频只在本机播放。

## 音乐平台

播放器内提供网易云音乐、酷狗音乐、QQ 音乐、汽水音乐和 Apple Music 的官方入口。每个平台都有首页、推荐或歌单入口。平台账号、版权、会员和 DRM 由对应官方页面或客户端处理。

## Windows 版本

Windows 版本使用 WebView2。程序本身包含 .NET 运行时，系统需要安装 WebView2 Runtime 才能启动窗口。

## 从源码构建

```powershell
node Seasons/web/build.cjs
node Seasons/web/test.cjs
dotnet publish Seasons/desktop/SeasonsPlayer.csproj -c Release -o Seasons/build/player-app
```

所有动画和测试逻辑都在 `Seasons/web` 中。`Seasons/build/jump-audit.cjs` 可以额外检查跳跃路径和指针接触范围。

## 许可

本仓库只包含本项目的原创代码、程序生成的器乐音频和模型资源。第三方音乐服务通过官方页面访问，仓库不包含第三方歌曲文件。

