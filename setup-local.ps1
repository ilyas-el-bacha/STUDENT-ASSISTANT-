<#
.SYNOPSIS
  Automated local setup and launcher for AI Study Assistant on Windows PowerShell.
.USAGE
  powershell -ExecutionPolicy Bypass -File .\setup-local.ps1
#>

$ErrorActionPreference = "Stop"

function Write-Step($msg) {
  Write-Host ""
  Write-Host "==> $msg" -ForegroundColor Cyan
}

function Write-Ok($msg) {
  Write-Host "    [OK] $msg" -ForegroundColor Green
}

function Write-Warn($msg) {
  Write-Host "    [WARN] $msg" -ForegroundColor Yellow
}

function Write-Err($msg) {
  Write-Host "    [ERROR] $msg" -ForegroundColor Red
}

function Strip-EnvValue([string]$raw) {
  if ($null -eq $raw) { return "" }
  $val = $raw.Trim().Trim([char]0xFEFF)
  if (($val.StartsWith('"') -and $val.EndsWith('"') -and $val.Length -ge 2) -or
      ($val.StartsWith("'") -and $val.EndsWith("'") -and $val.Length -ge 2)) {
    $val = $val.Substring(1, $val.Length - 2).Trim()
  }
  return $val
}

function Test-PlaceholderKey([string]$key) {
  if ([string]::IsNullOrWhiteSpace($key)) { return $true }
  $lower = $key.ToLowerInvariant()
  $patterns = @(
    "my_gemini_api_key",
    "your_gemini_api_key",
    "your_api_key",
    "paste_your",
    "replace_with",
    "insert_your",
    "changeme",
    "example"
  )
  foreach ($p in $patterns) {
    if ($lower.Contains($p)) { return $true }
  }
  return $false
}

