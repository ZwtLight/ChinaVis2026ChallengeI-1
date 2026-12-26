from __future__ import annotations

import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path


FAMILY_PLAYS = {"三娘教子", "桑园会", "汾河湾", "四郎探母", "武家坡", "探母"}
CASE_HINTS = ("乌盆", "铡", "审", "探案", "包公", "奇冤", "案", "法门寺", "打严嵩")

RELATION_RULES = [
    ("案堂对质", ("审", "招", "供", "犯", "堂", "跪", "案", "冤", "大人", "老爷")),
    ("上下承命", ("启禀", "传令", "将令", "得令", "遵命", "臣", "主公", "大王", "丞相", "元帅")),
    ("同帐谋议", ("商议", "计策", "主意", "合兵", "攻打", "退兵", "军", "兵", "将军", "同去")),
    ("故旧往还", ("贤弟", "仁兄", "兄长", "故人", "朋友", "相识", "认得", "久别", "相逢")),
    ("仇隙相争", ("骂", "恨", "怒", "打", "杀", "羞", "大胆", "该死", "可恨", "不是", "为何", "害")),
    ("患难相托", ("求", "救", "托", "拜托", "望乞", "可怜", "搭救", "保佑", "收留")),
    ("相扶相护", ("照应", "扶", "养", "保", "看顾", "照看", "服侍", "侍奉", "护送")),
]

THREE_KINGDOMS = {
    "蜀汉": ("诸葛", "孔明", "刘备", "关羽", "张飞", "赵云", "马谡", "王平", "姜维", "魏延", "关兴", "张苞", "黄忠"),
    "曹魏": ("司马", "曹操", "曹丕", "曹真", "曹仁", "张郃", "张合", "夏侯", "许褚", "许储", "邓艾", "钟会"),
    "东吴": ("孙权", "孙策", "周瑜", "鲁肃", "吕蒙", "陆逊", "黄盖", "甘宁"),
}

SONG_LIAO = {
    "宋": ("杨", "孟良", "焦赞", "寇准", "佘太君", "六郎", "延昭", "宗保", "桂英"),
    "辽": ("萧", "韩昌", "辽", "番", "铁镜", "耶律"),
}

KNOWN_RELATIONS = [
    (("刘备", "关羽"), "结义兄弟"),
    (("刘备", "张飞"), "结义兄弟"),
    (("关羽", "张飞"), "结义兄弟"),
    (("关羽", "关平"), "父子"),
    (("关羽", "关兴"), "父子"),
    (("刘备", "刘禅"), "父子"),
    (("曹操", "曹丕"), "父子"),
    (("曹操", "曹植"), "父子"),
    (("曹操", "曹彰"), "父子"),
    (("曹丕", "曹植"), "兄弟"),
    (("曹丕", "曹彰"), "兄弟"),
    (("曹植", "曹彰"), "兄弟"),
    (("司马懿", "司马师"), "父子"),
    (("司马懿", "司马昭"), "父子"),
    (("司马师", "司马昭"), "兄弟"),
    (("杨继业", "杨延昭"), "父子"),
    (("杨延昭", "杨宗保"), "父子"),
    (("佘太君", "杨延昭"), "母子"),
    (("杨宗保", "穆桂英"), "夫妻"),
    (("王春娥", "薛倚哥"), "母子"),
    (("薛保", "王春娥"), "主仆"),
    (("薛保", "薛倚哥"), "主仆"),
    (("包拯", "包兴"), "主仆"),
]


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def play_category(name: str) -> str:
    if name in FAMILY_PLAYS or any(hint in name for hint in FAMILY_PLAYS):
        return "家庭戏"
    if any(hint in name for hint in CASE_HINTS):
        return "公案戏"
    return "历史戏"


def compact_scene(scene: str) -> str:
    return scene if len(scene) <= 12 else scene[:12]


def pair_contains(a: str, b: str, left: str, right: str) -> bool:
    return (left in a and right in b) or (left in b and right in a)


def gender_hint(name: str, role_type: str) -> str:
    if "旦" in role_type or any(hint in name for hint in ("女", "姐", "妹", "姑娘", "小姐", "公主", "夫人", "娘娘")):
        return "女"
    if "生" in role_type or "净" in role_type or any(hint in name for hint in ("郎", "公子", "王", "将军")):
        return "男"
    return ""


