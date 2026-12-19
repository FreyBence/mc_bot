param([switch]$Reset)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($Reset) {
    $id=(Read-Host 'Discord server ID').Trim()
    if ($id -notmatch '^\d{17,20}$') { throw 'Expected a numeric Discord server ID' }
    $secret=Read-Host 'Paste the Discord bot token here (hidden)' -AsSecureString
    [PSCredential]::new($id,$secret) | Export-Clixml bot.xml
}
if (Test-Path bot.xml) {
    try {
        $cred=Import-Clixml bot.xml
        $env:GUILD_ID=$cred.UserName
        $env:DISCORD_TOKEN=$cred.GetNetworkCredential().Password.Trim()
    } catch { Write-Warning 'Cannot read saved Windows credentials. Using .env.' }
}
try { & .\node.exe bot.cjs } finally { Remove-Item Env:DISCORD_TOKEN -ErrorAction SilentlyContinue }
