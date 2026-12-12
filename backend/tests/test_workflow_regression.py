
from datetime import datetime, timezone

from app.agents.state import create_initial_state
from app.graph.workflow import workflow
from tests.utils.state_recorder import save_test_artifacts


USER_QUERY = "Why are customers giving low ratings?"
TEST_ID = "low_rating_delivery_investigation"


def run_regression_test():
    started_at = datetime.now(timezone.utc)

    # Start with the same initial state used by the application.
    latest_state = create_initial_state(USER_QUERY)

    exception = None
    test_outcome = "failed"
    failure_reasons = []

    print(f"\nStarting regression test: {TEST_ID}")
    print(f"Query: {USER_QUERY}\n")

    try:
        # Stream full state snapshots so we retain the latest
        # available state even if a later graph step fails.
        for state in workflow.stream(
            latest_state,
            stream_mode="values",
        ):
            latest_state = state

            current_agent = latest_state.get("current_agent", "unknown")
            execution_status = latest_state.get(
                "execution_status", "unknown"
            )

            print(
                f"Current agent: {current_agent} | "
                f"Execution status: {execution_status}"
            )

        # Check stable workflow-level expectations.
        if latest_state.get("execution_status") != "completed":
            failure_reasons.append(
                "Workflow execution did not complete."
            )

        if latest_state.get("validation_status") not in (
            "passed",
            "passed_with_warnings",
        ):
            failure_reasons.append(
                "Evidence validation did not pass."
            )

        if not latest_state.get("final_answer"):
            failure_reasons.append(
                "Final report was not generated."
            )

        if "report_generator" not in latest_state.get(
            "completed_agents", []
        ):
            failure_reasons.append(
                "Report Generator is not listed as completed."
            )

        if not failure_reasons:
            test_outcome = "passed"

    except Exception as exc:
        exception = exc
        failure_reasons.append(
            f"{type(exc).__name__}: {str(exc)}"
        )

    finally:
        # Persist artifacts regardless of success or failure.
        artifacts = save_test_artifacts(
            test_id=TEST_ID,
            query=USER_QUERY,
            final_state=latest_state,
            started_at=started_at,
            exception=exception,
            test_outcome=test_outcome,
        )

    print("\n" + "=" * 60)
    print(f"TEST OUTCOME: {test_outcome.upper()}")
    print("=" * 60)

    print(
        "Execution status:",
        latest_state.get("execution_status"),
    )
    print(
        "Validation status:",
        latest_state.get("validation_status"),
    )
    print(
        "Completed agents:",
        latest_state.get("completed_agents", []),
    )
    print(
        "Tool calls:",
        len(latest_state.get("tool_calls", [])),
    )
    print(
        "Tool results:",
        len(latest_state.get("tool_results", [])),
    )

    if failure_reasons:
        print("\nFailure reasons:")
        for reason in failure_reasons:
            print(f"- {reason}")

    print("\nSaved artifacts:")
    for artifact_name, artifact_path in artifacts.items():
        print(f"{artifact_name}: {artifact_path}")

    return test_outcome


if __name__ == "__main__":
    outcome = run_regression_test()

    if outcome != "passed":
        raise SystemExit(1)
