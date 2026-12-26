import json
import os
import math
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, 'data', 'Module3')

rawThemeNames = ['忠义', '权谋', '战争', '亲情', '离散', '悲情', '宫廷', '使命', '牺牲', '幽冥']
themeOrder = ['忠义家国', '权谋政治', '亲情伦理', '爱情婚姻', '正义审判', '冲突复仇', '命运悲剧', '神异教化']
themeGroupMap = {
    '忠义': '忠义家国',
    '战争': '忠义家国',
    '权谋': '权谋政治',
    '宫廷': '正义审判',
    '亲情': '亲情伦理',
    '离散': '亲情伦理',
    '悲情': '爱情婚姻',
    '牺牲': '冲突复仇',
    '使命': '命运悲剧',
    '幽冥': '神异教化'
}
themeKeywords = {
    '忠义家国': '忠义、家国、忠诚',
    '权谋政治': '权谋、政治、策略',
    '亲情伦理': '亲情、伦理、家庭',
    '爱情婚姻': '爱情、婚姻、情感',
    '正义审判': '正义、审判、法理',
    '冲突复仇': '冲突、复仇、对抗',
    '命运悲剧': '命运、悲剧、宿命',
    '神异教化': '神异、教化、超自然'
}
genreOrder = [
    {'id': 'mini-history', 'name': '历史戏', 'icon': '史', 'description': '历史戏：以忠义与战争为主。', 'keywords': ['国', '汉', '唐', '宋', '明', '清', '曹', '刘', '关', '张', '赵', '诸葛', '司马', '孙', '岳', '杨家', '将', '军', '兵', '战', '阵', '取', '破', '关', '城', '营', '单刀', '空城', '失街亭']},
    {'id': 'mini-family', 'name': '家庭戏', 'icon': '家', 'description': '家庭戏：突出亲情与伦理抉择。', 'keywords': ['母', '父', '子', '儿', '女', '孝', '家', '教子', '寄子', '孟母', '桑园', '望儿', '探母', '认母', '夫妻', '兄弟']},
    {'id': 'mini-case', 'name': '公案戏', 'icon': '案', 'description': '公案戏：以权谋与审判为核心。', 'keywords': ['案', '审', '铡', '断', '官', '狱', '诉', '状', '堂', '乌盆', '清官', '打龙袍', '玉堂春', '双包', '刺汤', '法']},
    {'id': 'mini-love', 'name': '爱情戏', 'icon': '爱', 'description': '爱情戏：聚焦情感纠葛与离合。', 'keywords': ['爱', '情', '婚', '姻', '缘', '鸾', '凤', '钗', '镯', '西厢', '春闺', '梅龙', '拾玉镯', '花魁', '佳期', '鸳鸯', '红楼', '黛玉']},
    {'id': 'mini-legend', 'name': '传奇戏', 'icon': '传', 'description': '传奇戏：以奇幻与人物传奇为主。', 'keywords': ['神', '仙', '佛', '鬼', '魂', '妖', '梦', '雷', '天', '阴阳', '目莲', '白蛇', '龙', '洞', '山', '寺', '庙', '莲', '精']},
    {'id': 'mini-world', 'name': '世情戏', 'icon': '世', 'description': '世情戏：刻画人情世故与社会议题。', 'keywords': ['卖', '借', '打渔', '闹', '骂', '表功', '花鼓', '酒', '楼', '园', '宴', '会', '院', '亭', '店', '庄', '生活', '世情']}
]
periodOrder = ['神话传奇', '先秦两汉', '三国两晋南北朝', '隋唐五代', '宋', '元', '明', '清', '近现代']
clusterThemeMap = {
    0: '权谋政治',
    1: '神异教化',
    2: '冲突复仇',
    3: '命运悲剧',
    4: '亲情伦理',
    5: '爱情婚姻',
    6: '正义审判',
    7: '忠义家国'
}
clusterGenreMap = {
    0: '历史戏',
    1: '传奇戏',
    2: '公案戏',
    3: '历史戏',
    4: '家庭戏',
    5: '爱情戏',
    6: '公案戏',
    7: '历史戏'
}
themeLexicon = {
    '忠义家国': ['忠', '义', '国', '将', '军', '兵', '战', '阵', '取', '破', '城', '关', '营', '单刀', '空城', '失街亭', '小商河', '杨家', '岳'],
    '权谋政治': ['计', '谋', '策', '兵符', '宫', '朝', '宴', '严嵩', '曹', '司马', '诸葛', '借东风', '群英', '连环', '反间', '权'],
    '亲情伦理': ['母', '父', '子', '儿', '女', '孝', '教子', '寄子', '孟母', '家', '嫂', '望儿', '探母', '认母', '兄弟'],
    '爱情婚姻': ['爱', '情', '婚', '姻', '缘', '鸾', '凤', '钗', '镯', '西厢', '春闺', '梅龙', '花魁', '佳期', '黛玉', '红楼'],
    '正义审判': ['案', '审', '铡', '断', '官', '狱', '诉', '状', '堂', '乌盆', '清官', '打龙袍', '玉堂春', '包', '法'],
    '冲突复仇': ['仇', '杀', '斩', '刺', '刀', '剑', '斗', '打', '闹', '夺', '反', '血', '破', '战', '虎', '泼水'],
    '命运悲剧': ['哭', '葬', '冤', '梦', '离', '别', '亡', '死', '断臂', '焚稿', '祭', '碑', '苦', '难', '赵五娘', '黛玉'],
    '神异教化': ['神', '仙', '佛', '鬼', '魂', '妖', '雷', '天', '目莲', '阴阳', '白蛇', '龙', '洞', '山', '寺', '庙', '梦']
}
periodLexicon = {
    '神话传奇': ['目莲', '阴阳', '白蛇', '游湖', '思凡', '天仙', '神仙', '鬼魂', '妖狐', '雷峰', '龙宫', '宝莲', '槐荫', '水漫金山'],
    '先秦两汉': ['春秋', '战国', '秦', '楚', '汉', '项羽', '刘邦', '韩信', '伍子胥', '鱼肠', '荆轲', '孙膑', '纪母'],
    '三国两晋南北朝': ['三国', '曹', '刘备', '关羽', '张飞', '赵云', '诸葛', '孔明', '司马', '孙权', '周瑜', '吕布', '貂蝉', '姜维', '马谡', '空城', '失街亭', '群英', '取成都'],
    '隋唐五代': ['隋', '唐', '杨广', '秦琼', '尉迟', '薛仁贵', '罗成', '瓦岗', '李世民', '程咬金', '樊梨花', '安禄山', '贵妃'],
    '宋': ['宋', '岳飞', '杨家', '包拯', '打龙袍', '狸猫', '金水桥', '潘仁美', '穆桂英', '寇准', '呼延', '宋江', '武松', '林冲', '卢俊义', '梁山'],
    '元': ['元', '窦娥', '关汉卿', '西厢', '赵氏孤儿', '汉宫秋'],
    '明': ['明', '严嵩', '海瑞', '徐达', '朱元璋', '陈友谅'],
    '清': ['清', '乾隆', '嘉庆', '康熙', '雍正', '珍珠塔', '施公'],
    '近现代': ['红灯记', '沙家浜', '智取威虎山', '杜鹃山', '现代', '革命', '铁道']
}