function Read-SecureApiKey([string]$promptText) {
  $secure = Read-Host -Prompt $promptText -AsSecureString
  $bstr = [IntPtr]::Zero
  try {
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    return (Strip-EnvValue $plain)
  } finally {
    if ($bstr -ne [IntPtr]::Zero) {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
  }
}

function Get-EnvMap([string]$filePath) {
  $map = @{}
  if (-not (Test-Path $filePath)) { return $map }
  $lines = [System.IO.File]::ReadAllLines($filePath, [System.Text.UTF8Encoding]::new($false))
  foreach ($line in $lines) {
    $trimmed = $line.Trim().Trim([char]0xFEFF)
    if ([string]::IsNullOrWhiteSpace($trimmed) -or $trimmed.StartsWith("#")) { continue }
    $idx = $trimmed.IndexOf("=")
    if ($idx -gt 0) {
      $k = $trimmed.Substring(0, $idx).Trim()
      $v = Strip-EnvValue ($trimmed.Substring($idx + 1))
      $map[$k] = $v
    }
  }
  return $map
}

function Set-EnvVariables([string]$filePath, [hashtable]$updates) {
  $utf8NoBom = [System.Text.UTF8Encoding]::new($false)
  $lines = New-Object System.Collections.Generic.List[string]
  if (Test-Path $filePath) {
    foreach ($existing in [System.IO.File]::ReadAllLines($filePath, $utf8NoBom)) {
      $lines.Add($existing.TrimStart([char]0xFEFF))
    }
  }

  foreach ($key in $updates.Keys) {
    $value = $updates[$key]
    $newLine = "$key=`"$value`""
    $found = $false
    for ($i = 0; $i -lt $lines.Count; $i++) {
      $trimmed = $lines[$i].Trim()
      if (-not $trimmed.StartsWith("#") -and $trimmed -match "^$([regex]::Escape($key))\s*=") {
        $lines[$i] = $newLine
        $found = $true
        break
      }
    }
    if (-not $found) {
      $lines.Add($newLine)
    }
  }

  [System.IO.File]::WriteAllLines($filePath, $lines.ToArray(), $utf8NoBom)
}

function Test-GeminiKeyLive([string]$projectDir) {
  $scriptPath = Join-Path $projectDir "scripts\check-gemini.mjs"
  if (-not (Test-Path $scriptPath)) {
    return @{ ExitCode = 7; Line = "PROBE_RESULT:MISSING_SCRIPT" }
  }
  Push-Location $projectDir
  try {
    $output = & node $scriptPath 2>&1
    $code = $LASTEXITCODE
    $line = ($output | Where-Object { $_ -match "^PROBE_RESULT:" } | Select-Object -Last 1)
    return @{ ExitCode = $code; Line = [string]$line }
  } finally {
    Pop-Location
  }
}

# 1. Locate project root
$ProjectDir = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($ProjectDir)) {
  $ProjectDir = (Get-Location).Path
}
Set-Location $ProjectDir

Write-Host ""
Write-Host "=================================================" -ForegroundColor Magenta
Write-Host "  AI Study Assistant - Windows Local Setup" -ForegroundColor White
Write-Host "=================================================" -ForegroundColor Magenta

if (-not (Test-Path (Join-Path $ProjectDir "package.json"))) {
  Write-Err "Could not find package.json in $ProjectDir."
  Write-Host "    Make sure you run this script from the project root folder."
  exit 1
}

# 2. Check Node.js and npm.cmd
Write-Step "Checking Node.js and npm.cmd"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Err "Node.js is not installed or not in your PATH."
  Write-Host "    Download and install Node.js LTS (v20+) from https://nodejs.org"
  Write-Host "    Then close and reopen VS Code, and run this script again."
  exit 1
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
  Write-Err "npm.cmd was not found. Please reinstall Node.js LTS from https://nodejs.org"
  exit 1
}
$nodeVersion = & node -v
Write-Ok "Node.js $nodeVersion and npm.cmd detected."

# 3. Ensure .env is protected by .gitignore
Write-Step "Checking .gitignore protection"
$gitignorePath = Join-Path $ProjectDir ".gitignore"
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
if (-not (Test-Path $gitignorePath)) {
  [System.IO.File]::WriteAllLines($gitignorePath, @("node_modules/", "dist/", ".env", ".env.local", "!.env.example"), $utf8NoBom)
  Write-Ok "Created .gitignore to keep .env out of GitHub."
} else {
  $giContent = [System.IO.File]::ReadAllText($gitignorePath, $utf8NoBom)
  if ($giContent -notmatch "(?m)^\s*\.env\*?\s*$") {
    $giLines = New-Object System.Collections.Generic.List[string]
    $giLines.AddRange([System.IO.File]::ReadAllLines($gitignorePath, $utf8NoBom))
    $giLines.Add(".env")
    $giLines.Add(".env.local")
    [System.IO.File]::WriteAllLines($gitignorePath, $giLines.ToArray(), $utf8NoBom)
    Write-Ok "Added .env and .env.local to .gitignore."
  } else {
    Write-Ok ".gitignore already protects your .env files."
  }
}

# 4. Create or update .env without overwriting an existing valid key
Write-Step "Configuring .env environment variables"
$envPath = Join-Path $ProjectDir ".env"
$envExamplePath = Join-Path $ProjectDir ".env.example"

if (-not (Test-Path $envPath)) {
  if (Test-Path $envExamplePath) {
    Copy-Item -Path $envExamplePath -Destination $envPath -Force
    Write-Ok "Created .env from .env.example."
  } else {
    [System.IO.File]::WriteAllLines($envPath, @(
      'GEMINI_API_KEY=""',
      'GEMINI_MODEL="gemini-3.5-flash-lite"',
      'APP_URL="http://localhost:3000"'
    ), $utf8NoBom)
    Write-Ok "Created .env with default settings."
  }
} else {
  Write-Ok "Existing .env file found."
}

$envMap = Get-EnvMap $envPath
$updates = @{}

$existingModel = $envMap["GEMINI_MODEL"]
if ([string]::IsNullOrWhiteSpace($existingModel) -or ($existingModel -notmatch "^gemini-[a-z0-9.-]+$")) {
  $updates["GEMINI_MODEL"] = "gemini-3.5-flash-lite"
}
if ([string]::IsNullOrWhiteSpace($envMap["APP_URL"]) -or $envMap["APP_URL"] -eq "MY_APP_URL") {
  $updates["APP_URL"] = "http://localhost:3000"
}

$currentKey = $envMap["GEMINI_API_KEY"]
if (Test-PlaceholderKey $currentKey) {
  Write-Host ""
  Write-Host "    A free Gemini API key is required (no billing needed)." -ForegroundColor White
  Write-Host "    Get one at: https://aistudio.google.com/apikey" -ForegroundColor Gray
  Write-Host "    Your input will be hidden while typing or pasting." -ForegroundColor Gray
  Write-Host ""

  $enteredKey = ""
  while (Test-PlaceholderKey $enteredKey) {
    $enteredKey = Read-SecureApiKey "    Paste your Gemini API key and press Enter"
    if (Test-PlaceholderKey $enteredKey) {
      Write-Warn "That looks empty or like a placeholder. Please paste your real key."
    }
  }
  $updates["GEMINI_API_KEY"] = $enteredKey
  Set-EnvVariables $envPath $updates
  $enteredKey = $null
  Write-Ok "Gemini API key saved securely to local .env (not displayed or committed)."
} else {
  if ($updates.Count -gt 0) {
    Set-EnvVariables $envPath $updates
  }
  Write-Ok "Keeping existing GEMINI_API_KEY in .env (not overwritten)."
}

# 5. Install dependencies using npm.cmd (avoids PowerShell execution policy errors)
Write-Step "Installing project dependencies with npm.cmd"
& npm.cmd install
if ($LASTEXITCODE -ne 0) {
  Write-Err "npm.cmd install failed. Check the output above and your internet connection."
  exit 1
}
Write-Ok "Dependencies installed."

# 6. Verify Gemini API configuration live
Write-Step "Verifying Gemini API configuration"
$probe = Test-GeminiKeyLive $ProjectDir
if ($probe.ExitCode -eq 0) {
  $activeModel = ($probe.Line -split ":")[-1]
  Write-Ok "Gemini API check passed using free-tier model '$activeModel'."
} elseif ($probe.ExitCode -eq 3 -or $probe.ExitCode -eq 4) {
  Write-Warn "The API key in .env was rejected by Google (invalid or denied)."
  $answer = Read-Host "    Would you like to enter a different Gemini API key now? (y/N)"
  if ($answer -match "^[Yy]$") {
    $newKey = Read-SecureApiKey "    Paste your new Gemini API key and press Enter"
    if (-not (Test-PlaceholderKey $newKey)) {
      Set-EnvVariables $envPath @{ "GEMINI_API_KEY" = $newKey }
      $newKey = $null
      Write-Ok "Updated GEMINI_API_KEY in .env. Re-checking..."
      $probe = Test-GeminiKeyLive $ProjectDir
      if ($probe.ExitCode -eq 0) {
        $activeModel = ($probe.Line -split ":")[-1]
        Write-Ok "Gemini API check passed using free-tier model '$activeModel'."
      } else {
        Write-Warn "Verification still reported an issue ($($probe.Line)). You can check the error in the terminal once the app starts."
      }
    }
  }
} elseif ($probe.ExitCode -eq 5) {
  Write-Warn "Your API key is configured, but hit a free-tier rate limit or quota limit right now. Wait 60 seconds before generating summaries."
} elseif ($probe.ExitCode -eq 6) {
  Write-Warn "Configured GEMINI_MODEL was not found. Resetting to default 'gemini-3.5-flash-lite'..."
  Set-EnvVariables $envPath @{ "GEMINI_MODEL" = "gemini-3.5-flash-lite" }
  Write-Ok "GEMINI_MODEL reset to gemini-3.5-flash-lite."
} else {
  Write-Warn "Could not verify Gemini API right now ($($probe.Line)). Check your internet/firewall/VPN. Starting app anyway..."
}

# 7. Start the application
Write-Step "Starting AI Study Assistant (press Ctrl+C to stop)"
Write-Host "    Open http://localhost:3000 in your browser once ready." -ForegroundColor Gray
Write-Host ""
& npm.cmd run dev
