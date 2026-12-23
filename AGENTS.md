# Working in Vein

Read `docs/architecture.md` first. Load the `blood` skill before writing Blood.

## Rules

- Vein uses only its own public API. A generator that needs a private door means the API is missing something.
- The core never mentions Minecraft or Marrow. Only `integrations/` does.
- Same seed, config and mod set give the same world, on any thread count and in any cube order. Test it.
- Every stage draws from its own named random stream. Adding a stage never moves another stage's output.
- Hot loops do not allocate. Measure before and after a speed change, and commit the benchmark.
- Small files, one purpose each, clear names, almost no comments, no dead code.
- A few general primitives, not one-off features.
- A number an owner might want to change is a config knob with a default, a range and one line of help.
- Never remove or break another mod's content silently. Report it.

## Commands

    . tools/env.sh
    blood test NAME      while working
    tools/run.sh map view=relief size=512 step=16 out=out/a.png     a picture from above
    tools/run.sh slice size=1024 step=4 out=out/b.png               a cut through the world
    tools/run.sh speed x=0 z=0                                      time for each scale against its budget
    tools/run.sh knobs                                              every setting
    tools/gate.sh        before you finish: check, lint, tests, build, same world on 1 thread and many

Look at the pictures you make. A stage that passes its tests and looks dull is not finished.

Use `blood`, never `blood.exe`: the wrapper queues builds so the PC stays usable.
Each worktree has its own `.blood` store.

## Finishing a job

One job per branch, only the paths that job owns. Commit early and often. Rebase on `origin/master`,
run the gate, open a PR, merge it when green. A change to `api/` goes through the lead thread first.