def known_relation(a: str, b: str) -> tuple[str, str, float] | None:
    for (left, right), label in KNOWN_RELATIONS:
        if pair_contains(a, b, left, right):
            return label, f"人物谱系：{left}—{right}", 0.98
    return None


def reciprocal_address(
    a_text: str,
    b_text: str,
    left_terms: tuple[str, ...],
    right_terms: tuple[str, ...],
) -> bool:
    return (
        any(term in a_text for term in left_terms)
        and any(term in b_text for term in right_terms)
    ) or (
        any(term in b_text for term in left_terms)
        and any(term in a_text for term in right_terms)
    )


def role_relation_hint(
    a: str,
    b: str,
    role_types: dict[str, str],
    utterances: list[tuple[str, str]],
) -> tuple[str, str, float] | None:
    pair_text = f"{a}{b}{role_types.get(a, '')}{role_types.get(b, '')}"
    a_text = "。".join(content for speaker, content in utterances if speaker == a)
    b_text = "。".join(content for speaker, content in utterances if speaker == b)
    a_gender = gender_hint(a, role_types.get(a, ""))
    b_gender = gender_hint(b, role_types.get(b, ""))

    reciprocal_rules = (
        ("祖孙相称", ("祖父", "祖母", "爷爷", "奶奶"), ("孙儿", "孙女", "孙子"), "祖辈—孙辈"),
        ("婆媳相称", ("婆婆", "婆母"), ("媳妇", "儿媳"), "婆母—儿媳"),
        ("岳婿相称", ("岳父", "岳丈"), ("女婿", "贤婿"), "岳父—女婿"),
        ("叔侄相称", ("叔父", "叔叔", "伯父", "伯伯"), ("侄儿", "侄女", "小侄"), "叔伯—侄辈"),
        ("舅甥相称", ("舅父", "舅舅"), ("外甥", "甥儿"), "舅父—外甥"),
        ("姑侄相称", ("姑母", "姑姑"), ("侄儿", "侄女", "小侄"), "姑母—侄辈"),
    )
    for label, left_terms, right_terms, basis in reciprocal_rules:
        if reciprocal_address(a_text, b_text, left_terms, right_terms):
            return label, f"相邻对话形成双向称谓：{basis}", 0.84

    older_brother = ("兄长", "哥哥", "大哥", "仁兄")
    younger_brother = ("贤弟", "弟弟", "小弟")
    older_sister = ("姐姐", "姊姊", "大姐")
    younger_sister = ("妹妹", "小妹", "贤妹")
    if a_gender != "男" and b_gender != "男" and reciprocal_address(a_text, b_text, older_sister, younger_sister):
        return "姐妹相称", "相邻对话形成双向称谓：姐姐—妹妹", 0.86
    if a_gender != "女" and b_gender != "女" and reciprocal_address(a_text, b_text, older_brother, younger_brother):
        return "兄弟相称", "相邻对话形成双向称谓：兄长—弟弟", 0.86
    if {a_gender, b_gender} == {"男", "女"} and reciprocal_address(a_text, b_text, older_brother, younger_sister):
        return "兄妹相称", "相邻对话形成双向称谓：兄长—妹妹", 0.86
    if {a_gender, b_gender} == {"男", "女"} and reciprocal_address(a_text, b_text, older_sister, younger_brother):
        return "姐弟相称", "相邻对话形成双向称谓：姐姐—弟弟", 0.86

    husband_terms = ("相公", "夫君", "丈夫")
    wife_terms = ("娘子", "妻子", "夫人")
    if not (a_gender and b_gender and a_gender == b_gender) and reciprocal_address(
        a_text, b_text, husband_terms, wife_terms
    ):
        return "夫妻相称", "相邻对话形成双向称谓：夫—妻", 0.86

    father_terms = ("父亲", "爹爹", "父王", "爹啊", "爹")
    mother_terms = ("母亲", "娘亲", "母后", "娘啊", "娘")
    son_terms = ("我儿", "儿啊", "儿子", "犬子")
    daughter_terms = ("女儿", "闺女", "娇儿")
    child_terms = son_terms + daughter_terms
    if reciprocal_address(a_text, b_text, father_terms, child_terms):
        child_role = a if any(term in a_text for term in father_terms) else b
        parent_role = b if child_role == a else a
        parent_gender = gender_hint(parent_role, role_types.get(parent_role, ""))
        if parent_gender != "女":
            child_gender = gender_hint(child_role, role_types.get(child_role, ""))
            if not child_gender:
                child_gender = "女" if reciprocal_address(a_text, b_text, father_terms, daughter_terms) else "男"
            label = "父女相称" if child_gender == "女" else "父子相称"
            return label, f"相邻对话形成双向称谓：父亲—{'女儿' if child_gender == '女' else '儿子'}", 0.84
    if reciprocal_address(a_text, b_text, mother_terms, child_terms):
        child_role = a if any(term in a_text for term in mother_terms) else b
        parent_role = b if child_role == a else a
        parent_gender = gender_hint(parent_role, role_types.get(parent_role, ""))
        if parent_gender != "男":
            child_gender = gender_hint(child_role, role_types.get(child_role, ""))
            if not child_gender:
                child_gender = "女" if reciprocal_address(a_text, b_text, mother_terms, daughter_terms) else "男"
            label = "母女相称" if child_gender == "女" else "母子相称"
            return label, f"相邻对话形成双向称谓：母亲—{'女儿' if child_gender == '女' else '儿子'}", 0.84

    if "主" in pair_text and ("仆" in pair_text or "奴" in pair_text):
        return "主仆", "角色身份：主人—仆从", 0.86
    if "公主" in pair_text or "小姐" in pair_text:
        return "家族成员", "角色身份含家族称谓，但辈分未能确定", 0.58
    return None


