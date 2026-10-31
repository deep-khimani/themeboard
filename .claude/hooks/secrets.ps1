# Secret scanner with three entry points:
#   hook    (no arguments)  PreToolUse for Write, Edit and NotebookEdit: denies writing text that
#                           looks like a real credential into any file, so keys end up in
#                           environment variables or a git-ignored .env file instead of in code.
#   scan    -Scan <folder>  used by /prod-check: prints file:line and the kind of secret, never
#                           the value, and exits 1 when it finds any.
#   commit  -Staged         git pre-commit hook (.githooks/pre-commit): the same check on the
#                           staged files, plus no .env files; exits 1 to stop the commit.
# Patterns are well-known key formats plus hard-coded passwords; example and placeholder values
# are ignored. When the hook itself fails it asks, and settings.json blocks the write if the hook
# cannot run at all.
# shortcut: pattern matching, not entropy analysis; secrets written by shell commands are not
# seen. Add a full scanner such as gitleaks if this project ever gets a CI pipeline.

param([string]$Scan, [switch]$Staged)

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\lib.ps1"

# A (?<v>...) group marks the value to test against the placeholder list.
$Patterns = [ordered]@{
    'private key'             = '-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----'
    'AWS access key'          = '\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b'
    'GitHub token'            = '\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b'
    'GitLab token'            = '\bglpat-[A-Za-z0-9_-]{20,}\b'
    'Slack token'             = '\bxox[abposr]-[A-Za-z0-9-]{10,}\b'
    'Slack webhook'           = 'https://hooks\.slack\.com/services/[A-Za-z0-9/]{20,}'
    'Stripe live key'         = '\b[rs]k_live_[A-Za-z0-9]{20,}\b'
    'Google API key'          = '\bAIza[0-9A-Za-z_-]{35}\b'
    'Anthropic or OpenAI key' = '\bsk-(?:ant-|proj-|svcacct-)?(?=[A-Za-z0-9_-]*[0-9])(?=[A-Za-z0-9_-]*[A-Z])[A-Za-z0-9_-]{32,}\b'
    'npm token'               = '\bnpm_[A-Za-z0-9]{36}\b'
    'PyPI token'              = '\bpypi-[A-Za-z0-9_-]{50,}\b'
    'Hugging Face token'      = '\bhf_[A-Za-z0-9]{34,}\b'
    'SendGrid key'            = '\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b'
    'Azure storage key'       = 'AccountKey=[A-Za-z0-9+/=]{60,}'
    'password in a URL'       = '\b[a-z][a-z0-9+.-]{0,20}://[^/\s:@''"]{1,256}:(?<v>[^/\s@''"]{3,256})@[^\s''"]+'
    'hard-coded password'     = '(?i)(?<![\w.-])[\w.-]{0,40}(?:password|passwd|pwd|secret|api_?key|access_?token|auth_?token|client_?secret|private_?key)[\w.-]{0,40}\s*[:=]\s*[''"](?<v>[^''"\s]{8,})[''"]'
}
# Bounded quantifiers plus a timeout keep a huge one-line file from stalling a scan.
$Compiled = [ordered]@{}
foreach ($kind in $Patterns.Keys) { $Compiled[$kind] = [regex]::new($Patterns[$kind], 'None', [TimeSpan]::FromSeconds(2)) }
$Placeholder = '(?i)example|sample|dummy|fake|placeholder|changeme|change_me|your[_-]|xxx|<|>|\$\{|\{\{|%\w+%|\$env:|process\.env|os\.environ|getenv|redacted|\*\*\*'

function Find-Secrets([string]$Text, [string]$Path) {
    # Kind and line of each likely secret in $Text; never the value itself.
    $isTest = $Path -match '(^|[\\/])(tests?|__tests__|spec|fixtures?)[\\/]|[._-](test|spec)\.\w+$'
    foreach ($kind in $Compiled.Keys) {
        # Test files may hold sample passwords; real key formats still count there.
        if ($isTest -and $kind -in 'hard-coded password', 'password in a URL') { continue }
        foreach ($m in $Compiled[$kind].Matches($Text)) {
            $value = if ($m.Groups['v'].Success) { $m.Groups['v'].Value } else { $m.Value }
            if ($value -match $Placeholder) { continue }
            # A URL is not a password, and a short one with no digit ("postgres", "app-secret")
            # is a default, not a leak.
            if ($m.Groups['v'].Success -and ($value -match '://' -or ($value.Length -lt 16 -and $value -notmatch '\d'))) { continue }
            [pscustomobject]@{ Kind = $kind; Line = ($Text.Substring(0, $m.Index) -split "`n").Count }
        }
    }
}

function Write-Decision([string]$Decision, [string]$Reason, [string]$File) {
    Write-HookLog 'secrets' "$Decision | $File | $Reason"
    $output = @{ hookSpecificOutput = @{ hookEventName = 'PreToolUse'; permissionDecision = $Decision; permissionDecisionReason = $Reason } }
    Write-Out ($output | ConvertTo-Json -Compress)
    exit 0
}

