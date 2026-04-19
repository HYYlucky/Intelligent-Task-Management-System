from __future__ import annotations


def test_semantic_search_and_similar(client):
    t1 = client.post("/api/tasks", json={"title": "Write FastAPI tests", "status": "pending", "priority": "high", "tags": ["backend"]}).json()
    t2 = client.post("/api/tasks", json={"title": "Build React workbench", "status": "pending", "priority": "medium", "tags": ["frontend"]}).json()
    t3 = client.post("/api/tasks", json={"title": "Prepare interview notes", "status": "pending", "priority": "low", "tags": ["career"]}).json()

    r = client.post("/api/tasks/semantic-search", json={"query": "react", "top_k": 5})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["mode"] in ("semantic", "keyword_fallback")
    assert isinstance(data["items"], list)
    assert len(data["items"]) <= 5

    r = client.get(f"/api/tasks/similar/{t1['id']}?top_k=5")
    assert r.status_code == 200, r.text
    sim = r.json()
    assert sim["mode"] in ("semantic", "keyword_fallback")
    assert isinstance(sim["items"], list)
    ids = [x["id"] for x in sim["items"]]
    assert t1["id"] not in ids
    assert set(ids).issubset({t2["id"], t3["id"]}) or ids == []