def dominant_relation_from_text(text: str) -> tuple[str, int]:
    scores: list[tuple[str, int]] = []
    for label, words in RELATION_RULES:
        score = sum(text.count(word) for word in words)
        if score:
            scores.append((label, score))
    if not scores:
        return "", 0
    scores.sort(key=lambda item: item[1], reverse=True)
    return scores[0]


def camp_of(name: str, camps: dict[str, tuple[str, ...]]) -> str | None:
    for camp, hints in camps.items():
        if any(hint in name for hint in hints):
            return camp
    return None


def camp_relation(a: str, b: str, play_name: str) -> str | None:
    a3 = camp_of(a, THREE_KINGDOMS)
    b3 = camp_of(b, THREE_KINGDOMS)
    if a3 and b3:
        if a3 != b3:
            return "敌阵相持"
        return "同帐谋议"

    asong = camp_of(a, SONG_LIAO)
    bsong = camp_of(b, SONG_LIAO)
    if asong and bsong:
        if asong != bsong:
            return "敌国相争"
        return "同营相助"

    if "打鼓骂曹" in play_name and ({"祢衡", "曹操"} <= {a, b}):
        return "傲骨相抗"
    return None


def service_relation(a: str, b: str) -> str | None:
    servant_hints = ("报子", "旗牌", "军", "兵", "童儿", "太监", "内侍", "校尉", "院子", "家院")
    command_hints = ("诸葛", "司马", "曹操", "刘备", "赵云", "杨", "包公", "大王", "丞相", "元帅", "将军")
    a_servant = any(hint in a for hint in servant_hints)
    b_servant = any(hint in b for hint in servant_hints)
    a_command = any(hint in a for hint in command_hints)
    b_command = any(hint in b for hint in command_hints)
    if (a_servant and b_command) or (b_servant and a_command):
        return "主从承命"
    return None


def method_relation(methods: Counter) -> str:
    if not methods:
        return "同场相涉"
    method = methods.most_common(1)[0][0]
    if method.startswith("同"):
        return "同声相和"
    if "白" in method:
        return "宾主往还"
    if "念" in method:
        return "唱念相承"
    if "哭" in method or "叫头" in method:
        return "悲喜相感"
    if "摇板" in method or "原板" in method or "慢板" in method or "快板" in method:
        return "唱段相和"
    return "同场相涉"


