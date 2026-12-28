# From the worktree root, after building vein.tool.main in release mode.
param([Parameter(Mandatory)][string]$Tool,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference = 'Stop'
$Tool = (Resolve-Path $Tool).Path
$repo = (Resolve-Path "$PSScriptRoot/..").Path
$dir = (New-Item -Type Directory -Path $Output -Force).FullName
Push-Location $repo
try {
    foreach ($site in 'valley,-960,448','snow,-64200,-43200','inlet,1664,38528') {
        $name,$x,$z = $site.Split(',')
        $options = @("x=$x","z=$z",'seed=1','size=512','profile=experiments/benches.toml')
        & $Tool corridor @options "out=$dir/$name.bin" | Tee-Object "$dir/$name.time"
        if ($LASTEXITCODE) { throw 'Cost volume failed' }
        & $Tool map step=1 @options "out=$dir/$name-relief.png"
        if ($LASTEXITCODE) { throw 'Relief map failed' }
        node experiments/verify.mjs "$dir/$name.bin" --exhaustive | Tee-Object "$dir/$name.result"
        if ($LASTEXITCODE) { throw 'Optimality check failed' }
    }
    Set-Location $dir
    node "$repo/experiments/atlas.mjs"
    if ($LASTEXITCODE) { throw 'Interactive map failed' }
} finally {
    Pop-Location
}
