# Integration map for the coding preset

Reviewed on [e018ed8b99](https://github.com/nithwik-ui/deepseek-harness/tree/e018ed8b99eca2bef24dcd5299146e4e9ab002c4). Line numbers refer to that revision. This is a source inspection. The lab never replaces a running provider.

| Point | Evidence in the source | Consequence |
|---|---|---|
| Composition | packages/bundle/base/cordis.patch.yml lines 111, 154, 369–394, 418, 460, 488 | Base includes retry, JSONL persistence, goal rounds, planning, token accounting, compaction, in-process forks, checkpoint policy and reminders. Check the final overlay to know what is active. |
| Clarification | packages/bundle/web-app/presets/standard.patch.yml lines 56 and 104, packages/interaction/tool-ask-user/src/index.ts lines 29 and 101 | Standard Web mounts plan mode and a user-question tool backed by ctx.userQuestions. Test disconnected or noninteractive clients separately. |
| Selection | packages/core/agent-loop/src/agent.ts lines 304 and 635–643 | The model has been selected by pre-step. A late change in agent/request is rejected. Keep one model for the first comparison. |
| Completion | Same file lines 383–387, 415 and 497 | A serial turn-stopping event precedes another inbox check. Request-finish and turn-end are different stages. Keep verification status separate from streamed model claims. |
| Navigation | packages/lsp/tool-lsp/src/index.ts lines 49–53, packages/lsp/lsp-stdio/README.md | Confirm server configuration before relying on precise symbol queries. Keep text search as a fallback. |
| Failures | packages/guard/repeat-tool-reminder/src/index.ts lines 36–60 and packages/goal/goal-round-driver/src/index.ts lines 180–185 | Repetition warnings and goal limits do not establish correctness. Transport retries handle another class of failures. |
| History | packages/compaction/compaction-basic/src/index.ts lines 157–178 and packages/llm/token-meter/README.md | Test retention of user decisions after compaction. Record usage separately from billed spend. |
| Recovery | packages/session/session-checkpoint-policy/src/index.ts lines 53–55 and tests/crash-recovery.e2e.ts in that package | Durable intent can survive a missing result. Inspect external state before retrying. |
| File history | packages/deliverables/workspace-changes/README.md and packages/experimental/session-auto-resume/README.md | Live file comparisons and optional conversation continuation have different lifetimes. Neither guarantees durable file rollback. |
| Isolation | docs/subsystems/browser-use.md and packages/experimental/worktree/README.md | Explicitly enable one browser provider. Validate experimental worktree support on the selected host. |

## Smallest next change

Derive an opt-in coding preset from Web standard. Add an instruction to inspect project rules first and ask one question only if the answer changes scope, behavior or risk. Reuse the existing question tool. Store the answer with the task and avoid changing the base profile. A noninteractive session should report an unresolved material choice before editing. Compare the two presets on paired English and Telugu-English prompts using the same model and clean fixture copies. The present controls exercise the scorer only.
