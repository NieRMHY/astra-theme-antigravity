param(
  [ValidateSet('install', 'verify', 'uninstall')]
  [string]$Action = 'install'
)

$ErrorActionPreference = 'Stop'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  throw '未找到 node 命令，请确认已安装 Node.js 22+。'
}

# Clean up any legacy manual watch daemon & Startup shortcut before installing native plugin
if ($Action -eq 'install' -or $Action -eq 'uninstall') {
  $startupLnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'AdAstraStaticCss.lnk'
  if (Test-Path $startupLnk) {
    Remove-Item -Force $startupLnk
    Write-Host "[ad-astra-static] 已清理旧版开机自启快捷方式: $startupLnk"
  }
  $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like '*astra-static-css.mjs*watch*'
  }
  foreach ($p in $procs) {
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
    Write-Host "[ad-astra-static] 已停止旧版手动 watch 进程 (PID $($p.ProcessId))"
  }
}

& $node.Source (Join-Path $PSScriptRoot 'install-plugin.mjs') $Action
exit $LASTEXITCODE
