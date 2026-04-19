from __future__ import annotations


def test_task_crud_and_list(client):
    # Create
    r = client.post(
        "/api/tasks",
        json={
            "title": "Prepare interview notes",
            "description": "Summarize project highlights",
            "status": "pending",
            "priority": "high",
            "tags": ["interview", "career"],
            "category": "work",
            "due_date": "2026-04-20T15:00:00Z",
        },
    )
    assert r.status_code == 200, r.text
    created = r.json()
    assert created["id"] > 0
    assert created["title"] == "Prepare interview notes"
    assert created["priority"] == "high"
    assert "subtasks" in created

    # Duplicate title (case-insensitive) -> 409
    r2 = client.post(
        "/api/tasks",
        json={"title": "prepare interview notes", "status": "pending", "priority": "medium", "tags": []},
    )
    assert r2.status_code == 409, r2.text

    # List
    r = client.get("/api/tasks?page=1&page_size=10")
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["total"] >= 1
    assert any(x["id"] == created["id"] for x in data["items"])

    # Get
    r = client.get(f"/api/tasks/{created['id']}")
    assert r.status_code == 200, r.text
    got = r.json()
    assert got["id"] == created["id"]

    # Patch
    r = client.patch(f"/api/tasks/{created['id']}", json={"status": "in_progress"})
    assert r.status_code == 200, r.text
    patched = r.json()
    assert patched["status"] == "in_progress"

    # Delete
    r = client.delete(f"/api/tasks/{created['id']}")
    assert r.status_code == 200, r.text
    assert r.json()["ok"] is True


def test_subtasks_flow(client):
    r = client.post("/api/tasks", json={"title": "Plan weekend", "status": "pending", "priority": "low", "tags": []})
    assert r.status_code == 200, r.text
    task = r.json()

    # Add subtask
    r = client.post(f"/api/tasks/{task['id']}/subtasks", json={"title": "Buy groceries", "status": "pending", "sort_order": 0})
    assert r.status_code == 200, r.text
    sub = r.json()
    assert sub["task_id"] == task["id"]
    assert sub["title"] == "Buy groceries"

    # Update subtask
    r = client.patch(f"/api/tasks/{task['id']}/subtasks/{sub['id']}", json={"status": "completed"})
    assert r.status_code == 200, r.text
    assert r.json()["ok"] is True

    # Verify via get task
    r = client.get(f"/api/tasks/{task['id']}")
    assert r.status_code == 200, r.text
    got = r.json()
    assert got["subtasks"][0]["status"] == "completed"

    # Delete subtask
    r = client.delete(f"/api/tasks/{task['id']}/subtasks/{sub['id']}")
    assert r.status_code == 200, r.text
    assert r.json()["ok"] is True

