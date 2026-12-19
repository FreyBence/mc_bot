# Both bots keep stdin open until the game process has been created.
# The kernel releases the mutex even if the caller disconnects unexpectedly.
$ErrorActionPreference = 'Stop'
$mutex = [Threading.Mutex]::new($false, 'Global\ArkMinecraftLaunch')
$owned = $false
try {
    try { $owned = $mutex.WaitOne(0) }
    catch [Threading.AbandonedMutexException] { $owned = $true }
    if (!$owned) {
        'Another server start is in progress. Try again shortly.'
        return
    }
    $mcRoot = Join-Path (Split-Path $PSScriptRoot) 'mc server'
    foreach ($process in Get-Process) {
        if ($process.ProcessName -eq 'ArkAscendedServer') {
            'ARK is running. Stop ARK before starting another server.'
            return
        }
        if ($process.ProcessName -in 'java','javaw') {
            $exe = $process.Path
            if (!$exe -and !$process.HasExited) { throw 'Cannot identify Java process.' }
            if ($exe -and $exe.StartsWith("$mcRoot\", [StringComparison]::OrdinalIgnoreCase)) {
                'Minecraft is running. Stop Minecraft before starting another server.'
                return
            }
        }
    }
    [Console]::WriteLine('ALLOW')
    [Console]::In.ReadLine() | Out-Null
} finally {
    if ($owned) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
