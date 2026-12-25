param(
  [ValidateSet('apply', 'remove', 'status', 'watch', 'stop')]
  [string]$Action = 'apply',
  [ValidateSet('orbital', 'survey', 'crt')]
  [string]$Phase = 'orbital',
  [ValidateSet('auto', 'dark', 'light')]
  [string]$Mode = 'auto',
  [ValidateSet('auto', 'normal', 'strong')]
  [string]$Contrast = 'auto',
  [ValidateSet('slate-rail', 'amber-glass', 'minimal-teal')]
  [string]$Row = 'slate-rail',
  [switch]$Hidden,
  [switch]$InstallAutoStart,
  [switch]$UninstallAutoStart
)

$ErrorActionPreference = 'Stop'
$scriptPath = Join-Path $PSScriptRoot 'astra-static-css.mjs'
$startupDir = [Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startupDir 'AdAstraStaticCss.lnk'

function Stop-ExistingWatcher {
  $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like '*astra-static-css.mjs*watch*'
  }
  foreach ($p in $procs) {
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  }
}

if ($UninstallAutoStart) {
  if (Test-Path $shortcutPath) {
    Remove-Item -Force $shortcutPath
    Write-Host "[astra-css] 已移除开机自启快捷方式: $shortcutPath"
  } else {
    Write-Host "[astra-css] 未找到开机自启快捷方式。"
  }
  Stop-ExistingWatcher
  Write-Host "[astra-css] 已停止后台 watch 进程。"
  exit 0
}

if ($Action -eq 'stop') {
  Stop-ExistingWatcher
  Write-Host "[astra-css] 已停止后台 watch 进程。"
  exit 0
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  throw '未找到 node 命令，请确认已安装 Node.js 22+。'
}

if ($InstallAutoStart) {
  $wsh = New-Object -ComObject WScript.Shell
  $lnk = $wsh.CreateShortcut($shortcutPath)
  $lnk.TargetPath = 'powershell.exe'
  $lnk.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Action watch -Phase $Phase -Mode $Mode -Contrast $Contrast -Row $Row -Hidden"
  $lnk.WorkingDirectory = $PSScriptRoot
  $lnk.WindowStyle = 7
  $lnk.Description = 'Ad Astra Static CSS Companion Watcher (Zero-ASAR)'
  $lnk.Save()
  Write-Host "[astra-css] 已注册开机静默自启: $shortcutPath"
  $Action = 'watch'
  $Hidden = $true
}

$argsList = @($scriptPath, $Action, '--phase', $Phase, '--mode', $Mode, '--contrast', $Contrast, '--row', $Row)

if ($Hidden -and $Action -eq 'watch') {
  Stop-ExistingWatcher
  Start-Process -FilePath $node.Source -ArgumentList $argsList -WindowStyle Hidden
  Write-Host "[astra-css] 已在后台静默启动 watch 守护进程 (phase=$Phase, mode=$Mode, contrast=$Contrast, row=$Row)。"
  Write-Host "[astra-css] 所有已开 / 新开 / SSH / 重载窗口均会自动生效。停止命令: .\apply-static-css.ps1 -Action stop"
} else {
  & $node.Source @argsList
  exit $LASTEXITCODE
}
