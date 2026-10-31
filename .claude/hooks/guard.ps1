# PreToolUse guard for the Bash and PowerShell tools. settings.json starts it only for
# rm, Remove-Item and its aliases (del, rd, ...), cmd, and git push|reset|clean, so other
# commands pay nothing. Every delete target gets one verdict:
#   deny  a drive root, the home folder, any folder that contains the project, the project's .git
#   ask   the project folder itself, anything in .claude or inside .git, anything outside the
#         project and the temp folders, junctions and symlinks (Windows PowerShell's
#         Remove-Item -Recurse also deletes what they point to), and targets known only at run time
#   pass  anything else inside the project or a temp folder
# git push --force, git reset --hard and git clean -f ask too. When the guard itself fails it
# asks, and settings.json blocks the command if the guard cannot run at all.
# shortcut: a text parser, not a shell. Deletes inside scripts, .NET calls or nested shells are
# not seen, so the normal permission prompt stays the last line of defence.

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\lib.ps1"

function Write-Decision([string]$Decision, [string]$Reason) {
    $shown = "$command"
    if ($shown.Length -gt 300) { $shown = $shown.Substring(0, 300) + '...' }
    Write-HookLog 'guard' "$Decision | $shown | $Reason"
    $output = @{ hookSpecificOutput = @{ hookEventName = 'PreToolUse'; permissionDecision = $Decision; permissionDecisionReason = $Reason } }
    Write-Out ($output | ConvertTo-Json -Compress)
    exit 0
}

