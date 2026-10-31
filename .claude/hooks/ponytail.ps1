# Ponytail hooks for Claude Code: a Windows PowerShell port of the Node.js hooks in
# https://github.com/DietrichGebert/ponytail (MIT, v5.3.3), so they run without Node.
# One script serves three events, read from hook_event_name in the JSON on stdin:
#   SessionStart      set the level (the default, or the live one after compaction) and
#                     inject the rules from skills/ponytail/SKILL.md plus a codebase map
#   UserPromptSubmit  track "/ponytail <level>", "stop ponytail" and "normal mode"
#   SubagentStart     hand the same rules to each subagent while ponytail is on
# The level lives in %LOCALAPPDATA%\claude-ponytail\sessions\<session_id>, so sessions don't
# share it; records older than 30 days are pruned. Errors are logged to .claude/logs/hooks.log
# and shown to the user, but never block a prompt.
# shortcut: Windows PowerShell takes about 0.3 s to start, so each prompt waits about 0.4 s;
# move the prompt check into a compiled helper if that delay ever matters.

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\lib.ps1"
$Levels = 'lite', 'full', 'ultra'
$StateDir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'claude-ponytail\sessions'

function Get-StatePath([string]$SessionId) {
    if ($SessionId -notmatch '^[\w-]+$') { $SessionId = 'default' }
    Join-Path $StateDir $SessionId
}

function Get-Level([string]$SessionId) {
    # A session with no record (it predates the hooks, or was pruned) is at the default level.
    $path = Get-StatePath $SessionId
    if (Test-Path -LiteralPath $path) { [IO.File]::ReadAllText($path).Trim() } else { Get-DefaultLevel }
}

function Set-Level([string]$SessionId, [string]$Level) {
    $path = Get-StatePath $SessionId
    [void](New-Item -ItemType Directory -Force (Split-Path $path))
    [IO.File]::WriteAllText($path, $Level)
}

function Get-DefaultLevel {
    $level = "$env:PONYTAIL_DEFAULT_MODE".Trim().ToLower()
    if ($level -in ($Levels + 'off')) { $level } else { 'full' }
}

function Get-Rules([string]$Level) {
    $skill = Join-Path $PSScriptRoot '..\skills\ponytail\SKILL.md'
    $body = [IO.File]::ReadAllText($skill) -replace '(?s)^---.*?---\s*', ''
    # Only the active level's row of the levels table, as upstream filters it.
    $lines = foreach ($line in $body -split '\r?\n') {
        if ($line -match '^\|\s*\*\*(\w+)\*\*\s*\|' -and $Matches[1] -in $Levels -and $Matches[1] -ne $Level) { continue }
        $line
    }
    "Ponytail mode is active for this session (level: $Level). These are this project's Ponytail rules, " +
        "loaded from .claude/skills/ponytail/SKILL.md by a hook in .claude/settings.json.`n`n" + ($lines -join "`n")
}

