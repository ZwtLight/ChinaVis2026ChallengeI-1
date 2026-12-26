import json
from collections import defaultdict

with open('data/Module5/sankey_period_genre_theme.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

source_sum = defaultdict(int)
target_sum = defaultdict(int)
for link in data['links']:
    source_sum[link['source']] += link['value']
    target_sum[link['target']] += link['value']

print('=== 年代节点总出流量 ===')
for node in data['nodes']:
    if node['layer'] == 0:
        print(f"  {node['name']}: {source_sum[node['name']]}")

print()
print('=== 类别节点总入流量 ===')
for node in data['nodes']:
    if node['layer'] == 1:
        print(f"  {node['name']}: in={target_sum[node['name']]}, out={source_sum[node['name']]}")

print()
print('=== 主题节点总入流量 ===')
for node in data['nodes']:
    if node['layer'] == 2:
        print(f"  {node['name']}: {target_sum[node['name']]}")
