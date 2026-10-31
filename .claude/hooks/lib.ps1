# Shared helpers for the hook scripts in this folder, dot-sourced by each of them.

function Read-HookInput {
    # The hook input JSON from stdin, or $null if it does not arrive within 2 s:
    # a stdin that never closes must not stall the session (upstream ponytail #443, #790).
    $reader = [IO.StreamReader]::new([Console]::OpenStandardInput(), [Text.UTF8Encoding]::new($false))
    $read = $reader.ReadToEndAsync()
    if ($read.Wait(2000)) { $read.Result }
}

function Write-Out([string]$Text) {
    # Raw UTF-8 bytes: Windows PowerShell would encode stdout in the console code page.
    $bytes = [Text.Encoding]::UTF8.GetBytes($Text)
    $stdout = [Console]::OpenStandardOutput()
    $stdout.Write($bytes, 0, $bytes.Length)
    $stdout.Flush()
}

function Hide-Secrets([string]$Text) {
    # Credentials in URLs and key=value pairs never reach the log.
    $Text = $Text -replace '(?<=://)[^/\s:@]+:[^@\s/]+@', '***@'
    $Text -replace '(?i)\b(token|password|passwd|secret|api_?key|key)(\s*[=:]\s*)\S+', '$1$2***'
}

function Write-HookLog([string]$Source, [string]$Message) {
    # One line per event in .claude/logs/hooks.log, rotated at 256 KB. Never throws:
    # a logging problem must not break a hook.
    try {
        $dir = Join-Path $PSScriptRoot '..\logs'
        $log = Join-Path $dir 'hooks.log'
        [void](New-Item -ItemType Directory -Force $dir)
        if ((Test-Path -LiteralPath $log) -and (Get-Item -LiteralPath $log).Length -gt 256KB) {
            Move-Item -LiteralPath $log "$log.1" -Force
        }
        $line = '{0:yyyy-MM-dd HH:mm:ss} [{1}] {2}' -f (Get-Date), $Source, (Hide-Secrets ($Message -replace '\s+', ' '))
        [IO.File]::AppendAllText($log, $line + [Environment]::NewLine)
    } catch {}
}