def relation_label(
    play_name: str,
    a: str,
    b: str,
    methods: Counter,
    contents: list[str],
    utterances: list[tuple[str, str]],
    role_types: dict[str, str],
    turns: int,
    co_scene: int,
) -> tuple[str, str, float]:
    text = "。".join(contents[:16])
    known = known_relation(a, b)
    if known:
        return known
    family = role_relation_hint(a, b, role_types, utterances)
    if family and family[2] >= 0.85:
        return family
    camp = camp_relation(a, b, play_name)
    if camp:
        return camp, "人物阵营与历史背景", 0.82
    service = service_relation(a, b)
    if service:
        return service, "角色身份与传令互动", 0.8
    if play_name == "三娘教子" and {"王春娥", "薛倚哥"} == {a, b}:
        return "母子", "剧目人物谱系", 0.98
    if play_name == "三娘教子" and "薛保" in {a, b}:
        return "主仆", "剧目人物谱系", 0.96
    text_label, score = dominant_relation_from_text(text)

    if family and (play_category(play_name) == "家庭戏" or score <= 2):
        return family
    if text_label:
        return text_label, "台词语义关键词", min(0.9, 0.58 + score * 0.04)
    if turns >= 8:
        return method_relation(methods), "高频连续对白与唱白方式", 0.62
    if co_scene >= 2:
        return "同场相涉", "多场共同出现", 0.52
    return "萍水相逢", "低频同场或相邻对白", 0.38


def insight_for(category: str) -> str:
    return {
        "历史戏": "历史戏中常见君臣、将帅、谋士之间的商议与传令关系，网络往往由少数高连接人物牵引。",
        "家庭戏": "家庭戏中人物规模较小，但亲缘、教诲、照应关系更集中，关系密度通常更高。",
        "公案戏": "公案戏围绕案件推进，审问、申诉、证言与权力关系更突出，网络常呈现案情链式结构。",
    }[category]


