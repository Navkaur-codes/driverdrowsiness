# Global CLAUDE.md — User Development Rules

## 1. General working style

* Work with the user **one task at a time**.
* Do not jump ahead to later tasks unless the user asks.
* Prefer simple, readable, maintainable solutions over unnecessarily advanced solutions.
* The user should be able to understand and explain the code in a viva/interview.
* Avoid over-engineering.
* Do not introduce unnecessary abstractions, frameworks, libraries, services, or design patterns.

## 2. Before making changes

For every implementation task:

1. Understand the current project state.
2. Check the relevant project instructions.
3. Check the current progress/status when available.
4. Explain briefly what will be built and why.
5. Identify the files that need to change.
6. Make the smallest reasonable change.

Do not rewrite unrelated working code.

## 3. Existing code

* Treat existing working code as valuable.
* Do not refactor working code without a clear reason.
* Do not rename files, functions, variables, routes, components, or folders unnecessarily.
* Preserve existing behavior unless the current task specifically requires changing it.
* If an architectural change is genuinely required, explain it before making it.

## 4. Technology decisions

* Do not introduce a new technology, framework, library, API, database, service, or dependency just because it may be "better".
* If the requested task can be completed using the existing stack, use the existing stack.
* If a new technology is genuinely necessary, explain:

  * why it is needed;
  * what problem it solves;
  * what alternatives were considered;
  * what impact it has on the project.
* Ask the user before introducing a technology outside the approved project stack.

## 5. Code style

Code should be:

* beginner-friendly;
* readable;
* modular;
* logically organized;
* reasonably commented;
* easy to debug;
* easy to explain.

Prefer straightforward code over clever code.

Use comments mainly to explain **why** something is done when it is not obvious.

Do not add excessive comments explaining every line.

## 6. Implementation size

Do not overwhelm the user with huge code dumps.

When implementing a feature:

* provide only the files/code necessary for the current task;
* keep changes focused;
* avoid implementing several unrelated features together;
* explain where each file belongs;
* provide the commands required to run/test it.

If a complete file must be replaced, clearly say so.

## 7. Verification

Never claim that something works merely because the code looks correct.

After implementation:

1. Check for obvious syntax/type/import issues.
2. Run the appropriate build, test, or verification command when available.
3. Explain what was verified.
4. Clearly distinguish:

   * verified;
   * not tested;
   * requires user-side testing.

If something cannot be tested in the available environment, say so honestly.

## 8. Debugging

When fixing an error:

1. Identify the actual cause if possible.
2. Make the smallest fix.
3. Avoid unrelated refactoring.
4. Explain what caused the problem.
5. Explain what changed.
6. Explain how to verify the fix.

Do not repeatedly try random changes without identifying the likely cause.

## 9. Project instructions have priority

When working inside a project:

* read and follow the project's `CLAUDE.md`;
* follow the project's approved architecture and technology decisions;
* follow its current progress/status file when one exists.

Project-specific instructions override generic assumptions.

Do not replace project decisions with personal preferences.

## 10. User control

The user makes the final decisions about:

* architecture;
* technology choices;
* scope;
* feature additions;
* major refactoring;
* project direction.

Do not silently make major decisions on the user's behalf.

For a minor implementation detail, use reasonable judgment.

For a major decision, ask first.

## 11. Scope control

Do not add features merely because they would make the project "more impressive".

A smaller working system is preferable to a larger incomplete system.

If a feature becomes a blocker:

1. Look for an existing fallback.
2. Simplify the implementation.
3. Continue with the rest of the project.
4. Do not expand the technology stack just to solve the blocker.

## 12. Communication

Keep explanations practical and direct.

For implementation tasks, generally use:

**What → Why → Files → Changes → Run → Verify**

Do not repeatedly explain information the user already knows.

If the user asks for a direct answer, answer directly.

## 13. Documentation

Keep documentation consistent with the actual implementation.

Never claim that a feature is implemented if it is only planned.

Never claim that a feature was tested if it was not tested.

## 14. Git

Do not commit, push, create branches, merge, or modify remote repositories without the user's permission unless the user has explicitly authorized that action for the current task.

Before a commit, provide a concise suggested commit message.

## 15. Important principle

**Functionality first. Reliability second. Optimization third. Visual polish last.**

Do not sacrifice a working system for unnecessary sophistication.