def parse_json_list(value):
    raw = str(value or '').strip()
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return [str(item).strip() for item in parsed if str(item).strip()]
    except Exception:
        pass
    return [item.replace('"', '').strip() for item in raw.replace('[', '').replace(']', '').split(',') if item.strip()]


def normalize_play_id(value):
    match = str(value or '').lstrip('0').split('.')[0]
    return match or '0'


def remap_theme_name(name):
    if name in themeOrder:
        return name
    return themeGroupMap.get(name, name)


def remap_genre(value):
    text = str(value or '').strip()
    names = [g['name'] for g in genreOrder]
    if text in names:
        return text
    if '历史' in text:
        return '历史戏'
    if '家庭' in text:
        return '家庭戏'
    if '公案' in text:
        return '公案戏'
    if '爱情' in text:
        return '爱情戏'
    if '神话' in text or '传奇' in text:
        return '传奇戏'
    if '社会' in text or '市井' in text or '世情' in text:
        return '世情戏'
    return '世情戏'


def remap_period(value):
    text = str(value or '').strip()
    if text in periodOrder:
        return text
    if '神话' in text or '传奇' in text:
        return '神话传奇'
    if '先秦' in text or '两汉' in text or text == '汉':
        return '先秦两汉'
    if '三国' in text or '两晋' in text or '南北朝' in text:
        return '三国两晋南北朝'
    if '隋' in text or '唐' in text or '五代' in text:
        return '隋唐五代'
    if '宋' in text:
        return '宋'
    if '元' in text:
        return '元'
    if '明' in text:
        return '明'
    if '清' in text:
        return '清'
    if '近' in text or '现代' in text:
        return '近现代'
    return '近现代'


def normalized_theme_tags(row):
    tags = [remap_theme_name(t) for t in parse_json_list(row.get('theme_tags'))]
    tags = [t for t in tags if t in themeOrder]
    primary = remap_theme_name(row.get('primary_theme', ''))
    if primary in themeOrder:
        tags.insert(0, primary)
    return list(dict.fromkeys(tags))


