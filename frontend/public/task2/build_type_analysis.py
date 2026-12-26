from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path


def load_network(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    match = re.search(r"window\.OPERA_NETWORK_DATA\s*=\s*(.*);\s*$", text, re.S)
    if not match:
        raise ValueError(f"Cannot parse {path}")
    return json.loads(match.group(1))


def density(play: dict) -> float:
    n = len(play["nodes"])
    return len(play["edges"]) / ((n * (n - 1) / 2) or 1)


def main() -> None:
    root = Path("D:/ssw/Documents/New project/honor_relation_demo")
    data = load_network(root / "data.js")
    grouped = defaultdict(list)
    for play in data["plays"]:
        grouped[play["category"]].append(play)

    categories = []
    for category, plays in sorted(grouped.items(), key=lambda item: item[0]):
        relation_counter = Counter()
        center_degree = []
        for play in plays:
            relation_counter.update(edge["label"] for edge in play["edges"])
            center = next((node for node in play["nodes"] if node["id"] == play["centerId"]), None)
            center_degree.append(center["degree"] if center else 0)
        count = len(plays)
        categories.append(
            {
                "category": category,
                "playCount": count,
                "avgRoles": round(sum(len(play["nodes"]) for play in plays) / count, 2),
                "avgEdges": round(sum(len(play["edges"]) for play in plays) / count, 2),
                "avgDensity": round(sum(density(play) for play in plays) / count, 3),
                "avgCenterDegree": round(sum(center_degree) / count, 2),
                "topRelations": [
                    {"label": label, "count": value}
                    for label, value in relation_counter.most_common(8)
                ],
                "examples": [
                    {
                        "id": play["id"],
                        "name": play["name"],
                        "density": round(density(play), 3),
                        "edges": len(play["edges"]),
                    }
                    for play in sorted(plays, key=lambda item: density(item), reverse=True)[:5]
                ],
            }
        )

    output = {"categories": categories}
    (root / "type_analysis.js").write_text(
        "window.OPERA_TYPE_ANALYSIS = "
        + json.dumps(output, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )
    print(f"wrote type_analysis.js for {len(categories)} categories")


if __name__ == "__main__":
    main()
