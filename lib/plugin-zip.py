"""Write the two plugin ZIP formats from the resolved registry supplied on stdin."""

import base64
import json
import sys
import zipfile
from pathlib import Path

MAX_ZIP_BYTES = 100_000_000  # OpenAI's compressed ZIP limit (also below Claude's limit).


def write_zip(path, manifest_path, manifest, entries):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        def add(name, data, executable=False):
            entry = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3  # Unix file modes, including executable scripts.
            entry.external_attr = (0o100755 if executable else 0o100644) << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, data)

        add(manifest_path, manifest.encode("utf-8"))
        for entry in entries:
            add(entry["path"], base64.b64decode(entry["data"], validate=True), entry["executable"])

    if path.stat().st_size > MAX_ZIP_BYTES:
        raise ValueError(f"{path.name}: ZIP exceeds 100 MB")
    with zipfile.ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise ValueError(f"{path.name}: ZIP integrity check failed")


def main():
    directory = Path(sys.argv[1])
    payload = json.load(sys.stdin)
    for filename, manifest_path, manifest in payload["packages"]:
        write_zip(directory / filename, manifest_path, manifest, payload["entries"])


if __name__ == "__main__":
    main()
