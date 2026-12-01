param([string]$Day = "SUN", [string]$Time = "09:00")
$script = Join-Path $PSScriptRoot "refresh_all_data.py"
$log = Join-Path $PSScriptRoot "weekly-update.log"
$command = "cmd /c python `"$script`" >> `"$log`" 2>&1"
schtasks /Create /TN "UK Migration Monitor Weekly Update" /SC WEEKLY /D $Day /ST $Time /TR $command /F
