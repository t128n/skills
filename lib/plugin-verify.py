"""Verify a plugin ZIP against the expected files, modes and manifest digest."""

import hashlib
import json
import sys
import zipfile


def main():
    request = json.load(sys.stdin)
    path = request["path"]
    manifest_path = request["manifest_path"]
    manifest_sha256 = request["manifest_sha256"]
    files = request["files"]
    problems = []

    try:
        with zipfile.ZipFile(path) as archive:
            bad = archive.testzip()
            if bad is not None:
                problems.append(f"{path}: corrupt ZIP entry {bad!r}")
            names = archive.namelist()
            if len(names) != len(set(names)):
                problems.append(f"{path}: archive has duplicate entry names")
            if manifest_path not in names:
                problems.append(f"{path}: missing manifest {manifest_path}")
            else:
                data = archive.read(manifest_path)
                if hashlib.sha256(data).hexdigest() != manifest_sha256:
                    problems.append(f"{path}: manifest {manifest_path} differs from the published manifest")
            expected = set(files) | {manifest_path}
            for name in sorted(expected - set(names)):
                problems.append(f"{path}: missing entry {name}")
            for name in sorted(set(names) - expected):
                problems.append(f"{path}: unexpected entry {name}")
            for name, spec in sorted(files.items()):
                if name not in names:
                    continue
                data = archive.read(name)
                digest = hashlib.sha256(data).hexdigest()
                if digest != spec["sha256"]:
                    problems.append(f"{path}: entry {name} has digest {digest}, expected {spec['sha256']}")
                mode = (archive.getinfo(name).external_attr >> 16) & 0o777
                if bool(mode & 0o111) != bool(spec["executable"]):
                    problems.append(f"{path}: entry {name} has mode {oct(mode)}, executable should be {spec['executable']}")
    except Exception as err:  # noqa: BLE001 - report archive failures as problems
        problems.append(f"{path}: cannot read ZIP ({err})")
    print(json.dumps(problems))


if __name__ == "__main__":
    main()
