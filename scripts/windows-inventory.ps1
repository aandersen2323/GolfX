[CmdletBinding()]
param()

if ($env:OS -ne 'Windows_NT') {
    throw 'Run this inventory from native Windows PowerShell on the simulator PC.'
}

function Get-SimulatorInstallation {
    $uninstallKeys = @(
        'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
    )
    Get-ItemProperty -Path $uninstallKeys -ErrorAction SilentlyContinue |
        Where-Object { $_.DisplayName -match 'GSPro|Uneekor' } |
        Select-Object DisplayName, DisplayVersion, InstallLocation
}

function Get-SimulatorDisplay {
    Add-Type -AssemblyName System.Windows.Forms
    foreach ($display in [System.Windows.Forms.Screen]::AllScreens) {
        [ordered]@{
            device = $display.DeviceName
            primary = $display.Primary
            x = $display.Bounds.X
            y = $display.Bounds.Y
            width = $display.Bounds.Width
            height = $display.Bounds.Height
        }
    }
}

$processes = Get-Process |
    Where-Object { $_.ProcessName -match 'GSPro|Uneekor|^View$|^Launcher$' } |
    ForEach-Object {
        $info = $null
        $executable = $_.Path
        if ($executable) {
            try {
                $info = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($executable)
            } catch {
                Write-Verbose "File version unavailable for $($_.ProcessName)"
            }
        }
        if ($_.ProcessName -match 'GSPro|Uneekor' -or $info.CompanyName -match 'Uneekor|GSPro') {
            [ordered]@{
                name = $_.ProcessName
                product = $info.ProductName
                version = $info.ProductVersion
                executable = $executable
            }
        }
    }

$inventory = [ordered]@{
    collectedAt = [DateTime]::UtcNow.ToString('o')
    windows = [System.Environment]::OSVersion.VersionString
    installed = @(Get-SimulatorInstallation)
    running = @($processes)
    graphics = @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue |
        Select-Object Name, DriverVersion)
    logicalDisplayBounds = @(Get-SimulatorDisplay)
}
$inventory | ConvertTo-Json -Depth 5
