# 京剧角色关系网络 + 剧目谱系网络

这个版本保留原来的角色关系星图，并把中间主画面拆成两个并排板块：左侧是可交互的“剧目谱系网络”，右侧是人物关系网络。谱系网络从历史戏、家庭戏、公案戏开始，逐层进入小类、关系格局、网络形态和具体剧目；每进入一层，右侧会切换到该层的代表剧目角色关系图。

## 全量数据处理

```powershell
cd "D:\ssw\Documents\New project"
& 'C:\Users\ssw\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' .\build_structured_shards.py `
  "D:\ssw\Desktop\chinavis\赛题1-I京剧数据集" `
  "D:\ssw\Desktop\chinavis\opera_structured_all" `
  --workers 4
```

## 关系网络生成

```powershell
cd "D:\ssw\Desktop\chinavis\honor_relation_hierarchy"
& 'C:\Users\ssw\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' .\build_network.py `
  "D:\ssw\Desktop\chinavis\opera_structured_all\tables" `
  ".\data.js"
```

## 运行

```powershell
cd "D:\ssw\Desktop\chinavis\honor_relation_hierarchy"
& 'C:\Users\ssw\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' -m http.server 8020
```

然后打开：

```text
http://127.0.0.1:8020/index.html
```

## 可视化含义

- 节点：剧本中的主要角色或高台词量角色
- 边：角色之间的相邻对话与同场共现
- 边标签：基于唱白方式、文本关键词和角色身份推断的关系描述
- 节点大小：角色连接度越高，节点越大
- 搜索框：支持按剧名、剧目编号、类型搜索全量剧目
- 底部谱系网络：展示“总集 → 大类 → 小类 → 关系格局 → 网络形态 → 当前剧目”的层级路径
- 旁支节点：同一小类中与当前剧目结构相近的其他剧目
- 左侧谱系网络：点击节点逐层下钻，点击“上层”返回
- 右侧人物网络：跟随左侧层级切换，显示当前类别代表作；直接搜索剧目时，左侧会显示该剧目的完整层级路径
