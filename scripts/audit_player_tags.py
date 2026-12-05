
import json
import re
import unicodedata
from pathlib import Path
from collections import defaultdict

BASE_DIR = Path(__file__).resolve().parents[1]

PLAYERS_FILE = BASE_DIR / "js" / "players.js"
API_FILE = BASE_DIR / "data" / "club_members.json"
REPORT_FILE = BASE_DIR / "data" / "tag_audit.json"


def normalize(name):
    name = unicodedata.normalize("NFKC", name).casefold()
    return "".join(char for char in name if char.isalnum())


def read_players(source, variable):
    pattern = rf"const\s+{variable}\s*=\s*\[(.*?)\];"
    section = re.search(pattern, source, re.S)

    if not section:
        raise ValueError(f"Elenco {variable} non trovato.")

    players = []

    for match in re.finditer(r"\{([^{}]*)\}", section.group(1)):
        obj = match.group(1)

        nickname_match = re.search(
            r'nickname:\s*("(?:\\.|[^"\\])*")',
            obj
        )

        if not nickname_match:
            continue

        nickname = json.loads(nickname_match.group(1))

        tag_match = re.search(
            r'tag:\s*("(?:\\.|[^"\\])*")',
            obj
        )

        tag = json.loads(tag_match.group(1)) if tag_match else None

        players.append({
            "nickname": nickname,
            "tag": tag
        })

    return players


def audit_team(site_players, api_players):
    site_by_tag = defaultdict(list)
    site_by_name = defaultdict(list)

    for player in site_players:
        if player["tag"]:
            site_by_tag[player["tag"]].append(player)

        site_by_name[normalize(player["nickname"])].append(player)

    used_site = set()
    used_api = set()

    tag_matches = []
    name_matches = []
    conflicts = []
    ambiguous = []

    # Primo controllo: identificazione tramite tag
    for api_index, member in enumerate(api_players):
        candidates = site_by_tag.get(member["tag"], [])

        if len(candidates) == 1:
            player = candidates[0]
            site_index = site_players.index(player)

            if site_index in used_site:
                ambiguous.append({
                    "nickname": member["nickname"],
                    "tag": member["tag"],
                    "reason": "Tag già associato a un altro membro API"
                })
                continue

            used_site.add(site_index)
            used_api.add(api_index)

            tag_matches.append({
                "site_nickname": player["nickname"],
                "api_nickname": member["nickname"],
                "tag": member["tag"],
                "nickname_changed": (
                    player["nickname"] != member["nickname"]
                ),
                "trophies": member["trophies"]
            })

        elif len(candidates) > 1:
            ambiguous.append({
                "nickname": member["nickname"],
                "tag": member["tag"],
                "reason": "Tag duplicato nel sito"
            })

    # Secondo controllo: nickname, soltanto se non già associati
    for api_index, member in enumerate(api_players):
        if api_index in used_api:
            continue

        candidates = [
            (i, player)
            for i, player in enumerate(site_players)
            if i not in used_site
            and normalize(player["nickname"]) == normalize(member["nickname"])
        ]

        if len(candidates) == 1:
            site_index, player = candidates[0]

            if player["tag"] and player["tag"] != member["tag"]:
                conflicts.append({
                    "site_nickname": player["nickname"],
                    "api_nickname": member["nickname"],
                    "site_tag": player["tag"],
                    "api_tag": member["tag"]
                })
                continue

            used_site.add(site_index)
            used_api.add(api_index)

            name_matches.append({
                "site_nickname": player["nickname"],
                "api_nickname": member["nickname"],
                "tag": member["tag"],
                "current_tag": player["tag"],
                "trophies": member["trophies"],
                "tag_to_add": player["tag"] is None
            })

        elif len(candidates) > 1:
            ambiguous.append({
                "nickname": member["nickname"],
                "tag": member["tag"],
                "reason": "Più giocatori con nickname simile"
            })

    api_only = [
        member
        for i, member in enumerate(api_players)
        if i not in used_api
    ]

    site_only = [
        player
        for i, player in enumerate(site_players)
        if i not in used_site
    ]

    return {
        "site_count": len(site_players),
        "api_count": len(api_players),
        "matches_by_tag": tag_matches,
        "matches_by_nickname": name_matches,
        "tag_conflicts": conflicts,
        "api_only": api_only,
        "site_only": site_only,
        "ambiguous": ambiguous
    }


def main():
    source = PLAYERS_FILE.read_text(encoding="utf-8")
    api_data = json.loads(API_FILE.read_text(encoding="utf-8"))

    roster = read_players(source, "rgRoster")
    academy = read_players(source, "rgAcademy")

    report = {
        "roster": audit_team(roster, api_data["roster"]),
        "academy": audit_team(academy, api_data["academy"])
    }

    REPORT_FILE.parent.mkdir(exist_ok=True)

    REPORT_FILE.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    for team, data in report.items():
        print(f"\n{team.upper()}")
        print(f"Giocatori nel sito: {data['site_count']}")
        print(f"Giocatori nelle API: {data['api_count']}")
        print(f"Riconosciuti tramite tag: {len(data['matches_by_tag'])}")
        print(f"Riconosciuti tramite nickname: {len(data['matches_by_nickname'])}")
        print(f"Conflitti di tag: {len(data['tag_conflicts'])}")
        print(f"Non riconosciuti API: {len(data['api_only'])}")
        print(f"Non riconosciuti sito: {len(data['site_only'])}")
        print(f"Associazioni ambigue: {len(data['ambiguous'])}")

    print("\nRapporto aggiornato: data/tag_audit.json")
    print("Nessun giocatore è stato modificato.")


if __name__ == "__main__":
    main()
