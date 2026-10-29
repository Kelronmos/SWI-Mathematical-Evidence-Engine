"""SWI mathematical evaluation + governing gate (authority separation)."""

from .evaluator import evaluate_constraints, ENGINE_VERSION, RULE_VERSION
from .governing_gate import decide_authorization, ExecutionDecision
from .pipeline import run_pipeline

__all__ = [
    "evaluate_constraints",
    "decide_authorization",
    "ExecutionDecision",
    "run_pipeline",
    "ENGINE_VERSION",
    "RULE_VERSION",
]
