
import os
import json
import requests

API_KEY = os.environ.get("BRAWL_STARS_API_KEY")
API_BASE = "https://bsproxy.royaleapi.dev/v1"

CLUBS = {
    "roster": "#829CRVVY9",
    "academy": "#UGRQ0L9J",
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

    data = response.json()
    members = data.get("items")

    if not isinstance(members, list):
        raise ValueError("Risposta API non valida: manca la lista items.")

    return members


def main():
    result = {}

    for team, club_tag in CLUBS.items():
        members = get_members(club_tag)

        result[team] = [
            {
                "tag": member["tag"],
                "nickname": member["name"],
                "trophies": member["trophies"]
            }
            for member in members
        ]

        print(f"{team}: {len(members)} membri")

    os.makedirs("data", exist_ok=True)

    with open("data/club_members.json", "w", encoding="utf-8") as file:
        json.dump(result, file, ensure_ascii=False, indent=2)

    print("Sincronizzazione completata.")


if __name__ == "__main__":
    main()
