import hashlib
import json
from pathlib import Path

import pytest

from manifest import (
    ManifestEntry,
    ManifestError,
    load_manifest,
    save_manifest,
    sha256_file,
    validate_entry,
)

PIPELINE_DIR = Path(__file__).resolve().parents[1]


def test_valid_entry_is_accepted(valid_entry):
    assert validate_entry(valid_entry) == ManifestEntry(**valid_entry)


@pytest.mark.parametrize("field", ["source", "file", "url", "retrieved_on", "licence", "sha256"])
def test_every_field_is_required(valid_entry, field):
    del valid_entry[field]
    with pytest.raises(ManifestError, match=field):
        validate_entry(valid_entry)


def test_blank_licence_is_rejected(valid_entry):
    # The whole point of the manifest: no file without known terms of use.
    valid_entry["licence"] = "   "
    with pytest.raises(ManifestError, match="licence"):
        validate_entry(valid_entry)


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        ("url", "http://open.canada.ca/x", "https"),
        ("retrieved_on", "20 Dec 2026", "YYYY-MM-DD"),
        ("retrieved_on", "2026-02-30", "YYYY-MM-DD"),
        ("sha256", "abc", "sha256"),
        ("sha256", "A" * 64, "sha256"),
        ("file", "../secrets.txt", "relative"),
        ("file", "/etc/passwd", "relative"),
        ("file", "jobbank\\wages.csv", "relative"),
    ],
)
def test_bad_values_are_rejected(valid_entry, field, value, message):
    valid_entry[field] = value
    with pytest.raises(ManifestError, match=message):
        validate_entry(valid_entry)


def test_unknown_fields_are_rejected(valid_entry):
    valid_entry["notes"] = "typo'd field name would otherwise be silently ignored"
    with pytest.raises(ManifestError, match="unknown"):
        validate_entry(valid_entry)


def test_non_object_entry_is_rejected():
    with pytest.raises(ManifestError, match="JSON object"):
        validate_entry(["not", "a", "dict"])


def test_round_trip_sorted_by_file(tmp_path, valid_entry):
    b = ManifestEntry(**{**valid_entry, "file": "b.csv"})
    a = ManifestEntry(**{**valid_entry, "file": "a.csv"})
    path = tmp_path / "manifest.json"
    save_manifest(path, [b, a])
    assert load_manifest(path) == [a, b]
    assert path.read_text(encoding="utf-8").endswith("\n")


def test_duplicate_files_are_rejected(tmp_path, valid_entry):
    path = tmp_path / "manifest.json"
    path.write_text(json.dumps([valid_entry, valid_entry]), encoding="utf-8")
    with pytest.raises(ManifestError, match="twice"):
        load_manifest(path)


@pytest.mark.parametrize(("content", "message"), [("{}", "list"), ("[", "not valid JSON")])
def test_malformed_manifest_file(tmp_path, content, message):
    path = tmp_path / "manifest.json"
    path.write_text(content, encoding="utf-8")
    with pytest.raises(ManifestError, match=message):
        load_manifest(path)


def test_committed_manifest_is_valid():
    load_manifest(PIPELINE_DIR / "raw" / "manifest.json")


def test_sha256_file(tmp_path):
    path = tmp_path / "x.txt"
    path.write_bytes(b"runway")
    assert sha256_file(path) == hashlib.sha256(b"runway").hexdigest()
