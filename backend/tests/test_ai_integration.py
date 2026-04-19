from __future__ import annotations


def test_ai_parse_task_mock(client):
    r = client.post("/api/ai/parse-task", json={"text": "Remind me to buy groceries tomorrow at 3pm, high priority"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert isinstance(data["title"], str) and data["title"]
    assert data["priority"] in ("low", "medium", "high")
    assert isinstance(data["tags"], list)
    # mock provider should produce an ISO datetime for tomorrow/3pm
    assert data["due_date"] is None or isinstance(data["due_date"], str)


def test_ai_suggest_and_breakdown_mock(client):
    r = client.post(
        "/api/ai/suggest-metadata",
        json={"title": "Prepare interview notes", "description": "Summarize highlights and practice questions"},
    )
    assert r.status_code == 200, r.text
    meta = r.json()
    assert isinstance(meta["tags"], list)
    assert meta["priority"] in (None, "low", "medium", "high")

    r = client.post("/api/ai/breakdown", json={"title": "Prepare interview"})
    assert r.status_code == 200, r.text
    breakdown = r.json()
    assert isinstance(breakdown["subtasks"], list)
    assert 1 <= len(breakdown["subtasks"]) <= 7


def test_ai_summarize_mock(client):
    # Create a couple tasks so summarize has something to work with.
    client.post("/api/tasks", json={"title": "Task A", "status": "pending", "priority": "medium", "tags": []})
    client.post("/api/tasks", json={"title": "Task B", "status": "completed", "priority": "low", "tags": []})

    r = client.post("/api/ai/summarize", json={"scope": "today"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert isinstance(data["summary"], str) and data["summary"]