if ($Staged) {
    # Fails closed: if git cannot be read, the commit stops too (git commit --no-verify skips it).
    $findings = [Collections.Generic.List[string]]::new()
    try {
        $rows = @(& git -c core.quotepath=off diff --cached --numstat --no-renames --diff-filter=ACM)
        if ($LASTEXITCODE) { throw "git diff exited with $LASTEXITCODE" }
        foreach ($row in $rows) {
            $added, $deleted, $name = $row -split "`t", 3
            if ($name -match '(^|/)\.env(\.[^/]+)?$' -and $name -notmatch '\.(example|sample|template)$') {
                $findings.Add("${name}: .env files hold secrets and must not be committed")
                continue
            }
            if ($added -eq '-') { continue }   # binary
            $text = (& git -c core.quotepath=off show ":$name") -join "`n"
            if ($LASTEXITCODE) { throw "git show :$name exited with $LASTEXITCODE" }
            foreach ($f in Find-Secrets $text $name) { $findings.Add("${name}:$($f.Line): $($f.Kind)") }
        }
    } catch {
        "secrets.ps1 could not check the staged files ($_), so the commit was stopped."
        exit 1
    }
    if ($findings.Count) {
        'Commit stopped: possible secrets in the staged files (values are not shown):'
        $findings
        'Move each value into an environment variable or a git-ignored .env file, then stage again.'
        exit 1
    }
    exit 0
}

if (-not $Scan) {
    try {
        $raw = Read-HookInput
        if (-not "$raw".Trim()) { Write-Decision 'ask' 'secrets.ps1 got no input to check, so review this write yourself.' '' }
        $in = ($raw | ConvertFrom-Json).tool_input
        $file = [string]$in.file_path + [string]$in.notebook_path
        $found = @(Find-Secrets (@($in.content, $in.new_string, $in.new_source) -join "`n") $file)
        if ($found) {
            $kinds = ($found.Kind | Select-Object -Unique) -join ', '
            Write-Decision 'deny' ("Blocked by .claude/hooks/secrets.ps1: this would write a $kinds into $file. " +
                'Read the value from an environment variable instead, keep the real value in a .env file that git ignores, ' +
                'and put a placeholder in .env.example. Claude cannot read .env files in this project.') $file
        }
    } catch {
        Write-Decision 'ask' "secrets.ps1 failed ($_), so review this write yourself. Details: .claude/logs/hooks.log" $file
    }
    exit 0
}

# Scan mode.
$root = [IO.Path]::GetFullPath($Scan).TrimEnd('\', '/')
$skipDirs = '^(\.git|node_modules|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|target|logs)$'
$findings = [Collections.Generic.List[string]]::new()
$envFiles = [Collections.Generic.List[string]]::new()
$queue = [Collections.Generic.Queue[IO.DirectoryInfo]]::new()
$queue.Enqueue([IO.DirectoryInfo]::new($root))
while ($queue.Count) {
    $dir = $queue.Dequeue()
    try { $entries = @($dir.EnumerateFileSystemInfos()) } catch { $findings.Add("$($dir.FullName): could not be read ($($_.Exception.Message))"); continue }
    foreach ($entry in $entries) {
        if ($entry -is [IO.DirectoryInfo]) {
            if ($entry.Name -notmatch $skipDirs) { $queue.Enqueue($entry) }
            continue
        }
        $rel = $entry.FullName.Substring($root.Length + 1)
        # .env files exist to hold secrets; they only have to stay out of git.
        if ($entry.Name -match '^\.env(\..+)?$' -and $entry.Name -notmatch '\.(example|sample|template)$') { $envFiles.Add($rel); continue }
        # Skip big files and online-only OneDrive files (offline / recall attributes), which reading would download.
        if ($entry.Length -gt 1MB -or ([int]$entry.Attributes -band 0x441000)) { continue }
        try { $text = [IO.File]::ReadAllText($entry.FullName) } catch { continue }
        if ($text.IndexOf([char]0) -ge 0) { continue }   # binary
        foreach ($f in Find-Secrets $text $rel) { $findings.Add("${rel}:$($f.Line): $($f.Kind)") }
    }
}
if ($envFiles.Count) {
    $gitignore = Join-Path $root '.gitignore'
    $ignored = (Test-Path -LiteralPath $gitignore) -and (Select-String -LiteralPath $gitignore -Pattern '^\s*/?\.env' -Quiet)
    if (-not $ignored) { foreach ($e in $envFiles) { $findings.Add("${e}: .env file is not listed in .gitignore") } }
}
if ($findings.Count) {
    "Possible secrets ($($findings.Count)); values are not shown:"
    $findings
    exit 1
}
"No secrets found in $root."
exit 0
