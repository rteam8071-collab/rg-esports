
import json
import re
import shutil
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]

PLAYERS_FILE = BASE_DIR / "js" / "players.js"
REPORT_FILE = BASE_DIR / "data" / "tag_audit.json"

def load_matches(report):
    matches = {}

    for team, data in report.items():
        matches[team] = (
            data["matches_by_tag"]
            + data["matches_by_nickname"]
        )

    return matches


def update_team(source, variable, matches):
    pattern = rf"(const\s+{variable}\s*=\s*\[)(.*?)(\];)"
    section = re.search(pattern, source, re.S)

    if not section:
        raise ValueError(f"Elenco {variable} non trovato.")

    content = section.group(2)
    updated = 0

    for player in matches:
        nickname = player["site_nickname"]
        tag = player["tag"]

        escaped_nickname = json.dumps(nickname, ensure_ascii=False)

        object_pattern = re.compile(
            r"\{([^{}]*nickname\s*:\s*"
            + re.escape(escaped_nickname)
            + r"[^{}]*)\}",
            re.S
        )

        found = list(object_pattern.finditer(content))

        if len(found) != 1:
            raise ValueError(
                f"Nickname {nickname!r}: "
                f"trovati {len(found)} oggetti invece di 1."
            )

        obj = found[0].group(1)

        existing = re.search(r'\btag\s*:\s*"([^"]+)"', obj)

        if existing:
            if existing.group(1) != tag:
                raise ValueError(
                    f"Tag diverso per {nickname}: "
                    f"{existing.group(1)} != {tag}"
                )
            continue

        new_obj = re.sub(
            r'(\bnickname\s*:\s*' + re.escape(escaped_nickname) + r')',
            r'\1,\n        tag: ' + json.dumps(tag),
            obj,
            count=1
        )

        content = (
            content[:found[0].start(1)]
            + new_obj
            + content[found[0].end(1):]
        )

        updated += 1

    return (
        source[:section.start(2)]
        + content
        + source[section.end(2):],
        updated
    )


def main():
    report = json.loads(REPORT_FILE.read_text(encoding="utf-8"))
    source = PLAYERS_FILE.read_text(encoding="utf-8")

    matches = load_matches(report)

    backup = PLAYERS_FILE.with_suffix(".js.backup")
    shutil.copy2(PLAYERS_FILE, backup)

    total = 0

    for team, variable in [
        ("roster", "rgRoster"),
        ("academy", "rgAcademy")
    ]:
        source, count = update_team(
            source,
            variable,
            matches[team]
        )

        total += count
        print(f"{team}: {count} tag aggiunti")

    PLAYERS_FILE.write_text(source, encoding="utf-8")

    print(f"\nCompletato: {total} tag aggiunti.")
    print(f"Backup creato: {backup.name}")


if __name__ == "__main__":
    main()