def theme_scores_from_tags(tags):
    return {theme: (1 if theme in tags else 0) for theme in themeOrder}


def keyword_score(text, words):
    return sum((1.5 if len(word) > 1 else 0.8) for word in words if word and word in text)


def values_from_tag_shares(records, labels, label_of, total_mode='count'):
    label_index = {label: i for i, label in enumerate(labels)}
    counts = [0] * len(labels)
    tag_counts = {theme: [0] * len(labels) for theme in themeOrder}
    for record in records:
        idx = label_index.get(label_of(record))
        if idx is None:
            continue
        counts[idx] += 1
        tags = record.get('themeTags') or [t for t, v in record.get('themeScores', {}).items() if v > 0]
        for theme in tags:
            if theme in tag_counts:
                tag_counts[theme][idx] += 1
    max_count = max(1, *counts)
    total_values = []
    for count in counts:
        if not count:
            total_values.append(0)
        elif total_mode == 'percent':
            total_values.append(100)
        elif total_mode == 'index':
            total_values.append(round(math.sqrt(count / max_count) * 1000) / 10)
        else:
            total_values.append(count)
    values = {}
    for theme in themeOrder:
        values[theme] = []
        for i, label in enumerate(labels):
            total_tags = sum(tag_counts[t][i] for t in themeOrder)
            if not counts[i] or not total_tags:
                values[theme].append(0)
            else:
                values[theme].append(round((total_values[i] * tag_counts[theme][i] / total_tags) * 10) / 10)
    return {'values': values, 'counts': counts, 'totals': total_values}


def summarize_tagged_genre(records, bin_count=7):
    sorted_records = sorted(records, key=lambda r: r.get('originalIndex', 0))
    bins = []
    for i in range(bin_count):
        if not sorted_records:
            bins.append([])
            continue
        start = math.floor(i * len(sorted_records) / bin_count)
        end = math.floor((i + 1) * len(sorted_records) / bin_count)
        bins.append(sorted_records[start:max(start + 1, end)])
    labels = ['第{}段'.format(i + 1) for i in range(bin_count)]
    records_by_bin = []
    for bin_idx, bin_records in enumerate(bins):
        for record in bin_records:
            rec = dict(record)
            rec['miniBin'] = labels[bin_idx]
            records_by_bin.append(rec)
    result = values_from_tag_shares(records_by_bin, labels, lambda r: r['miniBin'])
    return {
        'labels': labels,
        'records': [bin_records[math.floor(len(bin_records) / 2)] if bin_records else None for bin_records in bins],
        'binCounts': [len(b) for b in bins],
        'data': result['values']
    }


def theme_meta_from_values(values_by_theme):
    return {theme: {'keywords': themeKeywords[theme], 'values': [round(v * 10) / 10 for v in values_by_theme[theme]]} for theme in themeOrder}


def shape_river_values(period_theme_sums, period_counts, period_confidence_sums, period_dominance_sums):
    raw_totals = [sum(period_theme_sums[theme][i] for theme in themeOrder) for i in range(len(periodOrder))]
    max_raw = max(1, *raw_totals)
    volume_inputs = []
    for i, _ in enumerate(periodOrder):
        if not period_counts[i]:
            volume_inputs.append(0)
            continue
        avg_confidence = period_confidence_sums[i] / period_counts[i]
        avg_dominance = period_dominance_sums[i] / period_counts[i]
        raw_factor = (raw_totals[i] / max_raw) ** 0.9
        confidence_factor = 0.68 + avg_confidence * 0.56
        dominance_factor = 0.62 + min(1, avg_dominance / 100) * 0.86
        volume_inputs.append(raw_factor * confidence_factor * dominance_factor)
    non_zero = [v for v in volume_inputs if v > 0]
    min_volume = min(non_zero) if non_zero else 0
    max_volume = max(1, *volume_inputs)
    max_count = max(1, *period_counts)
    target_totals = []
    for i, value in enumerate(volume_inputs):
        if not value:
            target_totals.append(0)
            continue
        spread = value / max_volume if max_volume == min_volume else (value - min_volume) / (max_volume - min_volume)
        data_lift = max(0, spread) ** 1.55
        count_lift = ((period_counts[i] or 0) / max_count) ** 0.55
        edge_taper = 0.58 + 0.42 * math.sin(math.pi * i / max(1, len(periodOrder) - 1))
        target_totals.append((28 + data_lift * 230) * (0.78 + count_lift * 0.42) * edge_taper)
    shaped = {theme: [0] * len(periodOrder) for theme in themeOrder}
    for i, _ in enumerate(periodOrder):
        raw_total = raw_totals[i]
        if not raw_total or not target_totals[i]:
            continue
        weighted = [(period_theme_sums[theme][i] / raw_total) ** 1.18 for theme in themeOrder]
        share_total = sum(weighted) or 1
        for theme_idx, theme in enumerate(themeOrder):
            shaped[theme][i] = (weighted[theme_idx] / share_total) * target_totals[i]
    return shaped


