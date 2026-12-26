from flask import Flask, Response, jsonify, request
from flask_cors import CORS
import json
import os
from functools import lru_cache

app = Flask(__name__)
CORS(app)

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', 'data')

def read_json(filename):
    filepath = os.path.join(DATA_DIR, filename)
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

@app.route('/')
def index():
    return jsonify({
        "message": "京剧剧本可视分析系统 API",
        "version": "1.0.0",
        "endpoints": {
            "文档": "/docs",
            "角色关系与剧目谱系": "GET /api/module2_network",
            "剧本列表": "GET /api/plays",
            "桑基图数据": "GET /api/sankey_data",
            "角色网络图": "GET /api/character_network",
            "主题网络图": "GET /api/theme_network",
            "叙事曲线": "GET /api/narrative_curve?play_id=xxx",
            "角色主题阶段": "GET /api/role_theme_stage?play_id=xxx",
            "主题河流": "GET /api/theme_river?play_id=xxx",
            "界面3主题分析": "GET /api/module3_theme_analysis"
        }
    })

@app.route('/docs')
def docs():
    return jsonify({
        "title": "京剧剧本可视分析系统 API 文档",
        "description": "提供京剧剧本的桑基图、网络图、叙事曲线、角色主题分析等数据接口",
        "endpoints": [
            {
                "path": "GET /api/plays",
                "description": "获取剧本列表",
                "response": {
                    "plays": [{"id": "string", "name": "string", "author": "string", "year": "string"}]
                }
            },
            {
                "path": "GET /api/sankey_data",
                "description": "获取角色特征到行当的桑基图数据",
                "response": {
                    "nodes": [{"name": "string"}],
                    "links": [{"source": "string", "target": "string", "value": "number"}]
                }
            },
            {
                "path": "GET /api/character_network",
                "description": "获取角色关系网络图数据",
                "response": {
                    "nodes": [{"id": "string", "group": "string", "degree": "number"}],
                    "edges": [{"source": "string", "target": "string", "weight": "number"}]
                }
            },
            {
                "path": "GET /api/theme_network",
                "description": "获取主题共现网络图数据",
                "response": {
                    "nodes": [{"id": "string", "group": "string"}],
                    "edges": [{"source": "string", "target": "string", "weight": "number"}]
                }
            },
            {
                "path": "GET /api/narrative_curve",
                "description": "获取叙事张力曲线数据",
                "parameters": {"play_id": "剧本ID，可选"},
                "response": {
                    "progress": ["number"],
                    "tension": ["number"],
                    "stages": [{"start": "number", "end": "number", "label": "string"}]
                }
            },
            {
                "path": "GET /api/role_theme_stage",
                "description": "获取角色-主题承载关系数据",
                "parameters": {"play_id": "剧本ID，可选"},
                "response": {
                    "stages": ["string"],
                    "roles": ["string"],
                    "matrix": [["number"]]
                }
            },
            {
                "path": "GET /api/theme_river",
                "description": "获取主题河流图数据",
                "parameters": {"play_id": "剧本ID，可选"},
                "response": {
                    "progress": ["number"],
                    "themes": {"theme_name": ["number"]}
                }
            },
            {
                "path": "GET /api/module3_theme_analysis",
                "description": "获取界面3主题分析数据",
                "response": {
                    "cooccurrence": ["array"],
                    "multi": ["array"],
                    "playRecords": ["array"],
                    "riverModes": ["object"]
                }
            }
        ]
    })

@app.route('/api/plays')
def get_plays():
    data = read_json(os.path.join('Module5', 'plays.json'))
    return jsonify(data)

@app.route('/api/sankey_data')
def get_sankey_data():
    play_id = request.args.get('play_id', 'three_kingdoms_1')
    try:
        data = read_json(os.path.join('Module5', f'sankey_data_{play_id}.json'))
    except:
        data = read_json(os.path.join('Module5', 'sankey_data.json'))
    return jsonify(data)

@app.route('/api/character_network')
def get_character_network():
    play_id = request.args.get('play_id', 'three_kingdoms_1')
    try:
        data = read_json(os.path.join('Module5', f'character_network_{play_id}.json'))
    except:
        data = read_json(os.path.join('Module5', 'character_network.json'))
    return jsonify(data)

@app.route('/api/theme_network')
def get_theme_network():
    play_id = request.args.get('play_id', 'three_kingdoms_1')
    try:
        data = read_json(os.path.join('Module5', f'theme_network_{play_id}.json'))
    except:
        data = read_json(os.path.join('Module5', 'theme_network.json'))
    return jsonify(data)

def get_play_name_by_id(play_id):
    try:
        plays_data = read_json(os.path.join('Module5', 'plays.json'))
        for play in plays_data.get('plays', []):
            if play.get('id') == str(play_id):
                return play.get('name', play_id)
    except:
        pass
    return play_id