function Test-Within([string]$Path, [string]$Root) {
    $Path -eq $Root -or $Path.StartsWith("$Root\", [StringComparison]::OrdinalIgnoreCase)
}

function Get-Verdict([string]$Token) {
    # $null when deleting this target is fine; otherwise 'deny' or 'ask' and the reason.
    $path = $Token -replace '^\\\\[?.]\\(?!UNC\\)', ''          # \\?\C:\x     -> C:\x
    if ($tool -eq 'Bash') {
        $path = $path -replace '^/tmp(?=/|$)', $tempDir.Replace('$', '$$')   # Git Bash /tmp is %TEMP%
        $path = $path -replace '^/([a-zA-Z])(?=/|$)', '$1:'                 # Git Bash /c/x -> c:/x
    }
    $path = [regex]::Replace($path, '\$\{?(\w+)\}?', {
        # $p = 'C:\'; Remove-Item $p, and in Bash also environment variables such as $USERPROFILE.
        param($m)
        $name = $m.Groups[1].Value
        $value = if ($tool -eq 'Bash' -and $name -notin 'HOME', 'PWD') { [Environment]::GetEnvironmentVariable($name) }
        if ($vars.ContainsKey($name)) { $vars[$name] } elseif ($value) { $value } else { $m.Value }
    })
    $path = $path -replace '^~(?=$|[\\/])', $HOME.Replace('$', '$$')
    $path = [regex]::Replace($path, '(?i)\$\{?env:(\w+)\}?|%(\w+)%|\$\{?(HOME|PWD)\}?(?!\w)', {
        param($m)
        if ($m.Groups[3].Success) { if ($m.Groups[3].Value -eq 'PWD') { $cwd } else { $HOME } }
        else { [Environment]::GetEnvironmentVariable($m.Groups[1].Value + $m.Groups[2].Value) }
    })
    # "dir\*" means everything in dir; any other wildcard is a file pattern such as *.log.
    $path = $path -replace '(^|[\\/])\*(\.\*)?$', '$1'
    if ($path -match '[*?]') { return }
    if ($path -match '\$') { return 'ask', "the target $Token is only known when the command runs" }
    if (-not $path) { $path = '.' }
    try { $full = [IO.Path]::GetFullPath([IO.Path]::Combine($cwd, $path)).TrimEnd('\', '/') }
    catch { return 'ask', "$Token is not a plain file path" }

    if ($full -match '^[a-z]:$' -or $denied.ContainsKey($full)) {
        return 'deny', "Blocked by .claude/hooks/guard.ps1: this would delete $full, which is a drive root, the home folder, a folder that contains the project or the project's .git. Delete the specific files or subfolders instead."
    }
    if ($full -eq $project) { return 'ask', "it deletes everything in the project folder $project" }
    if ((Test-Within $full "$project\.claude") -or (Test-Within $full "$project\.git")) {
        return 'ask', "$full is part of the project's Claude config or git history"
    }
    $inProject = $full.StartsWith("$project\", [StringComparison]::OrdinalIgnoreCase)
    $inTemp = @($temps | Where-Object { $full.StartsWith("$_\", [StringComparison]::OrdinalIgnoreCase) }).Count -gt 0
    if (-not ($inProject -or $inTemp)) { return 'ask', "$full is outside the project" }
    $link = (Get-Item -LiteralPath $full -Force -ErrorAction SilentlyContinue).LinkType
    if ($link -in 'Junction', 'SymbolicLink') {
        return 'ask', "$full is a $link, and Windows PowerShell's Remove-Item -Recurse also deletes what it points to"
    }
}

try {
    $raw = Read-HookInput
    if (-not "$raw".Trim()) { Write-Decision 'ask' 'guard.ps1 got no command to check, so confirm this one yourself.' }
    $hook = $raw | ConvertFrom-Json
    $command = [string]$hook.tool_input.command
    $tool = [string]$hook.tool_name
    $tempDir = [IO.Path]::GetTempPath().TrimEnd('\')
    $cwd = if ($hook.cwd) { [string]$hook.cwd } else { (Get-Location).Path }
    $project = [IO.Path]::GetFullPath($(if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } else { $cwd })).TrimEnd('\', '/')
    $temps = @([IO.Path]::GetTempPath(), $env:TEMP, $env:TMP | Where-Object { $_ } |
        ForEach-Object { [IO.Path]::GetFullPath($_).TrimEnd('\') } | Select-Object -Unique)

    # No coding task deletes these: home, the project's history, and every folder above the
    # project, up to the drive root.
    $denied = @{ ([IO.Path]::GetFullPath($HOME).TrimEnd('\')) = 1; "$project\.git" = 1 }
    for ($dir = [IO.Path]::GetDirectoryName($project); $dir; $dir = [IO.Path]::GetDirectoryName($dir)) {
        $denied[$dir.TrimEnd('\')] = 1
    }
    # Variables this command sets to a literal path, as in $p = 'C:\'; Remove-Item $p.
    $vars = @{}
    foreach ($m in [regex]::Matches($command, '\$(\w+)\s*=\s*(?:"([^"]*)"|''([^'']*)'')')) {
        $vars[$m.Groups[1].Value] = $m.Groups[2].Value + $m.Groups[3].Value
    }

    $asks = @()
    # (...) and $(...) are computed when the command runs; the placeholder marks them unknown.
    $text = $command -replace '\$?\([^()]*\)', ' $(...) '
    foreach ($part in $text -split '&&|\|\||[;&|\r\n]') {
        # cmd /c "rd /s /q x" carries its command in one quoted string.
        $part = $part -replace '(?i)^(\s*cmd(?:\.exe)?(?:\s+/[a-z](?::\w+)?)*\s+)"(.*)"\s*$', '$1$2'
        $tokens = @([regex]::Matches($part, '"[^"]*"|''[^'']*''|\S+') | ForEach-Object { $_.Value.Trim('"', "'") })
        $i = 0
        while ($i -lt $tokens.Count -and $tokens[$i] -match '^(sudo|cmd(\.exe)?|/[a-z](:\w+)?)$') { $i++ }
        if ($i -ge $tokens.Count) { continue }
        $name = ($tokens[$i] -replace '^.*[\\/]', '' -replace '\.exe$', '').ToLower()
        $rest = @($tokens | Select-Object -Skip ($i + 1))

        if ($name -in 'rm', 'rmdir', 'rd', 'del', 'erase', 'ri', 'remove-item') {
            $targets = @($rest | Where-Object { $_ -notmatch '^-|^/[a-z]$' })   # flags, and cmd switches like /s
            if (-not $targets) { $asks += "$name gets its targets from a pipeline, which the guard cannot see" }
            foreach ($target in $targets) {
                $verdict = Get-Verdict $target
                if ($verdict -and $verdict[0] -eq 'deny') { Write-Decision 'deny' $verdict[1] }
                if ($verdict) { $asks += $verdict[1] }
            }
        } elseif ($name -eq 'git') {
            $line = ' ' + ($rest -join ' ')
            if ($line -match '\spush\b.*(\s--force(\s|$)|\s-[a-z]*f[a-z]*(\s|$)|\s\+\S)') {
                $asks += 'git push --force overwrites the remote branch (--force-with-lease is the safer form)'
            }
            if ($line -match '\sreset\b.*\s--hard\b') { $asks += 'git reset --hard throws away uncommitted changes' }
            if ($line -match '\sclean\b.*\s(-[a-z]*f|--force\b)') { $asks += 'git clean -f deletes untracked files for good' }
        }
    }
    if ($asks) { Write-Decision 'ask' ('Asked by .claude/hooks/guard.ps1: ' + (($asks | Select-Object -Unique) -join '; ') + '.') }
} catch {
    Write-Decision 'ask' "guard.ps1 failed ($_), so confirm this command yourself. Details: .claude/logs/hooks.log"
}
exit 0
