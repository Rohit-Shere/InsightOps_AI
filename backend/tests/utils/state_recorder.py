
import json
import re
import math
import uuid

from pathlib import Path
from datetime import date, datetime, timezone
from decimal import Decimal
from enum import Enum
from dataclasses import asdict, is_dataclass


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

TESTS_DIR = Path(__file__).resolve().parents[1]
OUTPUTS_DIR = TESTS_DIR / "outputs"

OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)


# Common credential fields that must never be persisted.
SENSITIVE_KEY_PATTERN = re.compile(
    r"api[_-]?key|secret|password|authorization|"
    r"database[_-]?url|connection[_-]?string|"
    r"access[_-]?token|refresh[_-]?token|"
    r"service[_-]?role[_-]?key",
    re.IGNORECASE,
)


# --------------------------------------------------
# JSON SERIALIZATION
# --------------------------------------------------

def json_safe(value):
    """
    Recursively convert Python and LangChain objects
    into JSON-serializable values.
    """

    if value is None:
        return None

    # Pydantic models and LangChain messages
    if hasattr(value, "model_dump") and callable(value.model_dump):
        return json_safe(value.model_dump(mode="json"))

    # Dataclasses
    if is_dataclass(value) and not isinstance(value, type):
        return json_safe(asdict(value))

    # Dictionaries
    if isinstance(value, dict):
        result = {}

        for key, item in value.items():
            key = str(key)

            if SENSITIVE_KEY_PATTERN.search(key):
                result[key] = "[REDACTED]"
            else:
                result[key] = json_safe(item)

        return result

    # Collections
    if isinstance(value, (list, tuple, set)):
        return [json_safe(item) for item in value]

    # Date and time
    if isinstance(value, (datetime, date)):
        return value.isoformat()

    # Paths
    if isinstance(value, Path):
        return str(value)

    # Enums
    if isinstance(value, Enum):
        return json_safe(value.value)

    # Decimal
    if isinstance(value, Decimal):
        return float(value)

    # NumPy arrays
    if hasattr(value, "tolist") and callable(value.tolist):
        return json_safe(value.tolist())

    # NumPy scalar values
    if hasattr(value, "item") and callable(value.item):
        try:
            return json_safe(value.item())
        except (ValueError, TypeError):
            pass

    # Pandas DataFrames
    if (
        hasattr(value, "to_dict")
        and callable(value.to_dict)
        and hasattr(value, "columns")
    ):
        return json_safe(value.to_dict(orient="records"))

    # Pandas Series
    if (
        hasattr(value, "to_list")
        and callable(value.to_list)
    ):
        return json_safe(value.to_list())

    # Primitive values
    if isinstance(value, float):
        return value if math.isfinite(value) else None

    if isinstance(value, (str, int, bool)):
        return value

    # Fallback for unsupported objects
    return str(value)


# --------------------------------------------------
# FILE UTILITIES
# --------------------------------------------------

def make_slug(value: str) -> str:
    """Convert a test name into a filesystem-safe name."""

    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", value.lower())

    return slug.strip("_") or "unnamed_test"


def write_json(path: Path, data):
    """Write JSON data to disk."""

    with path.open("w", encoding="utf-8") as file:
        json.dump(
            json_safe(data),
            file,
            indent=4,
            ensure_ascii=False,
            allow_nan=False,
        )


# --------------------------------------------------
# REPORT EXTRACTION
# --------------------------------------------------

def extract_report(final_answer):
    """
    Extract the final report from the final_answer field.

    Handles JSON strings, dictionaries, and Pydantic models.
    """

    if not final_answer:
        return None

    safe_answer = json_safe(final_answer)

    if isinstance(safe_answer, dict):
        return safe_answer

    if isinstance(safe_answer, str):
        try:
            return json.loads(safe_answer)
        except json.JSONDecodeError:
            return {
                "raw_final_answer": safe_answer
            }

    return safe_answer


# --------------------------------------------------
# STATE RECORDING
# --------------------------------------------------

def save_test_artifacts(
    test_id: str,
    query: str,
    final_state,
    started_at=None,
    exception=None,
    test_outcome=None,
):
    """
    Save all artifacts associated with one test execution.

    Creates a unique directory for every execution.

    Returns:
        dict containing run_id, output_directory,
        and paths to saved artifacts.
    """

    finished_at = datetime.now(timezone.utc)

    if started_at is None:
        started_at = finished_at

    run_id = (
        finished_at.strftime("%Y%m%d_%H%M%S")
        + "_"
        + uuid.uuid4().hex[:8]
    )

    test_slug = make_slug(test_id)

    run_dir = OUTPUTS_DIR / f"run_{run_id}"
    test_dir = run_dir / test_slug

    test_dir.mkdir(parents=True, exist_ok=False)

    # Save the complete state
    final_state = final_state or {}

    write_json(
        test_dir / "final_state.json",
        final_state,
    )

    # Extract the final report
    report = extract_report(
        final_state.get("final_answer")
        if isinstance(final_state, dict)
        else None
    )

    write_json(
        test_dir / "report.json",
        report,
    )

    # Execution duration
    if isinstance(started_at, datetime):
        duration = (
            finished_at - started_at
        ).total_seconds()
    else:
        duration = None

    # Exception information
    exception_data = None

    if exception is not None:
        exception_data = {
            "error_type": type(exception).__name__,
            "error_message": str(exception),
        }

    # Test metadata
    metadata = {
        "run_id": run_id,
        "test_id": test_id,
        "query": query,
        "started_at": started_at,
        "finished_at": finished_at,
        "duration_seconds": duration,
        "execution_status": final_state.get(
            "execution_status", "unknown"
        ),
        "validation_status": final_state.get(
            "validation_status", "unknown"
        ),
        "completed_agents": final_state.get(
            "completed_agents", []
        ),
        "active_agents": final_state.get(
            "active_agents", []
        ),
        "tool_call_count": len(
            final_state.get("tool_calls", [])
        ),
        "tool_result_count": len(
            final_state.get("tool_results", [])
        ),
        "error_count": len(
            final_state.get("errors", [])
        ),
        "exception": exception_data,
        "test_outcome": test_outcome,
    }

    write_json(
        test_dir / "test_metadata.json",
        metadata,
    )

    print(f"\nTest artifacts saved: {test_dir}")

    return {
        "run_id": run_id,
        "output_directory": str(test_dir),
        "final_state_path": str(
            test_dir / "final_state.json"
        ),
        "report_path": str(
            test_dir / "report.json"
        ),
        "metadata_path": str(
            test_dir / "test_metadata.json"
        ),
    }
