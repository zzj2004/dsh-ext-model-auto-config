# 从 DeepSeek Harness desktop profile 卸载 @dsh-ext/model-auto-config 插件
$ErrorActionPreference = "Stop"

$ProfileDir = Join-Path $env:USERPROFILE ".dsh\profiles\desktop"
$PkgJsonPath = Join-Path $ProfileDir "package.json"
$PkgName = "@dsh-ext/model-auto-config"

if (-not (Test-Path $PkgJsonPath)) {
  throw "未找到 DeepSeek Harness profile: $PkgJsonPath"
}

Copy-Item $PkgJsonPath "$PkgJsonPath.bak" -Force
$pkg = Get-Content $PkgJsonPath -Raw -Encoding UTF8 | ConvertFrom-Json

if ($pkg.dependencies -and ($pkg.dependencies.PSObject.Properties.Name -contains $PkgName)) {
  $pkg.dependencies.PSObject.Properties.Remove($PkgName)
}
if ($pkg.dsh -and $pkg.dsh.profile -and $pkg.dsh.profile.bundles) {
  $pkg.dsh.profile.bundles = @($pkg.dsh.profile.bundles | Where-Object { $_ -ne $PkgName })
}

$jsonText = $pkg | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($PkgJsonPath, $jsonText + "`n", [System.Text.UTF8Encoding]::new($false))
Write-Host "✅ 已从 $PkgJsonPath 移除 $PkgName，重启 DeepSeek Harness 生效。" -ForegroundColor Green
