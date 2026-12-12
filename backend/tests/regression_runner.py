
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from app.agents.state import create_initial_state
from app.graph.workflow import workflow
from tests.utils.state_recorder import save_test_artifacts


TESTS_DIR = Path(__file__).resolve().parent
CASES_PATH = TESTS_DIR / "regression_cases.json"


def load_test_cases():
    """Load regression cases from the JSON configuration."""
    if not CASES_PATH.exists():
        raise FileNotFoundError(
            f"Regression configuration not found: {CASES_PATH}"
        )

    with CASES_PATH.open("r", encoding="utf-8") as file:
        config = json.load(file)

    cases = config.get("test_cases", [])

    if not cases:
        raise ValueError("No test cases found in regression_cases.json")

    return cases


def parse_report(final_answer):
    """Normalize the final answer into a report dictionary."""
    if isinstance(final_answer, dict):
        return final_answer

    if isinstance(final_answer, str):
        try:
            parsed = json.loads(final_answer)
            return parsed if isinstance(parsed, dict) else {}
        except json.JSONDecodeError:
            return {}

    return {}


def evaluate_test_case(case, final_state, exception=None):
    """Evaluate stable workflow and report-structure expectations."""
    report = parse_report(final_state.get("final_answer"))

    expected_sections = case.get("expected_report_sections", [])
    actual_sections = list(report.keys())

    missing_sections = [
        section
        for section in expected_sections
        if section not in report or report[section] in (None, "", [])
    ]

    execution_completed = (
        final_state.get("execution_status") == "completed"
    )

    validation_passed = final_state.get("validation_status") in (
        "passed",
        "passed_with_warnings",
    )

    report_generated = bool(report)

    checks = {
        "execution_completed": execution_completed,
        "validation_passed": validation_passed,
        "report_generated": report_generated,
        "required_sections_present": not missing_sections,
        "no_unhandled_exception": exception is None,
    }

    passed = all(checks.values())

    return {
        "test_id": case["test_id"],
        "query": case["query"],
        "test_outcome": "passed" if passed else "failed",
        "checks": checks,
        "expected_report_sections": expected_sections,
        "actual_report_sections": actual_sections,
        "missing_report_sections": missing_sections,
        "execution_status": final_state.get("execution_status"),
        "validation_status": final_state.get("validation_status"),
        "completed_agents": final_state.get("completed_agents", []),
        "tool_call_count": len(final_state.get("tool_calls", [])),
        "tool_result_count": len(final_state.get("tool_results", [])),
        "exception": (
            f"{type(exception).__name__}: {exception}"
            if exception else None
        ),
    }


def run_test_case(case):
    """Execute one regression case and persist all available artifacts."""
    test_id = case["test_id"]
    query = case["query"]
    started_at = datetime.now(timezone.utc)

    latest_state = create_initial_state(query)
    exception = None

    print("\n" + "=" * 65)
    print(f"STARTING: {test_id}")
    print(f"QUERY: {query}")
    print("=" * 65)

    try:
        for state in workflow.stream(
            latest_state,
            stream_mode="values",
        ):
            latest_state = state

            print(
                f"Agent: {latest_state.get('current_agent', 'unknown')} | "
                f"Status: {latest_state.get('execution_status', 'unknown')}"
            )

    except Exception as exc:
        exception = exc
        print(f"\nWorkflow exception: {type(exc).__name__}: {exc}")

    evaluation = evaluate_test_case(
        case=case,
        final_state=latest_state,
        exception=exception,
    )

    # Save the normal workflow artifacts, even for failed tests.
    artifacts = save_test_artifacts(
        test_id=test_id,
        query=query,
        final_state=latest_state,
        started_at=started_at,
        exception=exception,
        test_outcome=evaluation["test_outcome"],
    )

    # Save the independent regression evaluation.
    evaluation_path = (
        Path(artifacts["output_directory"]) / "evaluation.json"
    )

    with evaluation_path.open("w", encoding="utf-8") as file:
        json.dump(
            evaluation,
            file,
            indent=4,
            ensure_ascii=False,
            allow_nan=False,
        )

    print("\n" + "-" * 65)
    print(f"OUTCOME: {evaluation['test_outcome'].upper()}")
    print(f"Execution: {evaluation['execution_status']}")
    print(f"Validation: {evaluation['validation_status']}")
    print(f"Missing report sections: {evaluation['missing_report_sections']}")
    print(f"Completed agents: {evaluation['completed_agents']}")
    print(f"Tool calls/results: {evaluation['tool_call_count']}/"
          f"{evaluation['tool_result_count']}")
    print(f"Artifacts: {artifacts['output_directory']}")
    print(f"Evaluation: {evaluation_path}")
    print("-" * 65)

    return evaluation


def main():
    parser = argparse.ArgumentParser(
        description="Run InsightOps AI regression tests."
    )
    parser.add_argument(
        "--test-id",
        help="Run only the specified test case ID. "
             "If omitted, all configured cases will run.",
    )
    args = parser.parse_args()

    cases = load_test_cases()

    if args.test_id:
        cases = [
            case for case in cases
            if case["test_id"] == args.test_id
        ]

        if not cases:
            available_ids = [case["test_id"] for case in load_test_cases()]
            raise ValueError(
                f"Unknown test ID: {args.test_id}. "
                f"Available IDs: {available_ids}"
            )

    results = [
        run_test_case(case)
        for case in cases
    ]

    passed = sum(
        result["test_outcome"] == "passed"
        for result in results
    )
    failed = len(results) - passed

    print("\nREGRESSION SUMMARY")
    print(f"Total: {len(results)} | Passed: {passed} | Failed: {failed}")

    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
