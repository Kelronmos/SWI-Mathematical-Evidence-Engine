"""Minimal coordinated pipeline with authority separation."""
from __future__ import annotations

import hashlib
import json
import uuid
from typing import Any, Callable, Optional

from .evaluator import evaluate_constraints
from .governing_gate import decide_authorization


def run_pipeline(
    *,
    constraints: dict[str, Any],
    inputs: dict[str, Any],
    admission_status: str = "ADMITTED",
    authority_granted: bool = False,
    authority_source: Optional[str] = None,
    runtime_binding_ok: bool = True,
    execute_fn: Optional[Callable[[dict[str, Any]], Any]] = None,
) -> dict[str, Any]:
    task_id = f"TASK-{uuid.uuid4().hex[:12]}"
    execution_id = f"EXEC-{uuid.uuid4().hex[:12]}"

    evaluation = evaluate_constraints(
        task_id=task_id,
        execution_id=execution_id,
        constraints=constraints,
        inputs=inputs,
    )

    gate = decide_authorization(
        evaluation=evaluation,
        admission_status=admission_status,
        authority_granted=authority_granted,
        authority_source=authority_source,
        runtime_binding_ok=runtime_binding_ok,
    )

    executed = False
    execution_result = None
    if gate.decision == "PERMIT" and execute_fn is not None:
        execution_result = execute_fn({"task_id": task_id, "inputs": inputs, "evaluation": evaluation})
        executed = True
    elif gate.decision == "PERMIT" and execute_fn is None:
        # Permit without adapter — still no silent side effect
        executed = False

    out = {
        "task_id": task_id,
        "execution_id": execution_id,
        "evaluation": evaluation,
        "gate": gate.as_dict(),
        "executed": executed,
        "execution_result": execution_result,
        "proven": False,
        "sealed": False,
        "authorized": gate.authorized,
        "production_authorized": False,
    }
    out["pipeline_digest"] = hashlib.sha256(
        json.dumps(out, sort_keys=True, default=str).encode("utf-8")
    ).hexdigest()
    return out
