param(
    [string]$PythonExe = (Join-Path (Split-Path $PSScriptRoot -Parent) '.venv\Scripts\python.exe')
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$worker = Join-Path $repo 'berthing_refresh_service.py'
if ((Get-TimeZone).Id -notin @('India Standard Time', 'Asia/Kolkata', 'Asia/Calcutta')) {
    throw 'Set the Windows time zone to India Standard Time before installing the berth tasks.'
}
if (-not (Test-Path -LiteralPath $PythonExe)) { throw "Python not found: $PythonExe" }
if (-not (Test-Path -LiteralPath $worker)) { throw "Berthing worker not found: $worker" }

$principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 25)
$action = New-ScheduledTaskAction -Execute $PythonExe -Argument ('"{0}" --publish --no-meta --timeout 45' -f $worker) -WorkingDirectory $repo

foreach ($item in @(@{Name='HRP-OfficialBerthing-0830';Time='08:30'}, @{Name='HRP-OfficialBerthing-1830';Time='18:30'})) {
    if (Get-ScheduledTask -TaskName $item.Name -ErrorAction SilentlyContinue) {
        throw "Task $($item.Name) already exists. Inspect it before replacing it."
    }
    $trigger = New-ScheduledTaskTrigger -Daily -At $item.Time
    Register-ScheduledTask -TaskName $item.Name -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'Publish official Indian berth reports to the private HRP Supabase snapshot' | Out-Null
    Write-Output "Installed $($item.Name) at $($item.Time) India Standard Time"
}
