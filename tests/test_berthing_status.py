from app import berthing_status, berthing_status_export


def test_berthing_snapshot_has_source_labelled_rows_and_coverage():
    payload = berthing_status()
    assert payload["coverage"]["official_rows"] > 0
    assert payload["coverage"]["matched_rows"] >= payload["coverage"]["official_rows"]
    assert all(row.get("evidence_type") for row in payload["rows"])
    assert any(row.get("berth") and row.get("eta") for row in payload["rows"])


def test_berthing_filters_keep_evidence_explicit():
    payload = berthing_status(evidence="Official")
    assert payload["rows"]
    assert all("official" in row["evidence_type"].lower() for row in payload["rows"])


def test_berthing_export_contains_operational_provenance():
    response = berthing_status_export(status="Working at Berth")
    text = response.body.decode("utf-8")
    assert "evidence_type" in text
    assert "source_url" in text
