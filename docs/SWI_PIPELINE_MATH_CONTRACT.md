# SWI Pipeline + Mathematical Evaluation Contract

**Version:** swi.pipeline-math.v1  
**Mission:** SWI-MATH-PIPELINE-INTEGRATION  

```
MATHEMATICAL_RESULT ≠ ADMISSION ≠ AUTHORIZATION ≠ EXECUTION ≠ PROOF
DATA ≠ EVIDENCE ≠ ADMISSION ≠ AUTHORIZATION ≠ ACTION
MATCH ≠ PERMIT ≠ EXECUTE

PROVEN = NO (default)
SEALED = NO (default)
AUTHORIZED = NO (default)
PRODUCTION_AUTHORIZED = NO (default)
```

## Component responsibilities

| Component | May produce | Must not |
|-----------|-------------|----------|
| Mathematics engine | evaluation outcome, evidence refs | `execution_authority` other than `NONE` |
| Evidence registry | artifact digests, registration | claim PROVEN from hash alone |
| Orchestrator | task progression | bypass governing gate |
| Governing gate | PERMIT / DENY / HALT | trust worker-supplied AUTHORIZED=true |
| Execution adapter | side effects only after PERMIT | execute on instruction alone |

## Evaluation result fields (minimum)

- `schema`: `swi.math-evaluation.v1`
- `evaluation_id`, `task_id`, `execution_id`
- `input_digests` (map of name → SHA-256)
- `rule_version`, `engine_version`
- `outcome`: `CONDITIONS_SATISFIED` | `CONDITIONS_NOT_SATISFIED` | `INCOMPLETE` | `UNKNOWN` | `ERROR`
- `missing_inputs`, `contradictions`
- `evidence_refs`
- `output_digest` (hash of canonical evaluation body without this field if needed)
- **`execution_authority`: always `NONE`**
- `proof_status`: `NOT_PROVEN`
- `authorization_status`: `NOT_AUTHORIZED`

## Governing gate

Requires independent checks, e.g.:

1. Evaluation record present and integrity MATCH (if required by policy)
2. Admission decision from admission component (if required)
3. **Actual** authorization token/decision from authority path — not from evaluation JSON
4. Runtime binding match (if required)

Worker field `AUTHORIZED=true` inside evaluation is **ignored** and treated as forged claim.

## Pipeline sequence

```
TASK → INPUT VALIDATE → HASH → MATH EVAL → ADMISSION →
GOVERNING AUTH → RUNTIME BIND → EXECUTE (iff PERMIT) →
RESULT VALIDATE → ARTIFACT REGISTER → TRACE
```

Missing/UNKNOWN/INCOMPLETE required steps → no execution.