@app.route('/api/narrative_curve')
def get_narrative_curve():
    play_id = request.args.get('play_id', '1001001')
    try:
        data = read_json(os.path.join('Module5', f'narrative_curve_{play_id}.json'))
    except:
        data = read_json(os.path.join('Module5', 'narrative_curve.json'))
        data['play_id'] = play_id
        data['play_name'] = get_play_name_by_id(play_id)
    return jsonify(data)

@app.route('/api/role_theme_stage')
def get_role_theme_stage():
    play_id = request.args.get('play_id', '1001001')
    try:
        data = read_json(os.path.join('Module5', f'role_theme_stage_{play_id}.json'))
    except:
        data = read_json(os.path.join('Module5', 'role_theme_stage.json'))
        data['play_id'] = play_id
        data['play_name'] = get_play_name_by_id(play_id)
    return jsonify(data)

@app.route('/api/theme_river')
def get_theme_river():
    play_id = request.args.get('play_id', '1001001')
    try:
        data = read_json(os.path.join('Module5', f'theme_river_{play_id}.json'))
    except:
        data = read_json(os.path.join('Module5', 'theme_river.json'))
        data['play_id'] = play_id
        data['play_name'] = get_play_name_by_id(play_id)
    return jsonify(data)

@app.route('/api/play_cluster_place')
def get_play_cluster_place():
    data = read_json(os.path.join('Module4', 'play_cluster_place.json'))
    return jsonify(data)

@app.route('/api/play_cluster_develop')
def get_play_cluster_develop():
    play_id = request.args.get('play_id')
    data = read_json(os.path.join('Module4', 'play_cluster_debelop.json'))
    if play_id:
        play_id_str = str(play_id).strip()
        play_id_int = int(play_id_str) if play_id_str.isdigit() else None
        for item in data:
            item_id = item.get('play_id')
            if str(item_id) == play_id_str or (play_id_int is not None and item_id == play_id_int):
                return jsonify(item)
        return jsonify({"error": "剧本未找到", "play_id": play_id}), 404
    return jsonify(data)

@app.route('/api/cluster_trends')
def get_cluster_trends():
    data = read_json(os.path.join('Module4', 'cluster_trends.json'))
    return jsonify(data)

@app.route('/api/play_info')
def get_play_info():
    play_id = request.args.get('play_id')
    data = read_json(os.path.join('Module4', 'play_info.json'))
    if play_id:
        play_id_str = str(play_id).strip()
        play_id_int = int(play_id_str) if play_id_str.isdigit() else None
        for item in data:
            sid = str(item.get('script_id', '')).strip()
            pid = item.get('play_id')
            if sid == play_id_str or str(pid) == play_id_str or (play_id_int is not None and pid == play_id_int):
                return jsonify(item)
        return jsonify({"error": "剧本未找到", "play_id": play_id}), 404
    return jsonify(data)

@app.route('/api/sankey_period_genre_theme')
def get_sankey_period_genre_theme():
    data = read_json(os.path.join('Module5', 'sankey_period_genre_theme.json'))
    return jsonify(data)


@app.route('/api/role_relation_analysis')
def get_role_relation_analysis():
    data = read_json(os.path.join('Module5', 'role_relation_analysis.json'))
    return jsonify(data)


@app.route('/api/module3_theme_analysis')
def get_module3_theme_analysis():
    data = read_json(os.path.join('Module3', 'theme_analysis.json'))
    return jsonify(data)


@lru_cache(maxsize=1)
def network_json(path, modified_ns, size):
    # build_network.py writes one assignment around an unmodified JSON object.
    # Validate the payload without executing JS or re-serializing its numbers.
    with open(path, 'rb') as source:
        raw = source.read().strip()
    prefix = b'window.OPERA_NETWORK_DATA = '
    if not raw.startswith(prefix) or not raw.endswith(b';'):
        raise ValueError('Unexpected Module2 data wrapper')
    payload = raw[len(prefix):-1]
    if not json.loads(payload).get('plays'):
        raise ValueError('Empty Module2 dataset')
    return payload


@app.route('/api/module2_network')
def get_module2_network():
    path = os.path.join(DATA_DIR, 'Module2', 'data.js')
    stat = os.stat(path)
    response = Response(network_json(path, stat.st_mtime_ns, stat.st_size),
                        mimetype='application/json')
    response.add_etag()
    response.cache_control.no_cache = True
    return response.make_conditional(request)


@app.route('/api/module1_data')
def get_module1_data():
    module1_dir = os.path.join(os.path.dirname(__file__), '..', 'data', 'Module1')
    filepath = os.path.join(module1_dir, 'data.json')
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return jsonify(data)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)