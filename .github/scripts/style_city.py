"""Export real contribution geometry and hide the upstream language breakdown."""

from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET

SVG = "{http://www.w3.org/2000/svg}"
ET.register_namespace("", "http://www.w3.org/2000/svg")


def remove_language_panel(path: Path) -> None:
    tree = ET.parse(path)
    root = tree.getroot()
    for panel in list(root):
        # The generator places its language pie and legend in this group.
        if panel.tag == SVG + "g" and panel.get("transform") == "translate(40, 520)":
            root.remove(panel)
    labels = [node.text or "" for node in root.iter(SVG + "text")]
    if any(label.strip().lower() in {"java", "spring", "spring boot"} for label in labels):
        raise ValueError(f"Unexpected language panel structure in {path}")
    tree.write(path, encoding="utf-8", xml_declaration=False)


if __name__ == "__main__":
    repo = Path(__file__).resolve().parents[2]
    files = list((repo / "profile-3d-contrib").glob("*.svg"))
    if not files:
        raise SystemExit("No generated city SVGs found")
    # Export original day geometry before styling. One entry is one calendar day.
    source = ET.parse(repo / "profile-3d-contrib/profile-night-rainbow.svg").getroot()
    cells = []
    for group in source.findall(SVG + "g"):
        for day in group.findall(SVG + "g"):
            faces = day.findall(SVG + "rect")
            top = next((face for face in faces if re.fullmatch(r"rb-l[0-4]-top", face.get("class", ""))), None)
            side = next((face for face in faces if re.fullmatch(r"rb-l[0-4]-left", face.get("class", ""))), None)
            if top is not None and side is not None:
                cells.append({"level": int(top.get("class")[4]), "height": float(side.get("height"))})
    labels = ["".join(node.itertext()) for node in source.iter(SVG + "text")]
    total_index = labels.index("contributions")
    date_range = next(label for label in labels if re.fullmatch(r"\d{4}-\d{2}-\d{2} / \d{4}-\d{2}-\d{2}", label))
    if not 350 <= len(cells) <= 378:
        raise ValueError(f"Unexpected calendar geometry: {len(cells)} days")
    payload = {"total": int(labels[total_index - 1]), "range": date_range, "cells": cells}
    (repo / "assets/city-data.json").write_text(json.dumps(payload, separators=(",", ":")) + "\n", encoding="utf-8")
    for path in files:
        remove_language_panel(path)
    print(f"Styled {len(files)} contribution city images.")
