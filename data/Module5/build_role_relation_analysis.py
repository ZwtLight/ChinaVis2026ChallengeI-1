import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT / "data"
TASK2_JS = ROOT / "frontend" / "public" / "task2" / "data.js"
PLAY_INFO = DATA_DIR / "Module4" / "play_info.json"
PLAY_CLUSTER_PLACE = DATA_DIR / "Module4" / "play_cluster_place.json"
OUTPUT = DATA_DIR / "Module5" / "role_relation_analysis.json"

RELATION_CATEGORIES = [
    "冲突对抗",
    "亲缘家庭",
    "上下权力",
    "案堂对质",
    "协作扶助",
    "一般互动",
]

RELATION_COLOR = "#B06A5A"

CATEGORY_COLORS = {cat: RELATION_COLOR for cat in RELATION_CATEGORIES}

NARRATIVE_MODES = [
    "武戏高潮型",
    "文武兼备型",
    "唱功主打型",
    "稳扎稳打型",
    "平淡叙事型",
    "中规中矩型",
    "静默深沉型",
    "文戏巅峰型",
]

LABEL_TO_CATEGORY = {
    # 冲突对抗
    "仇隙相争": "冲突对抗",
    "敌阵相持": "冲突对抗",
    "敌国相争": "冲突对抗",
    "傲骨相抗": "冲突对抗",
    # 亲缘家庭
    "结义兄弟": "亲缘家庭",
    "父子": "亲缘家庭",
    "母子": "亲缘家庭",
    "兄弟": "亲缘家庭",
    "夫妻": "亲缘家庭",
    "主仆": "亲缘家庭",
    "祖孙相称": "亲缘家庭",
    "婆媳相称": "亲缘家庭",
    "岳婿相称": "亲缘家庭",
    "叔侄相称": "亲缘家庭",
    "舅甥相称": "亲缘家庭",
    "姑侄相称": "亲缘家庭",
    "姐妹相称": "亲缘家庭",
    "兄弟相称": "亲缘家庭",
    "兄妹相称": "亲缘家庭",
    "姐弟相称": "亲缘家庭",
    "夫妻相称": "亲缘家庭",
    "父女相称": "亲缘家庭",
    "父子相称": "亲缘家庭",
    "母女相称": "亲缘家庭",
    "母子相称": "亲缘家庭",
    "家族成员": "亲缘家庭",
    "母子伦常": "亲缘家庭",
    "父子伦常": "亲缘家庭",
    "亲情伦理": "亲缘家庭",
    # 上下权力
    "上下承命": "上下权力",
    "主从承命": "上下权力",
    # 案堂对质
    "案堂对质": "案堂对质",
    # 协作扶助
    "同帐谋议": "协作扶助",
    "同营相助": "协作扶助",
    "相扶相护": "协作扶助",
    "患难相托": "协作扶助",
    "同声相和": "协作扶助",
    "唱段相和": "协作扶助",
    "唱念相承": "协作扶助",
    "同场相涉": "协作扶助",
    # 一般互动
    "萍水相逢": "一般互动",
    "宾主往还": "一般互动",
    "故旧往还": "一般互动",
    "悲喜相感": "一般互动",
}


def load_task2_data():
    text = TASK2_JS.read_text(encoding="utf-8")
    start = text.find("{")
    end = text.rfind("};")
    if end == -1:
        end = text.rfind("}")
    return json.loads(text[start : end + 1])


def normalize_play_id(raw):
    return str(int(raw))


