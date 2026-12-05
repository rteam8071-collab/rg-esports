
import os
import re
import json
import shutil
import requests
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]

PLAYERS_FILE = BASE_DIR / "js" / "players.js"
API_FILE = BASE_DIR / "data" / "club_members.json"

API_KEY = os.environ.get("BRAWL_STARS_API_KEY")
API_BASE = "https://bsproxy.royaleapi.dev/v1"

CLUBS = {
    "roster": "#829CRVVY9",
    "academy": "#UGRQ0L9J",
}

# Ex giocatori Roster da NON reinserire automaticamente
EXCLUDED_TAGS = {
    "#2V0280UUPU",  # JJK|SUKUNA
    "#GLCG0QYGR",   # LL|tomato
    "#QU0CJ22Y8",   # Astryxs Dark
    "#QQRYQQ9J",    # ZETA|BANANA
    "#LC0LVPGRG",   # Mickypro
    "#8LPJR8QY",    # paperella
}

# Giocatori Academy presenti al primo controllo,
# ma ancora da verificare manualmente
PENDING_TAGS = {
    "#9C0R9VCVL",
    "#90YRG9G9L",
    "#2CYU9GUVY",
    "#2C8G9J82CQ",
    "#2JJ2PJYQL",
}


def get_members(club_tag):
    if not API_KEY:
        raise RuntimeError("Chiave API non configurata.")

    encoded_tag = club_tag.replace("#", "%23")
    url = f"{API_BASE}/clubs/{encoded_tag}/members"

    response = requests.get(
        url,
        headers={"Authorization": f"Bearer {API_KEY}"},
        timeout=30
    )

    response.raise_for_status()

    members = response.json().get("items")

    if not isinstance(members, list):
        raise ValueError("Risposta API non valida.")

    return [
        {
            "tag": member["tag"],
            "nickname": member["name"],
            "trophies": member["trophies"]
        }
        for member in members
    ]


def replace_property(obj, property_name, value):
    encoded_value = json.dumps(value, ensure_ascii=False)

    pattern = (
        rf'(\b{re.escape(property_name)}\s*:\s*)'
        r'("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?)'
    )

    if re.search(pattern, obj):
        return re.sub(
            pattern,
            lambda match: match.group(1) + encoded_value,
            obj,
            count=1
        )

    # Se la proprietà manca, la aggiunge
    return obj.rstrip() + f",\n        {property_name}: {encoded_value}\n    "


def update_team(source, variable, members, team):
    pattern = rf"(const\s+{variable}\s*=\s*\[)(.*?)(\];)"
    section = re.search(pattern, source, re.S)

    if not section:
        raise ValueError(f"Elenco {variable} non trovato.")

    content = section.group(2)
    objects = list(re.finditer(r"\{[^{}]*\}", content, re.S))

    added = 0
    updated = 0
    skipped = 0

    for member in members:
        tag = member["tag"]

        matching_objects = []

        for obj_match in objects:
            obj = obj_match.group(0)
            tag_match = re.search(
                r'\btag\s*:\s*("(?:\\.|[^"\\])*")',
                obj
            )

            if tag_match and json.loads(tag_match.group(1)) == tag:
                matching_objects.append(obj_match)

        if len(matching_objects) > 1:
            raise ValueError(f"Tag duplicato nel sito: {tag}")

        if len(matching_objects) == 1:
            obj_match = matching_objects[0]
            obj = obj_match.group(0)

            new_obj = replace_property(
                obj, "nickname", member["nickname"]
            )
            new_obj = replace_property(
                new_obj, "trophies", member["trophies"]
            )

            content = (
                content[:obj_match.start()]
                + new_obj
                + content[obj_match.end():]
            )

            # Ricalcola gli oggetti dopo la modifica
            objects = list(re.finditer(r"\{[^{}]*\}", content, re.S))
            updated += 1
            continue

        if team == "roster" and tag in EXCLUDED_TAGS:
            skipped += 1
            continue

        if team == "academy" and tag in PENDING_TAGS:
            skipped += 1
            continue

        # Nuovo giocatore: campi manuali inizializzati,
        # senza inventare Elo o brawler.
        new_player = (
            "    {\n"
            f"        nickname: {json.dumps(member['nickname'], ensure_ascii=False)},\n"
            f"        tag: {json.dumps(tag)},\n"
            f"        trophies: {member['trophies']},\n"
            "        eloPeak: 0,\n"
            '        eloRank: "",\n'
            '        brawler: ""\n'
            "    }"
        )

        content = content.rstrip()

        if content and not content.rstrip().endswith(","):
            content += ","

        content += "\n" + new_player + "\n"

        objects = list(re.finditer(r"\{[^{}]*\}", content, re.S))
        added += 1

    new_source = (
        source[:section.start(2)]
        + content
        + source[section.end(2):]
    )

    return new_source, {
        "updated": updated,
        "added": added,
        "skipped": skipped
    }


def main():
    if not PLAYERS_FILE.exists():
        raise FileNotFoundError("js/players.js non trovato.")

    # Scarica entrambi i club prima di modificare qualsiasi file
    api_data = {}

    for team, club_tag in CLUBS.items():
        api_data[team] = get_members(club_tag)
        print(f"{team}: {len(api_data[team])} membri scaricati")

    source = PLAYERS_FILE.read_text(encoding="utf-8")
    new_source = source

    results = {}

    for team, variable in [
        ("roster", "rgRoster"),
        ("academy", "rgAcademy")
    ]:
        new_source, results[team] = update_team(
            new_source,
            variable,
            api_data[team],
            team
        )

    # Crea il backup e salva soltanto dopo tutti i controlli
    backup = PLAYERS_FILE.with_suffix(".js.backup")
    shutil.copy2(PLAYERS_FILE, backup)

    PLAYERS_FILE.write_text(new_source, encoding="utf-8")

    API_FILE.parent.mkdir(exist_ok=True)

    API_FILE.write_text(
        json.dumps(api_data, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    print("\n--- RISULTATO SINCRONIZZAZIONE ---")

    for team, result in results.items():
        print(f"\n{team.upper()}")
        print(f"Giocatori aggiornati: {result['updated']}")
        print(f"Nuovi giocatori aggiunti: {result['added']}")
        print(f"Giocatori lasciati in attesa/esclusi: {result['skipped']}")

    print("\nSincronizzazione completata.")
    print(f"Backup: {backup}")


if __name__ == "__main__":
    main()