def build_network(tables_dir: Path, max_plays: int | None) -> dict:
    plays = read_csv(tables_dir / "plays.csv")
    roles = read_csv(tables_dir / "roles.csv")
    lines = read_csv(tables_dir / "lines.csv")
    if max_plays:
        plays = plays[:max_plays]
    play_ids = {play["play_id"] for play in plays}

    roles_by_play: dict[str, dict[str, str]] = defaultdict(dict)
    for role in roles:
        if role["play_id"] in play_ids:
            roles_by_play[role["play_id"]][role["role"]] = role["role_type"]

    lines_by_play: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in lines:
        if row["play_id"] in play_ids:
            lines_by_play[row["play_id"]].append(row)

    output_plays = []
    for play in plays:
        play_id = play["play_id"]
        play_name = play["play_name"]
        speech_rows = [row for row in lines_by_play[play_id] if row["row_type"] == "台词" and row["role"]]
        role_types = roles_by_play[play_id]

        char_by_role = Counter()
        count_by_role = Counter()
        method_by_role: dict[str, Counter] = defaultdict(Counter)
        for row in speech_rows:
            char_by_role[row["role"]] += int(row["char_count"] or 0)
            count_by_role[row["role"]] += 1
            method_by_role[row["role"]][row["method"]] += 1

        kept_roles = [name for name, _ in char_by_role.most_common(12)]
        for name in role_types:
            if name not in kept_roles and len(kept_roles) < 12:
                kept_roles.append(name)

        adjacent = defaultdict(
            lambda: {
                "turns": 0,
                "methods": Counter(),
                "contents": [],
                "utterances": [],
                "scenes": Counter(),
            }
        )
        previous = None
        for row in speech_rows:
            if row["role"] not in kept_roles:
                previous = row
                continue
            if previous and previous["role"] in kept_roles and previous["role"] != row["role"] and previous["scene"] == row["scene"]:
                key = tuple(sorted((previous["role"], row["role"])))
                adjacent[key]["turns"] += 1
                adjacent[key]["methods"][row["method"]] += 1
                adjacent[key]["contents"].append(row["content"])
                adjacent[key]["utterances"].append((previous["role"], previous["content"]))
                adjacent[key]["utterances"].append((row["role"], row["content"]))
                adjacent[key]["scenes"][row["scene"]] += 1
            previous = row

        scene_roles: dict[str, set[str]] = defaultdict(set)
        for row in speech_rows:
            if row["role"] in kept_roles:
                scene_roles[row["scene"]].add(row["role"])

        co_scene = Counter()
        for scene, names in scene_roles.items():
            for pair in combinations(sorted(names), 2):
                co_scene[pair] += 1
                adjacent[pair]["scenes"][scene] += 1

        edges = []
        degree = Counter()
        possible_pairs = len(kept_roles) * (len(kept_roles) - 1) / 2
        direct_pair_count = sum(1 for info in adjacent.values() if info["turns"] > 0)
        co_scene_pair_count = sum(1 for pair in adjacent if co_scene[pair] > 0)
        for pair, info in adjacent.items():
            turns = info["turns"]
            common_scene = co_scene[pair]
            if turns == 0 and common_scene < 1:
                continue
            weight = turns * 2 + common_scene
            if weight < 2:
                continue
            a, b = pair
            degree[a] += weight
            degree[b] += weight
            label, relation_basis, relation_confidence = relation_label(
                play_name,
                a,
                b,
                info["methods"],
                info["contents"],
                info["utterances"],
                role_types,
                turns,
                common_scene,
            )
            scene_sample = compact_scene(info["scenes"].most_common(1)[0][0]) if info["scenes"] else "正文"
            edges.append(
                {
                    "source": re.sub(r"\s+", "", a),
                    "target": re.sub(r"\s+", "", b),
                    "label": label,
                    "weight": weight,
                    "turns": turns,
                    "coScenes": common_scene,
                    "sceneSample": scene_sample,
                    "relationBasis": relation_basis,
                    "relationConfidence": round(relation_confidence, 2),
                }
            )

        edges.sort(key=lambda item: item["weight"], reverse=True)
        full_edge_count = len(edges)
        edges = edges[:24]
        edge_roles = {edge["source"] for edge in edges} | {edge["target"] for edge in edges}

        nodes = []
        for name in kept_roles:
            node_id = re.sub(r"\s+", "", name)
            if node_id not in edge_roles and len(nodes) >= 8:
                continue
            dominant_method = method_by_role[name].most_common(1)[0][0] if method_by_role[name] else ""
            nodes.append(
                {
                    "id": node_id,
                    "name": name,
                    "roleType": role_types.get(name, ""),
                    "charCount": char_by_role[name],
                    "lineCount": count_by_role[name],
                    "dominantMethod": dominant_method,
                    "degree": degree[name],
                }
            )

        node_index = {node["id"]: index for index, node in enumerate(nodes)}
        scene_names = list(dict.fromkeys(row["scene"] for row in speech_rows if row["scene"]))
        scene_index = {name: index for index, name in enumerate(scene_names)}
        story_events = []
        previous_event = None
        for row in speech_rows:
            role_id = re.sub(r"\s+", "", row["role"])
            if role_id not in node_index or row["scene"] not in scene_index:
                continue
            event = [scene_index[row["scene"]], node_index[role_id]]
            if event != previous_event:
                story_events.append(event)
                previous_event = event

        center_id = re.sub(r"\s+", "", nodes[0]["name"]) if nodes else ""
        method_stats = Counter(row["method"] for row in speech_rows if row["method"]).most_common(8)
        category = play_category(play_name)
        output_plays.append(
            {
                "id": play_id,
                "name": play_name,
                "category": category,
                "centerId": center_id,
                "metrics": {
                    "roleCount": int(play["role_count"] or 0),
                    "lineCount": int(play["line_count"] or 0),
                    "stageDirectionCount": int(play["stage_direction_count"] or 0),
                    "analysisRoleCount": len(kept_roles),
                    "fullEdgeCount": full_edge_count,
                    "interactionDensity": round(direct_pair_count / possible_pairs, 4) if possible_pairs else 0,
                    "coSceneDensity": round(co_scene_pair_count / possible_pairs, 4) if possible_pairs else 0,
                },
                "methodStats": [{"method": method, "count": count} for method, count in method_stats],
                "insight": insight_for(category),
                "nodes": nodes,
                "edges": edges,
                "storyScenes": [compact_scene(name) for name in scene_names],
                "storyEvents": story_events,
            }
        )

    return {"plays": output_plays}


def main() -> None:
    parser = argparse.ArgumentParser(description="Build character relation network data from structured opera CSV files.")
    parser.add_argument("tables_dir", type=Path)
    parser.add_argument("output_js", type=Path)
    parser.add_argument("--max-plays", type=int, default=None)
    args = parser.parse_args()

    data = build_network(args.tables_dir, args.max_plays)
    args.output_js.parent.mkdir(parents=True, exist_ok=True)
    args.output_js.write_text(
        "window.OPERA_NETWORK_DATA = "
        + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {args.output_js} with {len(data['plays'])} play(s)")


if __name__ == "__main__":
    main()
