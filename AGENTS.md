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

## Reading related source files

Once you know the files you need, group independent reads into one shell call.
On Windows, starting PowerShell for each file can cost more than reading it.
For example, to trace a map request, run this whole block in one call:

    foreach ($file in 'tools/vein/main.blood','tools/vein/options.blood','tools/render/map.blood') {
        "== $file =="
        Get-Content -LiteralPath $file -TotalCount 60 -ErrorAction Stop
    }

Keep the output small enough to read. When the next file depends on what you
find, wait for the result before choosing it.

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

## Finishing a job

One job per branch, only the paths that job owns. Commit early and often. Rebase on `origin/main`,
run the checks above, open a PR, merge it when green. A change to `api/` goes through the lead thread first.
