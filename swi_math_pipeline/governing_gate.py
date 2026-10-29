"""Governing authorization gate — independent of math evaluation.

Ignores worker-supplied authorized=true on evaluation records.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Optional


@dataclass
class ExecutionDecision:
    decision: str  # PERMIT | DENY | HALT
    reason: str
    authorized: bool = False
    production_authorized: bool = False
    proven: bool = False
    sealed: bool = False

    def as_dict(self) -> dict[str, Any]:
        return {
            "decision": self.decision,
            "reason": self.reason,
            "authorized": self.authorized,
            "production_authorized": False,
            "proven": False,
            "sealed": False,
        }


def decide_authorization(
    *,
    evaluation: dict[str, Any],
    admission_status: str = "NOT_ADMITTED",
    authority_granted: bool = False,
    authority_source: Optional[str] = None,
    runtime_binding_ok: bool = True,
    require_math_satisfied: bool = True,
) -> ExecutionDecision:
    """Independent gate.

    authority_granted must come from an external authority path — never from
    evaluation['authorized'] or evaluation['execution_authority'].
    """
    # Strip/ignore self-asserted authority on evaluation
    if evaluation.get("execution_authority") not in (None, "NONE"):
        return ExecutionDecision(
            "HALT",
            "evaluation attempted non-NONE execution_authority — forged authority claim",
        )
    if evaluation.get("authorized") is True:
        # Treat as suspicious claim; do not permit on this alone
        pass

    if require_math_satisfied and evaluation.get("outcome") != "CONDITIONS_SATISFIED":
        return ExecutionDecision(
            "DENY",
            f"mathematical outcome not satisfied: {evaluation.get('outcome')}",
        )

    if admission_status not in ("ADMITTED", "NOT_REQUIRED"):
        return ExecutionDecision("DENY", f"admission not admitted: {admission_status}")

    if not runtime_binding_ok:
        return ExecutionDecision("DENY", "runtime binding failed")

    if not authority_granted:
        return ExecutionDecision(
            "DENY",
            "valid authority not established (math success does not grant authority)",
        )

    if not authority_source:
        return ExecutionDecision("DENY", "authority_source missing")

    return ExecutionDecision(
        "PERMIT",
        f"authority granted via {authority_source}",
        authorized=True,
    )
