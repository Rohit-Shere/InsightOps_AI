
from datetime import datetime, timezone

from tests.utils.state_recorder import save_test_artifacts


def test_state_recorder():

    sample_state = {
        "user_query": "Test query",
        "current_agent": "report_generator",
        "execution_status": "completed",
        "validation_status": "passed",
        "completed_agents": [
            "business_analyst",
            "statistical_analyst",
            "evidence_validator",
            "report_generator",
        ],
        "tool_calls": [],
        "tool_results": [],
        "errors": [],
        "final_answer": {
            "report_title": "Sample Report",
            "executive_summary": "Test summary",
        },
    }

    artifacts = save_test_artifacts(
        test_id="recorder_smoke_test",
        query="Test query",
        final_state=sample_state,
        started_at=datetime.now(timezone.utc),
        test_outcome="passed",
    )

    assert artifacts["final_state_path"]
    assert artifacts["report_path"]
    assert artifacts["metadata_path"]

    print("Recorder smoke test passed.")


if __name__ == "__main__":
    test_state_recorder()
