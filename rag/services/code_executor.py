"""
Secure External Code Execution Sandbox Proxy.
NEVER executes arbitrary student code on the main FastAPI application server.
Integrates with configured remote sandboxes (Piston or Judge0) and explicitly
reports a configuration blocker if no external sandbox provider is configured.
"""

from typing import Any, Dict, List
import httpx

from config import settings


class CodeSandboxBlocker(Exception):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


PISTON_LANG_MAP = {
    "python": ("python", "3.10.0"),
    "javascript": ("javascript", "18.15.0"),
    "cpp": ("c++", "10.2.0"),
}

JUDGE0_LANG_MAP = {
    "python": 71,
    "javascript": 63,
    "cpp": 54,
}


def execute_in_sandbox(
    language: str,
    source_code: str,
    test_cases: List[Dict[str, Any]],
) -> Dict[str, Any]:
    provider = settings.CODE_EXECUTION_PROVIDER
    api_url = settings.CODE_EXECUTION_API_URL

    if provider in ("", "none") or not api_url:
        raise CodeSandboxBlocker(
            "Secure code execution sandbox is not configured. "
            "Set CODE_EXECUTION_PROVIDER ('piston' or 'judge0') and CODE_EXECUTION_API_URL "
            "in the backend environment to enable isolated code execution."
        )

    lang_key = language.lower().strip()
    if lang_key not in ("python", "javascript", "cpp"):
        raise ValueError(f"Unsupported language '{language}'. Supported: python, javascript, cpp.")

    if provider == "piston":
        return _run_piston(api_url, lang_key, source_code, test_cases)
    if provider == "judge0":
        return _run_judge0(api_url, lang_key, source_code, test_cases)

    raise CodeSandboxBlocker(f"Unsupported CODE_EXECUTION_PROVIDER '{provider}'.")


def _run_piston(
    api_url: str,
    lang_key: str,
    source_code: str,
    test_cases: List[Dict[str, Any]],
) -> Dict[str, Any]:
    lang_name, version = PISTON_LANG_MAP[lang_key]
    headers: Dict[str, str] = {"Content-Type": "application/json"}
    if settings.CODE_EXECUTION_API_KEY:
        headers["Authorization"] = f"Bearer {settings.CODE_EXECUTION_API_KEY}"

    payload = {
        "language": lang_name,
        "version": version,
        "files": [{"content": source_code}],
        "run_timeout": 5000,
        "compile_timeout": 10000,
    }
    with httpx.Client(timeout=httpx.Timeout(15.0)) as client:
        res = client.post(f"{api_url}/execute", headers=headers, json=payload)
        res.raise_for_status()
        data = res.json()

    run_res = data.get("run", {})
    compile_res = data.get("compile", {})
    stdout = (run_res.get("stdout") or "").strip()
    stderr = (compile_res.get("stderr") or run_res.get("stderr") or "").strip()
    exit_code = run_res.get("code", 0)
    is_success = exit_code == 0 and not stderr

    passed_count = 0
    total_count = len(test_cases)
    if is_success and total_count > 0:
        for tc in test_cases:
            expected = str(tc.get("expectedOutput", "")).strip()
            if expected and expected in stdout:
                passed_count += 1
    elif is_success and total_count == 0:
        passed_count = 0

    return {
        "passedCount": passed_count,
        "totalCount": total_count,
        "stdout": stdout or "(no stdout output)",
        "stderr": stderr,
        "isSuccess": is_success and (total_count == 0 or passed_count == total_count),
    }


def _run_judge0(
    api_url: str,
    lang_key: str,
    source_code: str,
    test_cases: List[Dict[str, Any]],
) -> Dict[str, Any]:
    headers: Dict[str, str] = {"Content-Type": "application/json"}
    if settings.CODE_EXECUTION_API_KEY:
        headers["X-RapidAPI-Key"] = settings.CODE_EXECUTION_API_KEY

    payload = {
        "language_id": JUDGE0_LANG_MAP[lang_key],
        "source_code": source_code,
    }
    with httpx.Client(timeout=httpx.Timeout(20.0)) as client:
        res = client.post(f"{api_url}/submissions?base64_encoded=false&wait=true", headers=headers, json=payload)
        res.raise_for_status()
        data = res.json()

    stdout = (data.get("stdout") or "").strip()
    stderr = (data.get("compile_output") or data.get("stderr") or "").strip()
    status_id = (data.get("status") or {}).get("id", 0)
    is_success = status_id == 3 and not stderr

    passed_count = 0
    total_count = len(test_cases)
    if is_success and total_count > 0:
        for tc in test_cases:
            expected = str(tc.get("expectedOutput", "")).strip()
            if expected and expected in stdout:
                passed_count += 1

    return {
        "passedCount": passed_count,
        "totalCount": total_count,
        "stdout": stdout or "(no stdout output)",
        "stderr": stderr,
        "isSuccess": is_success and (total_count == 0 or passed_count == total_count),
    }
