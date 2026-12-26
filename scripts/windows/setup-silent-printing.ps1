[CmdletBinding()]
param(
  [string]$AppUrl = "http://192.168.66.214:3033",
  [switch]$SkipPolicy
)

$ErrorActionPreference = "Stop"

$candidates = @()
if ($env:ProgramFiles) {
  $candidates += Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"
}
if (${env:ProgramFiles(x86)}) {
  $candidates += Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"
}
if ($env:LOCALAPPDATA) {
  $candidates += Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe"
}

$chromePath = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chromePath) {
  throw "Google Chrome was not found. Install Chrome or run this script with Chrome installed."
}

if (-not $SkipPolicy) {
  $policyPath = "HKCU:\Software\Policies\Google\Chrome"
  New-Item -Path $policyPath -Force | Out-Null
  New-ItemProperty -Path $policyPath -Name "SilentPrintingEnabled" -PropertyType DWord -Value 1 -Force | Out-Null
  New-ItemProperty -Path $policyPath -Name "PrintHeaderFooter" -PropertyType DWord -Value 0 -Force | Out-Null
}

$kioskProfile = Join-Path $env:LOCALAPPDATA "RaffleDrawKiosk"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "Raffle Draw 2026.lnk"

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $chromePath
$shortcut.Arguments = "--kiosk-printing --user-data-dir=`"$kioskProfile`" `"$AppUrl`""
$shortcut.WorkingDirectory = Split-Path -Parent $chromePath
$shortcut.IconLocation = "$chromePath,0"
$shortcut.Description = "Casino Plus Raffle Draw 2026 with silent printing"
$shortcut.Save()

Write-Host ""
Write-Host "Desktop shortcut created: Raffle Draw 2026"
Write-Host "App URL: $AppUrl"

if (-not $SkipPolicy) {
  Write-Host "Chrome policies enabled for this user:"
  Write-Host "  SilentPrintingEnabled = 1  (Chrome 144+; the shortcut flag also covers older Chrome)"
  Write-Host "  PrintHeaderFooter = 0      (removes the printed date, title, URL, and page number)"
}

Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. Close every Chrome window."
Write-Host "  2. Set the raffle printer as the Windows default printer."
Write-Host "  3. Open the new 'Raffle Draw 2026' desktop shortcut."
Write-Host "  4. Scan a test ID. The ticket should print without Chrome's Print preview."
Write-Host ""
