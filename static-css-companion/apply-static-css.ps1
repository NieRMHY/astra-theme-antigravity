param(
  [ValidateSet('apply', 'remove', 'status', 'watch')]
  [string]$Action = 'apply',
  [ValidateSet('orbital', 'survey', 'crt')]
  [string]$Phase = 'orbital',
  [ValidateSet('auto', 'dark', 'light')]
  [string]$Mode = 'auto',
  [ValidateSet('slate-rail', 'amber-glass', 'minimal-teal')]
  [string]$Row = 'slate-rail',
  [switch]$Hidden
)

$ErrorActionPreference = 'Stop'
$scriptPath = Join-Path $PSScriptRoot 'astra-static-css.mjs'

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  throw '未找到 node 命令，请确认已安装 Node.js 22+。'
}

$argsList = @($scriptPath, $Action, '--phase', $Phase, '--mode', $Mode, '--row', $Row)

if ($Hidden -and $Action -eq 'watch') {
  Start-Process -FilePath $node.Source -ArgumentList $argsList -WindowStyle Hidden
  Write-Host "[astra-css] 已在后台静默启动 watch 守护进程 (phase=$Phase, mode=$Mode, row=$Row)。"
  Write-Host "[astra-css] 如需停止: Get-CimInstance Win32_Process | Where-Object { `$_.CommandLine -like '*astra-static-css.mjs*' } | ForEach-Object { Stop-Process -Id `$_.ProcessId }"
} else {
  & $node.Source @argsList
  exit $LASTEXITCODE
}
