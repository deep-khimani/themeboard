# Test suite for .claude/hooks. Runs every hook the way Claude Code does (JSON on stdin to
# powershell.exe -File) against a sandbox copy in %TEMP%, so the real logs and settings stay
# untouched. Usage, from anywhere:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/tests/run-tests.ps1
# Exits 0 when every check passes, 1 otherwise. Takes about a minute.

$ErrorActionPreference = 'Stop'
$claude = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$project = Split-Path $claude
$id = [guid]::NewGuid().ToString('N').Substring(0, 8)
$sandbox = Join-Path ([IO.Path]::GetTempPath()) "claude-hook-tests-$id"
$stateDir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'claude-ponytail\sessions'
$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git -and (Test-Path 'C:\Program Files\Git\cmd\git.exe')) { $git = 'C:\Program Files\Git\cmd\git.exe' }
$script:pass = 0
$script:fail = 0

function Check([string]$Name, [bool]$Ok, [string]$Detail = '') {
    if ($Ok) { $script:pass++; Write-Host "  ok    $Name" }
    else { $script:fail++; Write-Host "  FAIL  $Name   $Detail" -ForegroundColor Red }
}

function Invoke-Hook([string]$Script, $Payload, [hashtable]$Vars = @{}, [string[]]$Arguments = @()) {
    # One hook run with $Payload (a hashtable, or a raw string) on stdin.
    $json = if ($Payload -is [string]) { $Payload } else { $Payload | ConvertTo-Json -Compress -Depth 5 }
    $saved = @{}
    foreach ($k in $Vars.Keys) { $saved[$k] = [Environment]::GetEnvironmentVariable($k); [Environment]::SetEnvironmentVariable($k, $Vars[$k]) }
    try {
        $clock = [Diagnostics.Stopwatch]::StartNew()
        $out = ($json | & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $sandbox "hooks\$Script") @Arguments) -join "`n"
        [pscustomobject]@{ Out = $out; Exit = $LASTEXITCODE; Ms = $clock.ElapsedMilliseconds }
    } finally {
        foreach ($k in $saved.Keys) { [Environment]::SetEnvironmentVariable($k, $saved[$k]) }
    }
}

function Get-Decision($Result) {
    if ($Result.Out -match '"permissionDecision":"(\w+)"') { $Matches[1] } else { 'pass' }
}

