# Working in Vein

Read `docs/architecture.md` first. Load the `blood` skill before writing Blood.

## Rules

- Vein uses only its own public API. A generator that needs a private door means the API is missing something.
- The core never mentions Minecraft or Marrow. Only `integrations/` does.
- Same seed, config and mod set give the same world, on any thread count and in any cube order. Test it.
- Every stage draws from its own named random stream. Adding a stage never moves another stage's output.
- Hot loops do not allocate, and a `@budget(max_heap_allocs: 0)` test holds each one to it. Measure before and after a speed change.
- Small files, one purpose each, clear names, no dead code. Every `pub` item has a one-line `///`. Other comments only say what the code cannot.
- `integrations/marrow` also follows the Definition of Done in Marrow's own `AGENTS.md`: simulated-host tests, real-game tests with failures, saved reference pictures.
- No new `.md` files. Put a contract in types and a rule in a test.
- A few general primitives, not one-off features.
- A number an owner might want to change is a config knob with a default, a range and one line of help.
- Never remove or break another mod's content silently. Report it.

## Commands

    blood test NAME      while working
    blood run --release vein.tool.main -- map view=relief size=512 step=16 out=out/a.png     a picture from above
    blood run --release vein.tool.main -- slice size=1024 step=4 out=out/b.png               a cut through the world
    blood run --release vein.tool.main -- speed x=0 z=0                                      time for each scale against its budget
    blood run --release vein.tool.main -- knobs                                              every setting
    blood run --release vein.preview.main -- port=3400                                       the live page, on this computer only

Before you finish, all of these pass, and the two pictures are the same file:

    blood check && blood lint && blood test --all-reaching
    blood build --release vein.tool.main -o out/vein
    out/vein map size=256 out=out/many.png
    BLOOD_THREADS=1 out/vein map size=256 out=out/one.png
    out/vein speed

Look at the pictures you make. A stage that passes its tests and looks dull is not finished.

Each worktree has its own `.blood` store.

## Waiting for a log message on Windows

When a game action has a reliable completion message, wait for that message
in the same shell call instead of sleeping a fixed number of seconds and
starting another shell to check the log. Use a fresh log or a marker unique
to this action. For a quiet log where the message stays in the last 40 lines,
set `$log` and `$marker` before triggering the action, then run:

    $timer = [Diagnostics.Stopwatch]::StartNew()
    while ($true) {
        $tail = Get-Content -LiteralPath $log -Tail 40 -ErrorAction Stop
        if ($tail | Select-String -SimpleMatch -CaseSensitive -Pattern $marker) { break }
        if ($timer.Elapsed.TotalSeconds -ge 30) {
            $tail
            throw "Timed out waiting for $marker"
        }
        Start-Sleep -Milliseconds 100
    }

For busy logs, follow new output from the action's start offset. For builds,
wait on the command itself and check its exit code. A log line alone cannot
verify a rendered frame or a game interaction.

## Finishing a job

One job per branch, only the paths that job owns. Commit early and often. Rebase on `origin/main`,
run the checks above, open a PR, merge it when green. A change to `api/` goes through the lead thread first.