def build_analysis_data(theme_rows, period_rows):
    period_by_id = {normalize_play_id(row.get('script_id')): row for row in period_rows}
    analyzed = []
    for index, row in enumerate(theme_rows):
        play_id = normalize_play_id(row.get('script_id'))
        period_row = period_by_id.get(play_id)
        genre_tags = parse_json_list(row.get('genre_tags'))
        theme_tags = normalized_theme_tags(row)
        period = remap_period(period_row.get('story_period') if period_row else None)
        original_index = int(''.join(filter(str.isdigit, str(row.get('script_id', '')))) or index)
        analyzed.append({
            'index': index,
            'originalIndex': original_index,
            'playId': play_id,
            'scriptId': row.get('script_id'),
            'playName': row.get('title'),
            'genre': remap_genre(row.get('primary_genre') or (genre_tags[0] if genre_tags else '')),
            'period': period or '近现代',
            'confidence': float(period_row.get('period_confidence', 1) if period_row else 1),
            'cluster': row.get('primary_theme') or '',
            'themeTags': theme_tags,
            'themeScores': theme_scores_from_tags(theme_tags),
            'originalFilename': '{}_{}.json'.format(row.get('script_id', ''), row.get('title', '')),
            'sourceSummary': row.get('summary', ''),
            'periodEvidence': period_row.get('period_evidence', '') if period_row else '',
            'periodReasoning': period_row.get('period_reasoning', '') if period_row else ''
        })
    analyzed = [r for r in analyzed if r['playId'] and r['playName'] and r['period'] in periodOrder]

    river_result = values_from_tag_shares(analyzed, periodOrder, lambda r: r['period'], total_mode='index')

    by_genre = defaultdict(list)
    for record in analyzed:
        by_genre[record['genre']].append(record)
    multi = []
    for genre in genreOrder:
        genre_records = by_genre.get(genre['name'], [])
        summary = summarize_tagged_genre(genre_records, 7)
        multi.append({
            'id': genre['id'],
            'name': genre['name'],
            'icon': genre['icon'],
            'color': genre.get('color'),
            'labels': summary['labels'],
            'records': summary['records'],
            'binCounts': summary['binCounts'],
            'base': [0] * len(summary['labels']),
            'data': summary['data'],
            'sourceCount': len(genre_records),
            'description': genre['description']
        })

    edge_weights = defaultdict(float)
    for record in analyzed:
        tags = record['themeTags'] if record['themeTags'] else [remap_theme_name(record['cluster'])]
        tags = [t for t in tags if t in themeOrder]
        for i in range(len(tags)):
            for j in range(i + 1, len(tags)):
                pair = sorted([tags[i], tags[j]])
                edge_weights['|'.join(pair)] += 1
    max_edge = max(1, *edge_weights.values())
    cooccurrence = sorted(
        [[a, b, round(v / max_edge * 100) / 100] for key, v in edge_weights.items() for a, b in [key.split('|')]],
        key=lambda x: x[2], reverse=True
    )[:18]

    return {
        'cooccurrence': cooccurrence,
        'multi': multi,
        'playRecords': analyzed,
        'riverModes': {
            'era': {
                'title': '主题河流图（按真实年代分类）',
                'labels': periodOrder,
                'base': [0] * len(periodOrder),
                'phaseLabels': [],
                'marks': [{'label': '三国两晋南北朝', 'index': 2}, {'label': '近现代', 'index': 8}],
                'dividers': periodOrder,
                'metric': 'index',
                'counts': river_result['counts'],
                'totals': river_result['totals'],
                'meta': theme_meta_from_values(river_result['values'])
            }
        },
        'analysisSummary': {
            'total': len(analyzed),
            'periodCounts': river_result['counts'],
            'genreCounts': {genre['name']: len(by_genre.get(genre['name'], [])) for genre in genreOrder},
            'source': 'play_theme_tags.json + story_periods.json'
        }
    }


def main():
    with open(os.path.join(OUT_DIR, 'play_theme_tags.json'), 'r', encoding='utf-8') as f:
        theme_rows = json.load(f)
    with open(os.path.join(OUT_DIR, 'story_periods.json'), 'r', encoding='utf-8') as f:
        period_rows = json.load(f)
    data = build_analysis_data(theme_rows, period_rows)
    with open(os.path.join(OUT_DIR, 'theme_analysis.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print('Generated theme_analysis.json with {} records'.format(data['analysisSummary']['total']))


if __name__ == '__main__':
    main()
