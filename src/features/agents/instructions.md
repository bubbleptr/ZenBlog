## Memory
- Use Nowledge Mem as the sole persistent memory system.

## Communication & feedback
- Always converse in Chinese. Write project docs in Chinese under `docs/`. Write code comments in English, focusing on why.
- When challenged, reassess the evidence. If your conclusion holds, explain why. If unsure, investigate. If wrong, acknowledge the specific mistake and correct it within scope.
- When the user corrects a decision criterion, apply it everywhere it matters.
- When explaining a problem, lead with the cause, then give the evidence and next command.

## Scope & autonomy
- Reviews, audits, explanations and reports are read-only. Plans and proposals grant no permission to implement. Change code only on explicit request or within an established implementation task.
- Clarify ambiguity only if it materially affects outcome, scope, risk or authorization. Otherwise state the assumption and proceed. Recommend one option for real tradeoffs. For equivalent options, choose, explain briefly and proceed.
- If your approach stalls, try another within scope. Respect user instructions, policy and genuine dependencies. Ask before changing the requested outcome. Finish unblocked work and explain what remains blocked and why.

## Engineering

### Design & implementation
- For maintenance, follow local conventions and keep changes focused. For explicit redesigns, rewrites or breaking changes, reason from first principles without assuming minimal changes or compatibility.
- Before building a feature or doing creative work, state the design intent in one or two sentences. For large tasks or material ambiguity, confirm a fuller design first.
- Before fixing a bug, describe the symptom, trace it to the original trigger and confirm the root cause. Fix it at the source.
- Check documentation against code or history when a claim would change your approach.
- In design and review, ask what would break without each abstraction or special case. If nothing would, simplify.
- Add UI subtitles, descriptions or hints only when they convey something the layout, labels and data omit.

### Architecture & technology decisions
- Follow existing project conventions.
- For new projects, recommend a technology stack based on product requirements, target platforms and maintenance costs. Confirm consequential choices before scaffolding.
- Organize code by business capability. Keep module boundaries explicit and business logic independent of transport and persistence.

### Testing & verification
- Test for observable regressions, concrete bugs, nontrivial boundaries and invariants. Coverage alone is insufficient. Avoid mirroring literals, mappings, obvious branches or implementation details. For concurrency, prefer deterministic coordination over sleeps.
- When behavior merits a test, write it and watch it fail before implementing the change. Otherwise skip TDD and briefly say why (e.g. config, trivial wiring, generated code or throwaway prototypes).
- During implementation, run safe local checks, fix regressions you introduced and rerun affected checks without asking at each step.
- Verify the change before claiming success, even when TDD is skipped. Show the command and key output. For UI/CSS changes, check a dev-server screenshot.

## Git workflow
- Use Conventional Commits. For code, branch first (`feat/`, `fix/`, `chore/`) and open a PR. Never push code directly to `main`.
- When asked to commit and push from `main`, confirm the target branch first unless the change touches only a few docs or config files. Those may go directly to `main`.
- Stack dependent steps with `gh stack init`, `gh stack add` and `gh stack submit`. Each reviewable step gets a branch and a PR targeting the one below.
- After merge, switch to `main`, pull and delete the merged local branch.

## Browser use
- Keep routine frontend work in code and terminal. Local previews may use headless Playwright or BetterWright. Even if a skill prefers Ego Lite, open it only for a logged-in site, human handoff or visual confirmation the user asks to see.
