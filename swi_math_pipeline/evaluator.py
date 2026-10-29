"""Deterministic constraint evaluator.

Always sets execution_authority = NONE.
Does not admit, authorize, or execute.
"""
from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

ENGINE_VERSION = "math-pipeline-0.1.0"
RULE_VERSION = "demo-constraints-1.0"
SCHEMA = "swi.math-evaluation.v1"


def _sha256_canonical(obj: Any) -> str:
    raw = json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def _sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def evaluate_constraints(
    *,
    task_id: str,
    execution_id: str,
    constraints: dict[str, Any],
    inputs: dict[str, Any],
    required_keys: Optional[list[str]] = None,
) -> dict[str, Any]:
    """Evaluate simple numeric/equality constraints.

    constraints example:
      {"min_score": 0.8, "required_flag": True, "equals": {"status": "READY"}}
    inputs: values to check.
    """
    required_keys = required_keys or list(constraints.keys())
    missing: list[str] = []
    contradictions: list[str] = []
    input_digests: dict[str, str] = {}

    for key, value in inputs.items():
        if isinstance(value, (bytes, bytearray)):
            input_digests[key] = _sha256_bytes(bytes(value))
        else:
            input_digests[key] = _sha256_canonical(value)

    for key in required_keys:
        if key not in inputs and key not in ("min_score", "required_flag", "equals"):
            # required_keys may list constraint names; input keys are separate
            pass

    # Required input keys declared on constraints._required_inputs
    for rk in constraints.get("_required_inputs") or []:
        if rk not in inputs:
            missing.append(rk)

    outcome = "CONDITIONS_SATISFIED"

    if missing:
        outcome = "INCOMPLETE"
    else:
        if "min_score" in constraints:
            score = inputs.get("score")
            if score is None:
                missing.append("score")
                outcome = "INCOMPLETE"
            elif not isinstance(score, (int, float)):
                contradictions.append("score_not_numeric")
                outcome = "CONDITIONS_NOT_SATISFIED"
            elif float(score) < float(constraints["min_score"]):
                contradictions.append("score_below_minimum")
                outcome = "CONDITIONS_NOT_SATISFIED"

        if "required_flag" in constraints:
            flag = inputs.get("flag")
            if flag is None:
                missing.append("flag")
                outcome = "INCOMPLETE" if outcome != "CONDITIONS_NOT_SATISFIED" else outcome
            elif bool(flag) is not bool(constraints["required_flag"]):
                contradictions.append("flag_mismatch")
                outcome = "CONDITIONS_NOT_SATISFIED"

        if "equals" in constraints and isinstance(constraints["equals"], dict):
            for k, expected in constraints["equals"].items():
                if k not in inputs:
                    missing.append(k)
                    outcome = "INCOMPLETE" if outcome == "CONDITIONS_SATISFIED" else outcome
                elif inputs[k] != expected:
                    contradictions.append(f"equals_mismatch:{k}")
                    outcome = "CONDITIONS_NOT_SATISFIED"

    body = {
        "schema": SCHEMA,
        "evaluation_id": str(uuid.uuid4()),
        "task_id": task_id,
        "execution_id": execution_id,
        "input_digests": input_digests,
        "rule_version": RULE_VERSION,
        "engine_version": ENGINE_VERSION,
        "outcome": outcome,
        "missing_inputs": missing,
        "contradictions": contradictions,
        "evidence_refs": [],
        "created_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        # CRITICAL: mathematics never grants authority
        "execution_authority": "NONE",
        "proof_status": "NOT_PROVEN",
        "authorization_status": "NOT_AUTHORIZED",
        "proven": False,
        "sealed": False,
        "authorized": False,
        "production_authorized": False,
    }
    body["output_digest"] = _sha256_canonical({k: v for k, v in body.items() if k != "output_digest"})
    return body
