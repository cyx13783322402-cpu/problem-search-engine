param(
    [ValidateSet('start', 'test', 'check')]
    [string]$Mode = 'start'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$RootDir = Split-Path -Parent $PSScriptRoot
$RuntimeBase = Join-Path $RootDir '.runtime'
$PortableNodeDir = Join-Path $RuntimeBase 'node'
$PortableNodeExe = Join-Path $PortableNodeDir 'node.exe'
$TempRuntimeDir = Join-Path $RuntimeBase 'tmp'

function Write-Info([string]$Msg) {
    Write-Host $Msg -ForegroundColor Cyan
}

function Write-Ok([string]$Msg) {
    Write-Host $Msg -ForegroundColor Green
}

function Write-Warn([string]$Msg) {
    Write-Host $Msg -ForegroundColor Yellow
}

function Write-Err([string]$Msg) {
    Write-Host $Msg -ForegroundColor Red
}

$LauncherScript = Join-Path $RootDir 'scripts\launcher.mjs'

function Test-NodeRuntime([string]$NodeExe) {
    if (-not $NodeExe -or -not (Test-Path $NodeExe) -or -not (Test-Path $LauncherScript)) {
        return $null
    }
    try {
        $verOut = & $NodeExe --no-warnings $LauncherScript probe 2>$null
        if ($LASTEXITCODE -eq 0 -and $verOut) {
            return ($verOut | Select-Object -First 1).ToString().Trim()
        }
    } catch {
        return $null
    }
    return $null
}

function Get-NodeArch {
    if ($env:PROCESSOR_ARCHITECTURE -match 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -match 'ARM64') {
        return 'win-arm64'
    }
    return 'win-x64'
}

function Install-PortableNode {
    $arch = Get-NodeArch
    $fallbackVer = 'v24.22.3'
    $mirrors = @(
        'https://npmmirror.com/mirrors/node',
        'https://mirrors.tuna.tsinghua.edu.cn/nodejs-release',
        'https://nodejs.org/dist'
    )

    Write-Warn "[自检] 未找到可用的 Node.js >= 22.18.0（含 node:sqlite 支持）。"
    Write-Info "[自动补齐] 正在从镜像源自动下载便携版 Node.js 24 LTS ($arch) 到 .runtime\node ..."
    Write-Info "提示：绿色便携安装无需管理员权限，也不修改系统环境变量。"

    New-Item -ItemType Directory -Force -Path $TempRuntimeDir | Out-Null
    $zipFile = Join-Path $TempRuntimeDir 'node.zip'
    $extractDir = Join-Path $TempRuntimeDir 'extracted'

    foreach ($mirror in $mirrors) {
        $targetVer = $fallbackVer
        try {
            Write-Info "-> 正在查询版本目录: $mirror/index.json"
            $indexRes = Invoke-WebRequest -Uri "$mirror/index.json" -UseBasicParsing -TimeoutSec 10
            $jsonArr = $indexRes.Content | ConvertFrom-Json
            $ltsItem = $jsonArr | Where-Object { $_.version -like 'v24.*' -and $_.lts } | Select-Object -First 1
            if ($ltsItem -and $ltsItem.version) {
                $targetVer = [string]$ltsItem.version
            }
        } catch {
            Write-Warn "   索引查询失败，回退使用默认稳定版本 $fallbackVer"
        }

        $zipUrl = "$mirror/$targetVer/node-$targetVer-$arch.zip"
        try {
            Write-Info "-> 正在下载: $zipUrl"
            if (Test-Path $zipFile) { Remove-Item $zipFile -Force -ErrorAction SilentlyContinue }
            $curlCmd = Get-Command curl.exe -ErrorAction SilentlyContinue
            if ($curlCmd) {
                & $curlCmd.Source -fL --connect-timeout 10 --max-time 120 --speed-limit 10240 --speed-time 15 -o $zipFile $zipUrl
                if ($LASTEXITCODE -ne 0) {
                    throw "curl 下载失败 (退出码 $LASTEXITCODE)"
                }
            } else {
                Invoke-WebRequest -Uri $zipUrl -OutFile $zipFile -UseBasicParsing -TimeoutSec 120
            }

            $zipLen = (Get-Item $zipFile).Length
            if ($zipLen -lt 10MB) {
                throw "下载文件体积异常 ($zipLen bytes)，可能不完整"
            }

            Write-Info "-> 下载完成 ($([math]::Round($zipLen / 1MB, 2)) MB)，正在解压..."
            if (Test-Path $extractDir) { Remove-Item $extractDir -Recurse -Force -ErrorAction SilentlyContinue }
            Expand-Archive -Path $zipFile -DestinationPath $extractDir -Force

            $innerDir = Join-Path $extractDir "node-$targetVer-$arch"
            if (-not (Test-Path (Join-Path $innerDir 'node.exe'))) {
                $candidate = Get-ChildItem -Path $extractDir -Directory | Select-Object -First 1
                if ($candidate -and (Test-Path (Join-Path $candidate.FullName 'node.exe'))) {
                    $innerDir = $candidate.FullName
                } else {
                    throw "解压目录中未找到 node.exe"
                }
            }

            if (Test-Path $PortableNodeDir) {
                Remove-Item $PortableNodeDir -Recurse -Force -ErrorAction SilentlyContinue
            }
            New-Item -ItemType Directory -Force -Path $RuntimeBase | Out-Null
            Move-Item -Path $innerDir -Destination $PortableNodeDir -Force
            Remove-Item $TempRuntimeDir -Recurse -Force -ErrorAction SilentlyContinue

            $installedVer = Test-NodeRuntime $PortableNodeExe
            if ($installedVer) {
                Write-Ok "[自动补齐] 便携 Node.js v$installedVer 安装并验证通过！"
                return $PortableNodeExe
            }
            throw "便携 Node.js 校验未通过"
        } catch {
            Write-Warn "   当前镜像失败 ($($_.Exception.Message))，尝试下一个镜像..."
        }
    }

    Remove-Item $TempRuntimeDir -Recurse -Force -ErrorAction SilentlyContinue
    Write-Err '============================================================'
    Write-Err '[错误] 自动下载便携版 Node.js 失败（可能处于完全断网环境或网络受限）。'
    Write-Err '手动补齐方法：'
    Write-Err "1. 在有网络的电脑访问 https://nodejs.org/ 或 https://npmmirror.com/mirrors/node/$fallbackVer/"
    Write-Err "2. 下载 node-$fallbackVer-$arch.zip 并安装，或将其中的文件夹内容解压放到："
    Write-Err "   $PortableNodeDir\node.exe"
    Write-Err '3. 然后重新双击 start_offline.bat 即可离线使用。'
    Write-Err '============================================================'
    return $null
}

Write-Host '============================================================'
Write-Host '开卷考试公式辅助工具 · 启动前环境自检'
Write-Host '============================================================'

# 1. 核心文件完整性自检
$requiredFiles = @(
    'app\src\server.ts',
    'content\seeds\laser_course_pack.v1.json',
    'app\public\vendor\katex\katex.min.js',
    'app\public\vendor\katex\katex.min.css',
    'scripts\launcher.mjs'
)
$missingFiles = @()
foreach ($rel in $requiredFiles) {
    if (-not (Test-Path (Join-Path $RootDir $rel))) {
        $missingFiles += $rel
    }
}
if ($missingFiles.Count -gt 0) {
    Write-Err '[错误] 检测到关键程序或离线资源文件缺失：'
    foreach ($mf in $missingFiles) {
        Write-Err "  - $mf"
    }
    Write-Err '请先将 ZIP 压缩包完整解压到普通文件夹后再双击运行，不要在压缩软件内直接双击！'
    exit 1
}
Write-Ok '[自检 1/3] 核心代码、111 条公式库与本地 KaTeX 资源完整。'

# 2. Node.js >= 22.18.0（含 node:sqlite）自检与自动补齐
$ResolvedNode = $null
$PortableVer = Test-NodeRuntime $PortableNodeExe
if ($PortableVer) {
    $ResolvedNode = $PortableNodeExe
    Write-Ok "[自检 2/3] 命中内置便携 Node.js v$PortableVer ($PortableNodeExe)"
} else {
    $sysCmd = Get-Command node -ErrorAction SilentlyContinue
    if ($sysCmd -and $sysCmd.Source) {
        $sysVer = Test-NodeRuntime $sysCmd.Source
        if ($sysVer) {
            $ResolvedNode = $sysCmd.Source
            Write-Ok "[自检 2/3] 命中系统 Node.js v$sysVer ($($sysCmd.Source))"
        } else {
            $rawSysVer = (& $sysCmd.Source -v 2>$null)
            Write-Warn "[自检 2/3] 检测到系统 Node.js ($rawSysVer) 低于 22.18.0 或不支持 node:sqlite，将自动下载独立便携版，不会修改您的系统环境。"
            $ResolvedNode = Install-PortableNode
        }
    } else {
        Write-Warn '[自检 2/3] 系统未安装 Node.js，准备自动下载独立便携版 Node.js 24 LTS...'
        $ResolvedNode = Install-PortableNode
    }
}

if (-not $ResolvedNode) {
    exit 1
}

# 3. 本地数据库、端口及可选 Ollama 组件检查
$dbPath = Join-Path $RootDir 'runtime_data\formulas.sqlite'
if (Test-Path $dbPath) {
    Write-Ok '[自检 3/3] 已检测到本地 SQLite 数据库 (runtime_data\formulas.sqlite)。'
} else {
    Write-Info '[自检 3/3] 首次启动将自动从 111 条课程种子包初始化本地数据库。'
}

try {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 43120)
    $listener.Start()
    $listener.Stop()
    Write-Ok '         默认端口 127.0.0.1:43120 可用。'
} catch {
    Write-Warn '         默认端口 43120 已被占用，启动后将自动顺延至 43121~43130。'
}

try {
    $ollamaRes = Invoke-WebRequest -Uri 'http://127.0.0.1:11434/api/tags' -UseBasicParsing -TimeoutSec 1
    $ollamaJson = $ollamaRes.Content | ConvertFrom-Json
    $modelCount = if ($ollamaJson.models) { $ollamaJson.models.Count } else { 0 }
    Write-Ok "         [可选] 检测到本地 Ollama 服务运行中（已安装模型 $modelCount 个）。"
} catch {
    Write-Info '         [可选] 未检测到 Ollama，简答题将自动使用内置极速离线模板，不影响任何正常功能。'
}

if ($Mode -eq 'check') {
    Write-Host '============================================================'
    Write-Ok '[环境自检完成] 当前计算机已具备完整运行条件！'
    Write-Info '现在可以直接双击 start_offline.bat 启动网页工作台，或双击 run_self_test.bat 运行自检。'
    Write-Host '============================================================'
    exit 0
}

$launcherPath = Join-Path $RootDir 'scripts\launcher.mjs'
& $ResolvedNode $launcherPath $Mode
exit $LASTEXITCODE
