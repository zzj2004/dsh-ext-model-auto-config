# 一键将 @dsh-ext/model-auto-config 安装/链接到 DeepSeek Harness desktop profile
$ErrorActionPreference = "Stop"

$PluginDirWin = $PSScriptRoot
$PluginDir = $PSScriptRoot -replace "\\", "/"
$ProfileDir = Join-Path $env:USERPROFILE ".dsh\profiles\desktop"
$PkgJsonPath = Join-Path $ProfileDir "package.json"
$PkgName = "@dsh-ext/model-auto-config"

if (-not (Test-Path $PkgJsonPath)) {
  throw "未找到 DeepSeek Harness profile: $PkgJsonPath"
}

if (-not (Test-Path (Join-Path $PluginDirWin "node_modules\yaml"))) {
  Write-Host "0. 安装插件依赖 (yaml) ..."
  Push-Location $PluginDirWin
  try {
    npm install
  } finally {
    Pop-Location
  }
}

Write-Host "1. 备份 $PkgJsonPath ..."
Copy-Item $PkgJsonPath "$PkgJsonPath.bak" -Force

Write-Host "2. 注册插件依赖与 bundle 到 package.json ..."
$pkg = Get-Content $PkgJsonPath -Raw -Encoding UTF8 | ConvertFrom-Json

if (-not $pkg.dependencies) {
  $pkg | Add-Member -MemberType NoteProperty -Name "dependencies" -Value ([pscustomobject]@{})
}
$pkg.dependencies | Add-Member -MemberType NoteProperty -Name $PkgName -Value "link:$PluginDir" -Force

$bundles = [System.Collections.Generic.List[string]]::new()
foreach ($b in $pkg.dsh.profile.bundles) {
  $bundles.Add([string]$b)
}
if (-not $bundles.Contains($PkgName)) {
  $bundles.Add($PkgName)
}
$pkg.dsh.profile.bundles = $bundles.ToArray()

$jsonText = $pkg | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($PkgJsonPath, $jsonText + "`n", [System.Text.UTF8Encoding]::new($false))

Write-Host "3. 在 profile 目录创建符号链接 / 刷新工作区 ..."
$PnpmExe = Join-Path $env:USERPROFILE ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.cjs"
$NodeExe = Join-Path $env:USERPROFILE ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"

Push-Location $ProfileDir
try {
  if ((Test-Path $PnpmExe) -and (Test-Path $NodeExe)) {
    & $NodeExe $PnpmExe install --offline --prefer-offline
  } else {
    pnpm install
  }
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "✅ 插件 $PkgName 已成功安装到 DeepSeek Harness！" -ForegroundColor Green
Write-Host "请重启 DeepSeek Harness 桌面端生效。"
Write-Host "生效后你可以："
Write-Host "  1) 打开 DeepSeek Harness「设置 -> 模型」，点击「最强模型获取设置」原生按钮（零后台端口、实时热生效）"
Write-Host "  2) 直接在聊天框说：'把 aliyun 的模型自动同步成最强配置'"