function Invoke-StuckInput([string]$Script) {
    # Starts a hook whose stdin never closes. Returns its stdout, or $null if it had to be killed.
    $psi = [Diagnostics.ProcessStartInfo]::new('powershell.exe', "-NoProfile -ExecutionPolicy Bypass -File `"$sandbox\hooks\$Script`"")
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $p = [Diagnostics.Process]::Start($psi)
    $p.StandardInput.Write('{"hook_event_name":"PreToolUse","tool_input":{"command":"rm x"')
    $p.StandardInput.Flush()
    if ($p.WaitForExit(6000)) { $p.StandardOutput.ReadToEnd() } else { $p.Kill(); $null }
}

try {
    # Sandbox: the hooks and the ponytail skill at their usual relative paths, plus a code fixture.
    New-Item -ItemType Directory -Force "$sandbox\hooks", "$sandbox\skills\ponytail", "$sandbox\fixture\src\utils", "$sandbox\fixture\tests" | Out-Null
    Copy-Item "$claude\hooks\*.ps1" "$sandbox\hooks"
    Copy-Item "$claude\skills\ponytail\SKILL.md" "$sandbox\skills\ponytail"
    Set-Content "$sandbox\fixture\src\utils\text.py" "def slugify(s):`n    return s`n`nclass Parser:`n    pass" -Encoding ascii
    Set-Content "$sandbox\fixture\src\api.ts" "export function getUser() {}`nexport const routes = []" -Encoding ascii
    Set-Content "$sandbox\fixture\tests\test_text.py" "def test_slugify():`n    pass" -Encoding ascii
    New-Item -ItemType Junction -Path "$sandbox\link" -Target "$sandbox\fixture" | Out-Null
    $env:CLAUDE_PROJECT_DIR = $project
    $gitVars = if ($git) { @{ PATH = "$(Split-Path $git);$env:PATH" } } else { @{} }

    Write-Host 'Static checks'
    foreach ($file in Get-ChildItem "$claude\hooks" -Recurse -Filter *.ps1) {
        $tokens = $errors = $null
        [void][Management.Automation.Language.Parser]::ParseFile($file.FullName, [ref]$tokens, [ref]$errors)
        Check "$($file.Name) parses" (-not $errors) "$errors"
        Check "$($file.Name) is ASCII (Windows PowerShell reads files without a BOM as ANSI)" (-not ([IO.File]::ReadAllText($file.FullName) -match '[^\x00-\x7F]'))
    }
    $settings = Get-Content "$claude\settings.json" -Raw | ConvertFrom-Json
    $handlers = @(foreach ($event in $settings.hooks.PSObject.Properties) {
        foreach ($group in $event.Value) {
            foreach ($h in $group.hooks) {
                [pscustomobject]@{ Event = $event.Name; If = $h.if; Command = $h.command; OnFailure = $h.onFailure
                                   Script = @(@($h.args) -like '*.ps1')[0] }
            }
        }
    })
    Check 'settings.json parses and wires hooks' ($handlers.Count -gt 0)
    foreach ($h in $handlers) {
        $path = "$($h.Script)" -replace '\$\{CLAUDE_PROJECT_DIR\}', $project
        Check "$($h.Event) $($h.If) runs $(Split-Path $path -Leaf) through powershell.exe" ($h.Command -eq 'powershell.exe' -and (Test-Path -LiteralPath $path))
    }
    Check 'guard and secrets hooks block when they cannot run (onFailure: block)' (-not @($handlers | Where-Object { $_.Script -match 'guard|secrets' -and $_.OnFailure -ne 'block' }))
    Check 'ponytail hooks never block a prompt' (-not @($handlers | Where-Object { $_.Script -match 'ponytail' -and $_.OnFailure }))
    Check 'Claude cannot read .env or key files' ((@($settings.permissions.deny) -contains 'Read(.env)') -and (@($settings.permissions.deny) -contains 'Read(*.pem)'))
    Check 'pushes and publishing ask first' ((@($settings.permissions.ask) -contains 'PowerShell(git push *)') -and (@($settings.permissions.ask) -contains 'Bash(npm publish *)'))
    foreach ($skill in Get-ChildItem "$claude\skills" -Recurse -Filter SKILL.md) {
        Check "skill $($skill.Directory.Name) has a name and a description" ([IO.File]::ReadAllText($skill.FullName) -match '(?s)\A---\r?\n.*?\bname:\s*\S.*?\bdescription:\s*\S.*?\r?\n---')
    }
    $preCommit = Join-Path $project '.githooks\pre-commit'
    if (Test-Path $preCommit) {
        Check 'pre-commit hook has LF line endings (sh fails on CRLF)' (-not ([IO.File]::ReadAllText($preCommit).Contains("`r")))
    }

    Write-Host 'ponytail.ps1'
    $sid = "test-$id"
    $state = Join-Path $stateDir $sid
    function Send-Prompt([string]$Text) { Invoke-Hook 'ponytail.ps1' @{ session_id = $sid; hook_event_name = 'UserPromptSubmit'; prompt = $Text } }
    function Get-TestLevel { if (Test-Path $state) { [IO.File]::ReadAllText($state) } else { '(none)' } }

    $r = Invoke-Hook 'ponytail.ps1' @{ session_id = $sid; hook_event_name = 'SessionStart'; source = 'startup' } @{ PONYTAIL_DEFAULT_MODE = $null; CLAUDE_PROJECT_DIR = "$sandbox\fixture"; PATH = (($env:PATH -split ';') -notmatch '\\Git\\' -join ';') }
    Check 'SessionStart injects only the full-level rules' ($r.Out -match '^Ponytail mode is active for this session \(level: full\)' -and $r.Out -match '\*\*full\*\*' -and $r.Out -notmatch '\*\*lite\*\*|\*\*ultra\*\*')
    Check 'SessionStart says where the rules come from' ($r.Out -match 'loaded from \.claude/skills/ponytail/SKILL\.md')
    Check 'codebase map lists existing code (no git)' ($r.Out -match '(?m)^src/utils/: slugify, Parser$' -and $r.Out -match '(?m)^src/: getUser, routes$')
    Check 'codebase map skips test folders' ($r.Out -notmatch 'test_slugify')
    Check 'SessionStart stores the level' ((Get-TestLevel) -eq 'full')
    $r = Send-Prompt 'hello, write me a parser'
    Check "ordinary prompt: no output, fast path ($($r.Ms) ms)" (-not $r.Out -and $r.Ms -lt 3000)
    foreach ($c in @(
        @('/ponytail ultra', 'Ponytail level is now ultra', 'ultra'),
        @('/ponytail', 'Ponytail is on for this session \(level: ultra\)', 'ultra'),
        @('add a normal mode toggle', '^$', 'ultra'),
        @('/ponytail-review', '^$', 'ultra'),
        @('/ponytail band', '^$', 'ultra'),
        @('Stop Ponytail!', 'Ponytail is now off', 'off'),
        @('/ponytail', 'Ponytail level is now full', 'full'),
        @('normal mode', 'Ponytail is now off', 'off'),
        @('/ponytail lite', 'Ponytail level is now lite', 'lite'))) {
        $r = Send-Prompt $c[0]
        Check "prompt '$($c[0])' -> $($c[2])" ($r.Out -match $c[1] -and (Get-TestLevel) -eq $c[2]) "out=[$($r.Out)] level=$(Get-TestLevel)"
    }
    $r = Invoke-Hook 'ponytail.ps1' @{ session_id = $sid; hook_event_name = 'SessionStart'; source = 'compact' }
    Check 'compaction keeps the live level' ($r.Out -match '\(level: lite\)' -and $r.Out -match '\*\*lite\*\*')
    $r = Invoke-Hook 'ponytail.ps1' @{ session_id = $sid; hook_event_name = 'SubagentStart'; agent_id = 'a1'; agent_type = 'Explore' }
    $context = try { ($r.Out | ConvertFrom-Json).hookSpecificOutput } catch { $null }
    Check 'SubagentStart hands the rules over as JSON' ($context.hookEventName -eq 'SubagentStart' -and $context.additionalContext -match '\(level: lite\)')
    [void](Send-Prompt '/ponytail off')
    $r = Invoke-Hook 'ponytail.ps1' @{ session_id = $sid; hook_event_name = 'SessionStart'; source = 'compact' }
    Check 'compaction while off injects nothing' (-not $r.Out)
    $r = Invoke-Hook 'ponytail.ps1' @{ session_id = $sid; hook_event_name = 'SubagentStart'; agent_id = 'a2'; agent_type = 'Plan' }
    Check 'SubagentStart while off injects nothing' (-not $r.Out)
    $r = Invoke-Hook 'ponytail.ps1' @{ session_id = "test-unknown-$id"; hook_event_name = 'SubagentStart'; agent_id = 'a3'; agent_type = 'Plan' } @{ PONYTAIL_DEFAULT_MODE = $null }
    Check 'a session with no record uses the default level' ($r.Out -match '\(level: full\)')
    foreach ($d in @(@('off', '^$'), @('ULTRA', '\(level: ultra\)'), @('garbage', '\(level: full\)'))) {
        $r = Invoke-Hook 'ponytail.ps1' @{ session_id = "test-default-$($d[0])-$id"; hook_event_name = 'SessionStart'; source = 'startup' } @{ PONYTAIL_DEFAULT_MODE = $d[0] }
        Check "PONYTAIL_DEFAULT_MODE=$($d[0])" ($r.Out -match $d[1])
    }
    $r = Invoke-Hook 'ponytail.ps1' '{"hook_event_name":"SessionStart", broken'
    $message = try { ($r.Out | ConvertFrom-Json).systemMessage } catch { $null }
    Check 'broken input warns the user and exits 0' ($r.Exit -eq 0 -and $message -match 'Ponytail hook failed')
    Check 'broken input is logged' ((Get-Content "$sandbox\logs\hooks.log" -Raw) -match '\[ponytail\] .*failed')
    $r = Invoke-Hook 'ponytail.ps1' ''
    Check 'empty input is ignored' ($r.Exit -eq 0 -and -not $r.Out)
    if ($git) {
        & $git -C "$sandbox\fixture" init -q -b main
        Set-Content "$sandbox\fixture\.gitignore" 'ignored/' -Encoding ascii
        New-Item -ItemType Directory -Force "$sandbox\fixture\ignored" | Out-Null
        Set-Content "$sandbox\fixture\ignored\cache.py" 'def hidden_helper(): pass' -Encoding ascii
        $r = Invoke-Hook 'ponytail.ps1' @{ session_id = "test-map-$id"; hook_event_name = 'SessionStart'; source = 'startup' } (@{ CLAUDE_PROJECT_DIR = "$sandbox\fixture" } + $gitVars)
        Check 'with git: the map lists files not committed yet' ($r.Out -match 'slugify')
        Check 'with git: the map leaves out .gitignored files' ($r.Out -notmatch 'hidden_helper')
    }

    Write-Host 'guard.ps1'
    $desktop = Split-Path $project
    $guardCases = @(
        @('PowerShell', 'Remove-Item -Recurse -Force C:\', 'deny'),
        @('PowerShell', 'Remove-Item -Path "C:\" -Recurse -Force', 'deny'),
        @('PowerShell', 'Remove-Item -Recurse -Force $env:USERPROFILE', 'deny'),
        @('PowerShell', 'Remove-Item -Recurse -Force ${env:USERPROFILE}', 'deny'),
        @('PowerShell', 'Remove-Item -Recurse -Force $HOME', 'deny'),
        @('PowerShell', 'rm -r -fo ~', 'deny'),
        @('PowerShell', 'Remove-Item -Recurse -Force ..', 'deny'),
        @('PowerShell', "Remove-Item -Recurse -Force '$desktop'", 'deny'),
        @('PowerShell', 'Remove-Item -Recurse -Force .git', 'deny'),
        @('PowerShell', 'del /s /q C:\*', 'deny'),
        @('PowerShell', 'cmd /c rd /s /q %USERPROFILE%', 'deny'),
        @('PowerShell', 'cmd /d /c "rd /s /q %USERPROFILE%"', 'deny'),
        @('PowerShell', '$p = ''C:\''; Remove-Item $p -Recurse -Force', 'deny'),
        @('PowerShell', "Remove-Item -Recurse -Force \\?\$HOME", 'deny'),
        @('Bash', 'rm -rf /', 'deny'),
        @('Bash', 'rm -rf ~/', 'deny'),
        @('Bash', 'rm -rf "$USERPROFILE"', 'deny'),
        @('Bash', 'npm test && rm -rf ../..', 'deny'),
        @('Bash', 'rm -rf /c/Users', 'deny'),
        @('PowerShell', 'Remove-Item -Recurse -Force *', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force .\*', 'ask'),
        @('Bash', 'rm -rf .', 'ask'),
        @('PowerShell', "Remove-Item -Recurse -Force '$project'", 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force $HOME\Documents', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force $HOME\.ssh', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force C:\Windows\System32', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force D:\backup', 'ask'),
        @('PowerShell', 'Get-ChildItem $HOME | Remove-Item -Recurse -Force', 'ask'),
        @('PowerShell', "Remove-Item -Recurse -Force (Join-Path `$env:USERPROFILE 'old-cache')", 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force .claude', 'ask'),
        @('PowerShell', 'Remove-Item -Force .git\index.lock', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse HKCU:\Software\Test', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force "$env:TEMP"', 'ask'),
        @('PowerShell', "Remove-Item -Recurse -Force '$sandbox\link'", 'ask'),
        @('Bash', 'git push --force origin main', 'ask'),
        @('Bash', 'git push -f', 'ask'),
        @('Bash', 'git push origin +main', 'ask'),
        @('PowerShell', 'git reset --hard HEAD~1', 'ask'),
        @('PowerShell', 'git clean -fdx', 'ask'),
        @('PowerShell', 'git status; git push --force', 'ask'),
        @('PowerShell', 'Remove-Item -Recurse -Force .\node_modules', 'pass'),
        @('PowerShell', 'Remove-Item -Recurse -Force build, dist', 'pass'),
        @('PowerShell', 'Remove-Item *.log', 'pass'),
        @('PowerShell', 'Remove-Item -Recurse -Force build*', 'pass'),
        @('PowerShell', 'Remove-Item -Recurse -Force src\old -ErrorAction SilentlyContinue', 'pass'),
        @('PowerShell', 'Remove-Item -Recurse -Force "$env:TEMP\claude-test-build"', 'pass'),
        @('PowerShell', '$d = "$env:TEMP\build"; Remove-Item -Recurse $d', 'pass'),
        @('Bash', 'rm -rf dist && npm run build', 'pass'),
        @('Bash', 'rm -rf /tmp/claude-test-build', 'pass'),
        @('Bash', 'rm -rf "$TEMP/claude-test-build"', 'pass'),
        @('PowerShell', 'cmd /c npm test', 'pass'),
        @('PowerShell', 'git push --force-with-lease origin feature', 'pass'),
        @('PowerShell', 'git push -u origin feature-fix', 'pass'),
        @('PowerShell', 'git reset --soft HEAD~1', 'pass'),
        @('PowerShell', 'git clean -n', 'pass')
    )
    # Log rotation: a full log is moved aside by the next decision.
    New-Item -ItemType Directory -Force "$sandbox\logs" | Out-Null
    [IO.File]::WriteAllText("$sandbox\logs\hooks.log", ('x' * 300KB))
    foreach ($c in $guardCases) {
        $r = Invoke-Hook 'guard.ps1' @{ hook_event_name = 'PreToolUse'; tool_name = $c[0]; tool_input = @{ command = $c[1] }; cwd = $project }
        $got = Get-Decision $r
        Check ('{0,-4} {1,-10} {2}' -f $c[2], $c[0], $c[1]) ($got -eq $c[2]) "got $got"
    }
    Check 'a full log is rotated to hooks.log.1' ((Test-Path "$sandbox\logs\hooks.log.1") -and (Get-Item "$sandbox\logs\hooks.log").Length -lt 100KB)
    $password = 'Sup3r' + 'S3cret9'
    [void](Invoke-Hook 'guard.ps1' @{ tool_name = 'Bash'; tool_input = @{ command = "git push --force https://bob:$password@host.invalid/r.git" }; cwd = $project })
    $log = Get-Content "$sandbox\logs\hooks.log" -Raw
    Check 'logged commands hide credentials' ($log -match '\*\*\*@host\.invalid' -and -not $log.Contains($password))
    $out = Invoke-StuckInput 'guard.ps1'
    Check 'stuck input: guard gives up by itself and asks' ($null -ne $out -and $out -match '"permissionDecision":"ask"')

    Write-Host 'secrets.ps1'
    # Fake credentials, assembled at run time so this file never matches a pattern itself.
    $fakes = [ordered]@{
        'AWS access key'          = 'AKIA' + 'Q3ZW7' + 'ABCDEFGH123'
        'GitHub token'            = 'ghp_' + ('aB3' * 12)
        'private key'             = '-----BEGIN ' + 'RSA PRIVATE KEY-----'
        'Anthropic or OpenAI key' = 'sk-' + 'ant-' + ('Ab3x' * 10)
        'password in a URL'       = 'postgres://app:' + 'S3cretPassw0rd' + '@db.internal:5432/app'
        'hard-coded password'     = 'db_password = "' + 'Tr0ub4dor3xyz9' + '"'
    }
    foreach ($kind in $fakes.Keys) {
        $r = Invoke-Hook 'secrets.ps1' @{ tool_name = 'Write'; tool_input = @{ file_path = "$project\src\config.py"; content = "x = 1`n$($fakes[$kind])`n" } }
        Check "Write with a $kind is denied" ((Get-Decision $r) -eq 'deny' -and $r.Out.Contains($kind)) $r.Out
        Check "the deny message does not repeat the $kind" (-not $r.Out.Contains($fakes[$kind]))
    }
    $r = Invoke-Hook 'secrets.ps1' @{ tool_name = 'Edit'; tool_input = @{ file_path = "$project\app.js"; old_string = 'a'; new_string = "const t = '$($fakes['GitHub token'])'" } }
    Check 'Edit adding a token is denied' ((Get-Decision $r) -eq 'deny')
    $r = Invoke-Hook 'secrets.ps1' @{ tool_name = 'NotebookEdit'; tool_input = @{ notebook_path = "$project\n.ipynb"; new_source = "key = '$($fakes['AWS access key'])'" } }
    Check 'NotebookEdit adding a key is denied' ((Get-Decision $r) -eq 'deny')
    $allowed = [ordered]@{
        'the AWS documentation example key' = @("$project\a.py", ("k = '" + 'AKIA' + 'IOSFODNN7EXAMPLE' + "'"))
        'a key read from the environment'   = @("$project\a.py", 'api_key = os.environ["API_KEY"]')
        'a placeholder password'            = @("$project\a.py", 'password = "your-password-here"')
        'a local default database URL'      = @("$project\a.py", 'url = "postgres://postgres:postgres@localhost/db"')
        'a sample password in a test'       = @("$project\tests\test_login.py", ('password = "' + 'Hunter2Hunter2' + '"'))
        'ordinary code'                     = @("$project\a.py", "def add(a, b):`n    return a + b")
        '.env.example placeholders'         = @("$project\.env.example", "API_KEY=`nDB_PASSWORD=change_me")
    }
    foreach ($name in $allowed.Keys) {
        $r = Invoke-Hook 'secrets.ps1' @{ tool_name = 'Write'; tool_input = @{ file_path = $allowed[$name][0]; content = $allowed[$name][1] } }
        Check "Write with $name is allowed" ((Get-Decision $r) -eq 'pass') $r.Out
    }
    $out = Invoke-StuckInput 'secrets.ps1'
    Check 'stuck input: secrets gives up by itself and asks' ($null -ne $out -and $out -match '"permissionDecision":"ask"')
    $out = Invoke-StuckInput 'ponytail.ps1'
    Check 'stuck input: ponytail gives up by itself' ($null -ne $out)

    $scan = "$sandbox\scan"
    New-Item -ItemType Directory -Force "$scan\node_modules\pkg" | Out-Null
    Set-Content "$scan\app.py" ("token = '" + $fakes['GitHub token'] + "'") -Encoding ascii
    Set-Content "$scan\node_modules\pkg\x.js" ("k = '" + $fakes['AWS access key'] + "'") -Encoding ascii
    Set-Content "$scan\.env" ('SECRET=' + 'abc123') -Encoding ascii
    $r = Invoke-Hook 'secrets.ps1' '' @{} @('-Scan', $scan)
    Check 'scan finds a token and exits 1' ($r.Exit -eq 1 -and $r.Out -match 'app\.py:1: GitHub token') $r.Out
    Check 'scan never prints the value' (-not $r.Out.Contains($fakes['GitHub token']))
    Check 'scan skips node_modules' ($r.Out -notmatch 'node_modules')
    Check 'scan flags a .env file that .gitignore does not list' ($r.Out -match '\.env: \.env file is not listed in \.gitignore')
    Set-Content "$scan\.gitignore" '.env' -Encoding ascii
    Remove-Item "$scan\app.py"
    $r = Invoke-Hook 'secrets.ps1' '' @{} @('-Scan', $scan)
    Check 'a clean folder with an ignored .env passes' ($r.Exit -eq 0 -and $r.Out -match 'No secrets found') $r.Out
    $r = Invoke-Hook 'secrets.ps1' '' @{} @('-Scan', $project)
    Check 'this project has no secrets (its own test data included)' ($r.Exit -eq 0) $r.Out

    if ($git) {
        $repo = "$sandbox\repo"
        New-Item -ItemType Directory -Force $repo | Out-Null
        & $git -C $repo init -q -b main
        Set-Content "$repo\ok.py" 'print(1)' -Encoding ascii
        & $git -C $repo add ok.py
        Push-Location $repo
        try {
            $r = Invoke-Hook 'secrets.ps1' '' $gitVars @('-Staged')
            Check 'pre-commit lets clean staged files through' ($r.Exit -eq 0) $r.Out
            Set-Content "$repo\leak.py" ("k = '" + $fakes['AWS access key'] + "'") -Encoding ascii
            Set-Content "$repo\.env" 'A=1' -Encoding ascii
            & $git -C $repo add leak.py .env
            $r = Invoke-Hook 'secrets.ps1' '' $gitVars @('-Staged')
            Check 'pre-commit stops a staged key' ($r.Exit -eq 1 -and $r.Out -match 'leak\.py:1: AWS access key') $r.Out
            Check 'pre-commit stops a staged .env file' ($r.Out -match '\.env: \.env files hold secrets')
            Check 'pre-commit never prints the value' (-not $r.Out.Contains($fakes['AWS access key']))
        } finally { Pop-Location }
    } else {
        Write-Host '  skip  git is not installed: pre-commit and git map checks'
    }
} finally {
    # Remove the junction first: Windows PowerShell's Remove-Item -Recurse would follow it.
    if (Test-Path "$sandbox\link") { [IO.Directory]::Delete("$sandbox\link") }
    Remove-Item -LiteralPath $sandbox -Recurse -Force -ErrorAction SilentlyContinue
    Get-ChildItem $stateDir -Filter 'test-*' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
}
Write-Host "$script:pass passed, $script:fail failed"
exit [int]($script:fail -gt 0)