def main():
    task2 = load_task2_data()
    plays_raw = task2["plays"]

    play_info = {str(p["script_id"]): p for p in json.loads(PLAY_INFO.read_text(encoding="utf-8"))}
    cluster_map = {
        str(item["play_id"]): int(item["final_cluster"])
        for item in json.loads(PLAY_CLUSTER_PLACE.read_text(encoding="utf-8"))
    }

    # play-level relation category presence and weights
    play_relation_cats = defaultdict(lambda: defaultdict(int))  # pid -> cat -> weight
    relation_totals = defaultdict(int)
    period_relation_counts = defaultdict(lambda: defaultdict(lambda: {"count": 0, "play_ids": []}))

    all_themes = set()

    for play in plays_raw:
        pid = normalize_play_id(play["id"])
        info = play_info.get(play["id"])
        if not info:
            info = play_info.get(pid.zfill(8))
        if not info:
            continue
        period = info.get("story_period") or "未知"
        for edge in play.get("edges", []):
            label = edge.get("label", "")
            cat = LABEL_TO_CATEGORY.get(label)
            if not cat:
                continue
            play_relation_cats[pid][cat] += edge.get("weight", 1)

        cats = set(play_relation_cats[pid].keys())
        for cat in cats:
            relation_totals[cat] += 1
            period_relation_counts[period][cat]["count"] += 1
            period_relation_counts[period][cat]["play_ids"].append(pid)
        for t in info.get("theme_tags", []):
            all_themes.add(t)

    total_plays = len([p for p in plays_raw if play_info.get(p["id"]) or play_info.get(normalize_play_id(p["id"]).zfill(8))])

    play_themes = {}
    play_narrative = {}
    for play in plays_raw:
        pid = normalize_play_id(play["id"])
        info = play_info.get(play["id"])
        if not info:
            info = play_info.get(pid.zfill(8))
        if not info:
            continue
        play_themes[pid] = info.get("theme_tags", [])
        narrative_idx = cluster_map.get(pid)
        play_narrative[pid] = NARRATIVE_MODES[narrative_idx] if narrative_idx is not None else None

    # relation -> theme co-occurrence (play-level)
    relation_theme_counts = defaultdict(lambda: defaultdict(lambda: {"count": 0, "play_ids": []}))
    # theme -> narrative co-occurrence
    theme_narrative_counts = defaultdict(lambda: defaultdict(lambda: {"count": 0, "play_ids": []}))
    # relation -> narrative co-occurrence
    relation_narrative_counts = defaultdict(lambda: defaultdict(lambda: {"count": 0, "play_ids": []}))

    for play in plays_raw:
        pid = normalize_play_id(play["id"])
        info = play_info.get(play["id"])
        if not info:
            info = play_info.get(pid.zfill(8))
        if not info:
            continue
        themes = info.get("theme_tags", [])
        narrative_idx = cluster_map.get(pid)
        narrative = NARRATIVE_MODES[narrative_idx] if narrative_idx is not None else None
        cats = set(play_relation_cats[pid].keys())
        for cat in cats:
            for t in themes:
                relation_theme_counts[cat][t]["count"] += 1
                relation_theme_counts[cat][t]["play_ids"].append(pid)
            if narrative:
                relation_narrative_counts[cat][narrative]["count"] += 1
                relation_narrative_counts[cat][narrative]["play_ids"].append(pid)
        if narrative:
            for t in themes:
                theme_narrative_counts[t][narrative]["count"] += 1
                theme_narrative_counts[t][narrative]["play_ids"].append(pid)

    sorted_periods = sorted(period_relation_counts.keys())
    sorted_themes = sorted(all_themes)

    # sankey data
    sankey_nodes = []
    for period in sorted_periods:
        sankey_nodes.append({"name": period, "layer": 0})
    for cat in RELATION_CATEGORIES:
        sankey_nodes.append({"name": cat, "layer": 1})
    for t in sorted_themes:
        sankey_nodes.append({"name": t, "layer": 2})
    for nm in NARRATIVE_MODES:
        sankey_nodes.append({"name": nm, "layer": 3, "itemStyle": {"color": "#8B7355"}})

    sankey_links = []
    # period -> relation category
    for period in sorted_periods:
        for cat in RELATION_CATEGORIES:
            rec = period_relation_counts[period][cat]
            if rec["count"] > 0:
                sankey_links.append({
                    "source": period,
                    "target": cat,
                    "value": rec["count"],
                    "play_ids": rec["play_ids"],
                })
    # relation category -> theme
    for cat in RELATION_CATEGORIES:
        for t in sorted_themes:
            rec = relation_theme_counts[cat][t]
            if rec["count"] > 0:
                sankey_links.append({
                    "source": cat,
                    "target": t,
                    "value": rec["count"],
                    "play_ids": rec["play_ids"],
                })
    # theme -> narrative mode
    for t in sorted_themes:
        for nm in NARRATIVE_MODES:
            rec = theme_narrative_counts[t][nm]
            if rec["count"] > 0:
                sankey_links.append({
                    "source": t,
                    "target": nm,
                    "value": rec["count"],
                    "play_ids": rec["play_ids"],
                })

    # triad graph data (relation categories, themes, narrative modes)
    triad_nodes = (
        [{"name": cat, "group": "角色关系", "value": relation_totals[cat]} for cat in RELATION_CATEGORIES]
        + [{"name": t, "group": "主题", "value": sum(theme_narrative_counts[t][nm]["count"] for nm in NARRATIVE_MODES)} for t in sorted_themes]
        + [{"name": nm, "group": "叙事模式", "value": sum(relation_narrative_counts[cat][nm]["count"] for cat in RELATION_CATEGORIES)} for nm in NARRATIVE_MODES]
    )
    triad_edges = []
    for cat in RELATION_CATEGORIES:
        for t in sorted_themes:
            rec = relation_theme_counts[cat][t]
            if rec["count"] > 0:
                triad_edges.append({"source": cat, "target": t, "value": rec["count"]})
    for t in sorted_themes:
        for nm in NARRATIVE_MODES:
            rec = theme_narrative_counts[t][nm]
            if rec["count"] > 0:
                triad_edges.append({"source": t, "target": nm, "value": rec["count"]})
    # 角色关系 -> 叙事模式 直连
    for cat in RELATION_CATEGORIES:
        for nm in NARRATIVE_MODES:
            rec = relation_narrative_counts[cat][nm]
            if rec["count"] > 0:
                triad_edges.append({"source": cat, "target": nm, "value": rec["count"]})

    # heatmap data: row-normalized percentages (normalize per theme / per narrative mode)
    theme_row_totals = {t: sum(relation_theme_counts[cat][t]["count"] for cat in RELATION_CATEGORIES) for t in sorted_themes}
    narrative_row_totals = {nm: sum(relation_narrative_counts[cat][nm]["count"] for cat in RELATION_CATEGORIES) for nm in NARRATIVE_MODES}

    heatmap_topic = []
    heatmap_topic_raw = []
    for xi, cat in enumerate(RELATION_CATEGORIES):
        for yi, t in enumerate(sorted_themes):
            rec = relation_theme_counts[cat][t]
            count = rec["count"]
            row_total = theme_row_totals[t]
            heatmap_topic.append({"x": xi, "y": yi, "value": round(count / row_total * 100, 2) if row_total else 0})
            heatmap_topic_raw.append({"x": xi, "y": yi, "count": count, "play_ids": rec["play_ids"]})

    heatmap_narrative = []
    heatmap_narrative_raw = []
    for xi, cat in enumerate(RELATION_CATEGORIES):
        for yi, nm in enumerate(NARRATIVE_MODES):
            rec = relation_narrative_counts[cat][nm]
            count = rec["count"]
            row_total = narrative_row_totals[nm]
            heatmap_narrative.append({"x": xi, "y": yi, "value": round(count / row_total * 100, 2) if row_total else 0})
            heatmap_narrative_raw.append({"x": xi, "y": yi, "count": count, "play_ids": rec["play_ids"]})

    output = {
        "relation_categories": RELATION_CATEGORIES,
        "category_colors": CATEGORY_COLORS,
        "themes": sorted_themes,
        "narrative_modes": NARRATIVE_MODES,
        "total_plays": total_plays,
        "relation_totals": {cat: relation_totals[cat] for cat in RELATION_CATEGORIES},
        "play_relation_cats": {pid: dict(cats) for pid, cats in play_relation_cats.items()},
        "play_themes": play_themes,
        "play_narrative": play_narrative,
        "sankey": {"nodes": sankey_nodes, "links": sankey_links},
        "triad": {"nodes": triad_nodes, "edges": triad_edges},
        "heatmap": {
            "topic": heatmap_topic,
            "narrative": heatmap_narrative,
            "topic_raw": heatmap_topic_raw,
            "narrative_raw": heatmap_narrative_raw,
        },
    }

    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUTPUT}")
    print("Relation totals:", output["relation_totals"])
    print("Sample triad edges:", triad_edges[:5])


if __name__ == "__main__":
    main()
