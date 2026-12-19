# 木花会客屋 · 一键发布（Windows 本地构建 → Linux 服务器）
#
# 用法：
#   .\deploy\publish.ps1 -Server root@1.2.3.4
#   .\deploy\publish.ps1 -Server ubuntu@muhua.example.com -Port 2222 -TargetPath /var/www/muhua-meet
#   .\deploy\publish.ps1 -Server root@1.2.3.4 -SkipBuild      # 只上传现有 dist/
#
# 前置：Windows 自带 OpenSSH 客户端（ssh/scp）、本机已能用密钥免密登录服务器、
#       服务器已装 nginx，且执行用户有 sudo 权限。

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Server,                       # user@host

    [string]$TargetPath = '/var/www/muhua-meet',
    [int]$Port = 22,
    [string]$WebUser = 'www-data',         # CentOS/RHEL 系改成 nginx
    [string]$NginxService = 'nginx',
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# ---- 参数校验：绝不对未知路径执行 rm -rf ----
if ($TargetPath -eq '/' -or $TargetPath -notmatch '^/[A-Za-z0-9._/-]+$' -or $TargetPath.Contains('..')) {
    throw "TargetPath 不安全：'$TargetPath'（必须是 / 开头的普通绝对路径，且不能是 /）"
}
if ($Server -notmatch '^[A-Za-z0-9._-]+@[A-Za-z0-9._:-]+$') {
    throw "Server 格式应为 user@host，收到：'$Server'"
}
foreach ($cmd in 'ssh', 'scp', 'tar', 'npm') {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        throw "本机找不到命令：$cmd（Windows 自带 OpenSSH 客户端需要启用）"
    }
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$distDir = Join-Path $repoRoot 'dist'
$archive = Join-Path ([System.IO.Path]::GetTempPath()) 'muhua-meet-dist.tar.gz'
$remoteArchive = '/tmp/muhua-meet-dist.tar.gz'

# ---- 1. 构建 ----
if (-not $SkipBuild) {
    Write-Host '==> npm run build' -ForegroundColor Cyan
    Push-Location $repoRoot
    try {
        npm run build
        if ($LASTEXITCODE -ne 0) { throw "npm run build 失败（exit $LASTEXITCODE）" }
    }
    finally { Pop-Location }
}

if (-not (Test-Path (Join-Path $distDir 'index.html'))) {
    throw "找不到 dist/index.html，构建没有产出？目录：$distDir"
}
$fileCount = (Get-ChildItem -Recurse -File $distDir | Measure-Object).Count
Write-Host "==> dist/ 共 $fileCount 个文件" -ForegroundColor Cyan

# ---- 2. 打包（保留相对路径，字体、assets 都在内）----
Write-Host '==> 打包 dist/' -ForegroundColor Cyan
if (Test-Path $archive) { Remove-Item $archive -Force }
tar -czf $archive -C $distDir .
if ($LASTEXITCODE -ne 0) { throw "tar 打包失败（exit $LASTEXITCODE）" }
$sizeMb = [math]::Round((Get-Item $archive).Length / 1MB, 2)

# ---- 3. 上传 ----
Write-Host "==> scp → ${Server}:$remoteArchive（${sizeMb} MB，端口 $Port）" -ForegroundColor Cyan
scp -P $Port $archive "${Server}:$remoteArchive"
if ($LASTEXITCODE -ne 0) { throw "scp 上传失败（exit $LASTEXITCODE），检查网络、端口、密钥" }

# ---- 4. 远端解包 + 权限 + nginx 校验 + reload ----
$remoteCmd = @(
    'set -e'
    "sudo mkdir -p '$TargetPath'"
    "sudo find '$TargetPath' -mindepth 1 -maxdepth 1 -exec rm -rf {} +"
    "sudo tar -xzf '$remoteArchive' -C '$TargetPath'"
    "sudo find '$TargetPath' -type d -exec chmod 755 {} +"
    "sudo find '$TargetPath' -type f -exec chmod 644 {} +"
    "sudo chown -R '$WebUser': '$TargetPath'"
    "rm -f '$remoteArchive'"
    'sudo nginx -t'
    "sudo systemctl reload '$NginxService'"
) -join ' && '

Write-Host "==> 远端部署到 $TargetPath 并 reload nginx" -ForegroundColor Cyan
ssh -p $Port $Server $remoteCmd
if ($LASTEXITCODE -ne 0) {
    throw "远端部署失败（exit $LASTEXITCODE）—— 上面的输出里有 nginx -t 的报错"
}

Remove-Item $archive -Force -ErrorAction SilentlyContinue
Write-Host "==> 完成。打开 http://$($Server.Split('@')[-1]) 看看" -ForegroundColor Green