function Get-CodebaseMap([string]$Root) {
    # What already exists, one line per folder, so "reuse first" costs no search
    # (upstream ponytail-map.js). Stops after about 2.5 s so a big tree never delays the rules.
    # shortcut: regex, not a parser, so nested or dynamic definitions are missed; a
    # tree-sitter index is the upgrade if the map ever has to be exact.
    $clock = [Diagnostics.Stopwatch]::StartNew()
    $Root = [IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
    $patterns = @{
        py  = '^(?:async\s+)?def\s+([A-Za-z]\w*)', '^class\s+([A-Za-z]\w*)'
        js  = '^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)', '^export\s*\{([^}]*)\}'
        go  = '^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)', '^type\s+([A-Z]\w*)'
        rs  = , '^pub\s+(?:async\s+)?(?:fn|struct|enum|trait|type)\s+(\w+)'
        rb  = , '^\s*(?:def|class|module)\s+([A-Za-z][\w.]*)'
        jvm = , '^\s*(?:public\s+)?(?:static\s+)?(?:final\s+)?(?:class|interface|enum|record)\s+(\w+)'
    }
    $lang = @{ py = 'py'; js = 'js'; jsx = 'js'; mjs = 'js'; cjs = 'js'; ts = 'js'; tsx = 'js'; go = 'go'; rs = 'rs'
               rb = 'rb'; java = 'jvm'; kt = 'jvm'; swift = 'jvm'; cs = 'jvm'; php = 'jvm' }
    $skipDirs = '(^|/)(node_modules|\.git|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|target|migrations|versions|fixtures|tests?|__tests__|spec)(/|$)'

    # In a git repo: tracked and new files, minus whatever .gitignore excludes. Otherwise (or if
    # the repo has no files yet) walk the tree breadth-first.
    $files = @()
    if (Get-Command git -ErrorAction SilentlyContinue) {
        try { $files = @(& git -C $Root ls-files --cached --others --exclude-standard 2>$null) } catch {}
    }
    if (-not $files) {
        $found = [Collections.Generic.List[string]]::new()
        $queue = [Collections.Generic.Queue[object]]::new()
        $queue.Enqueue(@([IO.DirectoryInfo]::new($Root), 0))
        while ($queue.Count -and $found.Count -lt 20000 -and $clock.ElapsedMilliseconds -lt 1500) {
            $dir, $depth = $queue.Dequeue()
            try {
                foreach ($entry in $dir.EnumerateFileSystemInfos()) {
                    if ($entry.Name.StartsWith('.')) { continue }
                    $rel = $entry.FullName.Substring($Root.Length + 1).Replace('\', '/')
                    if ($entry -isnot [IO.DirectoryInfo]) { $found.Add($rel) }
                    elseif ($depth -lt 6 -and "$rel/" -notmatch $skipDirs) { $queue.Enqueue(@($entry, ($depth + 1))) }
                }
            } catch {}
        }
        $files = $found
    }

    $sources = $files | Where-Object {
        $_ -cmatch '^[A-Za-z0-9_.@+$()\[\]/-]+$' -and
        $_ -match '\.(py|js|jsx|mjs|cjs|ts|tsx|go|rs|rb|java|kt|php|swift|cs)$' -and
        $_ -notmatch $skipDirs -and
        $_ -notmatch '(^|/)(test_[^/]*|[^/]*(_test|\.test|\.spec|\.gen|\.min|\.d)\.[a-z]+)$'
    } | Select-Object -First 4000 |
        Sort-Object { $_ -notmatch '(util|helper|lib|common|shared|service|component|hook|core|model|schema|api)' }, { $_ }

    $nameRe = '^(?:type\s+)?(?:[\w$]+\s+as\s+)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)$'
    $byDir = [ordered]@{}
    foreach ($file in $sources) {
        if ($clock.ElapsedMilliseconds -gt 2500) { break }
        try {
            $path = Join-Path $Root $file
            # 0x441000 = offline, recall-on-open or recall-on-data-access: an online-only
            # OneDrive file, which reading would download.
            if ([int][IO.File]::GetAttributes($path) -band 0x441000) { continue }
            $text = [IO.File]::ReadAllText($path)
        } catch { continue }
        if ($text.Length -gt 65536) { $text = $text.Substring(0, 65536) }
        $names = [Collections.Generic.List[string]]::new()
        foreach ($re in $patterns[$lang[[IO.Path]::GetExtension($file).TrimStart('.').ToLower()]]) {
            foreach ($m in [regex]::Matches($text, $re, 'Multiline')) {
                foreach ($part in $m.Groups[1].Value -split ',') {
                    $name = [regex]::Match($part.Trim(), $nameRe).Groups[1].Value
                    if ($name -and -not $name.StartsWith('_') -and -not $names.Contains($name)) { $names.Add($name) }
                }
            }
        }
        if (-not $names.Count) { continue }
        $dir = [IO.Path]::GetDirectoryName($file).Replace('\', '/')
        if (-not $dir) { $dir = '.' }
        if (-not $byDir.Contains($dir)) { $byDir[$dir] = [Collections.Generic.List[object]]::new() }
        $byDir[$dir].Add($names)
    }

    $lines = [Collections.Generic.List[string]]::new()
    $used = 0
    $skipped = 0
    foreach ($dir in $byDir.Keys) {
        # A file's first exports say what it is; in a folder of many files, one name each.
        $take = if ($byDir[$dir].Count -gt 8) { 1 } else { 3 }
        $names = [Collections.Generic.List[string]]::new()
        foreach ($fileNames in $byDir[$dir]) {
            foreach ($name in ($fileNames | Select-Object -First $take)) {
                if (-not $names.Contains($name)) { $names.Add($name) }
            }
        }
        $line = "$dir/: " + (($names | Select-Object -First 30) -join ', ') + $(if ($names.Count -gt 30) { ', ...' })
        if ($used + $line.Length -gt 2000) { $skipped++; continue }
        $lines.Add($line)
        $used += $line.Length + 1
    }
    if ($lines.Count) {
        "Codebase map (what already exists; reuse it, read a file only when you need its details):`n" +
            ($lines -join "`n") + $(if ($skipped) { "`n($skipped more folders not listed)" })
    }
}

try {
    $raw = Read-HookInput
    # Most prompts are not ponytail commands: leave before parsing JSON, which costs about 0.25 s.
    if ($raw -match '"hook_event_name"\s*:\s*"UserPromptSubmit"' -and
        $raw -notmatch '"prompt"\s*:\s*"\s*(\\?/ponytail|stop ponytail|normal mode)') { exit 0 }
    $hook = if ("$raw".Trim()) { $raw | ConvertFrom-Json }
    if (-not $hook) { exit 0 }
    $session = [string]$hook.session_id

    switch ([string]$hook.hook_event_name) {
        'SessionStart' {
            Get-ChildItem -LiteralPath $StateDir -File -ErrorAction SilentlyContinue |
                Where-Object LastWriteTime -lt (Get-Date).AddDays(-30) | Remove-Item -Force -ErrorAction SilentlyContinue
            # Compaction keeps the live level (or off); every other start uses the default.
            if ($hook.source -eq 'compact') {
                $level = Get-Level $session
            } else {
                $level = Get-DefaultLevel
                Set-Level $session $level
            }
            if ($level -notin $Levels) { break }
            $out = Get-Rules $level
            $root = if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } else { [string]$hook.cwd }
            if ($root) {
                $map = Get-CodebaseMap $root
                if ($map) { $out += "`n`n$map" }
            }
            Write-Out $out
        }
        'UserPromptSubmit' {
            # Only a whole-message command counts, so "add a normal mode toggle" stays a task.
            $prompt = ([string]$hook.prompt).Trim().ToLower()
            $words = @($prompt -split '\s+')
            $level = Get-Level $session
            if ($words[0] -eq '/ponytail') {
                $choice = if ($words.Count -gt 1) { $words[1] } else { '' }
                if ($choice -in ($Levels + 'off')) {
                    $new = $choice
                } elseif ($choice) {
                    break
                } elseif ($level -in $Levels) {
                    Write-Out "Ponytail is on for this session (level: $level)."
                    break
                } else {
                    $new = Get-DefaultLevel
                    if ($new -eq 'off') { $new = 'full' }
                }
            } elseif (($prompt -replace '[.!?\s]+$', '') -in 'stop ponytail', 'normal mode') {
                $new = 'off'
            } else {
                break
            }
            Set-Level $session $new
            if ($new -eq 'off') {
                Write-Out 'Ponytail is now off for this session: the Ponytail rules loaded earlier no longer apply. The Karpathy guidelines still do.'
            } else {
                Write-Out "Ponytail level is now $new for this session."
            }
        }
        'SubagentStart' {
            $level = Get-Level $session
            if ($level -in $Levels) {
                $context = @{ hookSpecificOutput = @{ hookEventName = 'SubagentStart'; additionalContext = (Get-Rules $level) } }
                Write-Out ($context | ConvertTo-Json -Compress -Depth 5)
            }
        }
    }
} catch {
    # Fail open: a broken hook must never block a prompt. Log it and tell the user.
    Write-HookLog 'ponytail' "$($hook.hook_event_name) failed: $_"
    Write-Out (@{ systemMessage = "Ponytail hook failed: $_ (details in .claude/logs/hooks.log)" } | ConvertTo-Json -Compress)
}
exit 0
