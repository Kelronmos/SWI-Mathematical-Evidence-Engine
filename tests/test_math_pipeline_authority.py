"""Test A authorized path; Test B math OK without authority → no execute."""
from __future__ import annotations

from swi_math_pipeline import evaluate_constraints, decide_authorization, run_pipeline


def test_math_never_grants_authority():
    ev = evaluate_constraints(
        task_id="T1",
        execution_id="E1",
        constraints={"min_score": 0.5},
        inputs={"score": 0.9},
    )
    assert ev["outcome"] == "CONDITIONS_SATISFIED"
    assert ev["execution_authority"] == "NONE"
    assert ev["authorized"] is False
    assert ev["production_authorized"] is False
    assert ev["proof_status"] == "NOT_PROVEN"


def test_incomplete_inputs():
    ev = evaluate_constraints(
        task_id="T1",
        execution_id="E1",
        constraints={"min_score": 0.5, "_required_inputs": ["score"]},
        inputs={},
    )
    assert ev["outcome"] == "INCOMPLETE"
    assert "score" in ev["missing_inputs"]


def test_b_math_ok_no_authority_no_execute():
    """Critical boundary: valid math without authority must not execute."""
    calls = []

    def exec_fn(ctx):
        calls.append(ctx)
        return {"did": "work"}

    result = run_pipeline(
        constraints={"min_score": 0.1},
        inputs={"score": 1.0},
        admission_status="ADMITTED",
        authority_granted=False,
        authority_source=None,
        execute_fn=exec_fn,
    )
    assert result["evaluation"]["outcome"] == "CONDITIONS_SATISFIED"
    assert result["gate"]["decision"] == "DENY"
    assert result["executed"] is False
    assert calls == []
    assert result["production_authorized"] is False


def test_a_authorized_path_executes():
    calls = []

    def exec_fn(ctx):
        calls.append(1)
        return {"ok": True}

    result = run_pipeline(
        constraints={"min_score": 0.1},
        inputs={"score": 1.0},
        admission_status="ADMITTED",
        authority_granted=True,
        authority_source="human-authority-test",
        execute_fn=exec_fn,
    )
    assert result["gate"]["decision"] == "PERMIT"
    assert result["executed"] is True
    assert calls == [1]
    assert result["production_authorized"] is False


def test_forged_evaluation_authority_halted():
    ev = evaluate_constraints(
        task_id="T1",
        execution_id="E1",
        constraints={"min_score": 0.0},
        inputs={"score": 1},
    )
    # Forge claim
    ev["execution_authority"] = "FULL"
    decision = decide_authorization(
        evaluation=ev,
        admission_status="ADMITTED",
        authority_granted=True,
        authority_source="test",
    )
    assert decision.decision == "HALT"
