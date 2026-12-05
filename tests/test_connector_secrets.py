"""Credential storage uses native private permissions and never reads substituted files."""

import os
from uuid import uuid4

import pytest

from backend.connector_secrets import load_secret, open_private, secret_changes, secret_path
from backend.connector_contracts import ConnectorError


def test_private_secret_roundtrip_rotation_and_rollback(tmp_path):
    db = tmp_path / 'farm.sqlite'
    with secret_changes(db) as changes:
        first = changes.replace(None, 'fixture-old')
    assert load_secret(db, first) == 'fixture-old'
    rolled_back = None
    with pytest.raises(RuntimeError), secret_changes(db) as changes:
        rolled_back = changes.replace(first, 'fixture-rollback')
        raise RuntimeError('abort transaction')
    assert load_secret(db, first) == 'fixture-old'
    assert rolled_back is not None and not secret_path(db, rolled_back).exists()
    with secret_changes(db) as changes:
        second = changes.replace(first, 'fixture-new')
    assert not secret_path(db, first).exists()
    assert load_secret(db, second) == 'fixture-new'
    if os.name != 'nt':
        assert secret_path(db, second).stat().st_mode & 0o777 == 0o600


def test_public_or_inherited_secret_file_is_rejected(tmp_path):
    db = tmp_path / 'farm.sqlite'
    location = secret_path(db, uuid4().hex)
    location.parent.mkdir()
    location.write_text('fixture-not-private')
    location.chmod(0o644)
    assert load_secret(db, location.name) is None


def test_exclusive_creation_does_not_overwrite_an_existing_secret(tmp_path):
    db = tmp_path / 'farm.sqlite'
    with secret_changes(db) as changes:
        ref = changes.replace(None, 'fixture-kept')
    with pytest.raises(OSError):
        open_private(secret_path(db, ref), writing=True)
    assert load_secret(db, ref) == 'fixture-kept'


def test_missing_and_invalid_references_are_not_read(tmp_path):
    db = tmp_path / 'farm.sqlite'
    for ref in (None, '../outside', 'not-a-reference', uuid4().hex):
        assert load_secret(db, ref) is None


def test_secret_symlink_is_not_followed(tmp_path):
    db = tmp_path / 'farm.sqlite'
    with secret_changes(db) as changes:
        ref = changes.replace(None, 'fixture-kept')
    link = secret_path(db, uuid4().hex)
    try:
        link.symlink_to(secret_path(db, ref))
    except OSError as error:
        if os.name == 'nt' and error.winerror == 1314:
            pytest.skip('Creating the test link requires Windows Developer Mode or elevation.')
        raise
    assert load_secret(db, link.name) is None
    assert load_secret(db, ref) == 'fixture-kept'


@pytest.mark.skipif(os.name != 'nt', reason='Windows inherited directory migration')
def test_empty_legacy_directory_is_migrated_without_relaxing_file_permissions(tmp_path):
    db = tmp_path / 'farm.sqlite'
    secret_path(db, '').mkdir()
    with secret_changes(db) as changes:
        ref = changes.replace(None, 'fixture-migrated')
    assert load_secret(db, ref) == 'fixture-migrated'


@pytest.mark.skipif(os.name != 'nt', reason='Windows inherited directory migration')
def test_legacy_directory_with_existing_contents_is_not_replaced(tmp_path):
    db = tmp_path / 'farm.sqlite'
    directory = secret_path(db, '')
    directory.mkdir()
    kept = directory / 'keep.txt'
    kept.write_text('fixture-kept')
    with pytest.raises(ConnectorError), secret_changes(db) as changes:
        changes.replace(None, 'fixture-refused')
    assert kept.read_text() == 'fixture-kept'
    assert list(directory.iterdir()) == [kept]
