# Task1 `data.json` 数据模板说明

这个页面当前实际读取的数据文件是：

- `frontend/public/task1/data.json`

建议你们统计时先参考：

- `frontend/public/task1/data.template.json`

这个 JSON 模板已经带了可直接照抄的结构和示例值。

## 1. 整体结构

`data.json` 顶层分 3 块：

```json
{
  "taxonomy": {},
  "scripts": [],
  "period_stats": {}
}
```

含义分别是：

- `taxonomy`：固定枚举，规定时期、主行当、细分行当有哪些合法值
- `scripts`：逐个剧本的人物明细，是右栏人物卡、词云、归类依据的主要来源
- `period_stats`：按时期汇总后的数量统计，是左侧环图、河流图、条形图的主要来源

## 2. 必填枚举

### 2.1 时期 `period`

只能使用下面 9 类主分期：

```json
[
  "神话传奇",
  "先秦两汉",
  "三国两晋南北朝",
  "隋唐五代",
  "宋",
  "元",
  "明",
  "清",
  "近现代"
]
```

### 2.2 主行当 `role`

只能是：

```json
["生", "旦", "净", "丑"]
```

### 2.3 细分行当 `subrole`

必须属于对应主行当：

```json
{
  "生": ["老生", "小生", "武生", "红生", "娃娃生"],
  "旦": ["青衣", "花旦", "武旦", "刀马旦", "老旦", "彩旦"],
  "净": ["正净", "副净", "武净"],
  "丑": ["文丑", "武丑", "小丑", "女丑"]
}
```

## 3. `scripts` 怎么填

每个剧本一条：

```json
{
  "script_id": "01001001",
  "title": "空城计",
  "period": "三国两晋南北朝",
  "year": null,
  "source": "01001001_空城计.json",
  "characters": []
}
```

字段说明：

- `script_id`：剧本唯一 id，字符串即可
- `title`：剧本名
- `period`：该剧本所属时期，必须用上面 9 类之一
- `year`：可以填真实年份，没有就 `null`
- `source`：原始来源文件名或数据来源说明
- `characters`：这个剧本里的人物数组

### 3.1 `characters` 单个人物模板

```json
{
  "character_id": "01001001_001",
  "name": "诸葛亮",
  "role": "生",
  "subrole": "老生",
  "gender": "男",
  "age": "老年",
  "identity": "蜀汉丞相",
  "traits": ["足智多谋", "沉稳谨慎", "临危不乱"],
  "actions": ["抚琴", "退敌"],
  "performance_tags": ["念白", "唱段", "沉稳身段"],
  "is_inferred": false,
  "confidence": 1,
  "evidence": ["身份: 丞相", "年龄: 老年", "气质: 沉稳"]
}
```

字段说明：

- `character_id`：人物唯一 id
- `name`：人物名
- `role`：主行当
- `subrole`：细分行当
- `gender`：如 `男 / 女`
- `age`：建议统一为 `少年 / 青年 / 中年 / 老年`
- `identity`：人物身份，如 `蜀汉丞相`
- `traits`：性格特征，建议填短词，不要长句
- `actions`：动作特征，可空数组
- `performance_tags`：唱念做打相关标签，可空数组
- `is_inferred`：如果是自动补齐或推断出来的，填 `true`
- `confidence`：0 到 1 之间的小数，或 0 到 100 也行，前端会兼容
- `evidence`：归类依据说明，可用于后续回溯

## 4. `period_stats` 怎么填

`period_stats` 是按时期聚合后的统计，结构长这样：

```json
{
  "三国两晋南北朝": {
    "roles": {
      "生": { "count": 120 },
      "旦": { "count": 65 },
      "净": { "count": 70 },
      "丑": { "count": 40 }
    },
    "subroles": {
      "生": {
        "老生": { "count": 52 },
        "小生": { "count": 18 },
        "武生": { "count": 36 },
        "红生": { "count": 10 },
        "娃娃生": { "count": 4 }
      },
      "旦": {
        "青衣": { "count": 22 },
        "花旦": { "count": 16 },
        "武旦": { "count": 8 },
        "刀马旦": { "count": 10 },
        "老旦": { "count": 7 },
        "彩旦": { "count": 2 }
      },
      "净": {
        "正净": { "count": 24 },
        "副净": { "count": 28 },
        "武净": { "count": 18 }
      },
      "丑": {
        "文丑": { "count": 16 },
        "武丑": { "count": 10 },
        "小丑": { "count": 8 },
        "女丑": { "count": 6 }
      }
    }
  }
}
```

填写规则：

- `roles` 里填该时期四大行当总人数
- `subroles` 里填该时期每个细分行当总人数
- 前端会自己算百分比，所以只需要填 `count`
- 没数据的时期也建议保留，统一填 `0`

## 5. 队友最少需要统计什么

如果想先快速跑通页面，最低限度需要：

1. 每个剧本：`title + period + characters`
2. 每个人物：`name + role + subrole + gender + age + identity + traits`
3. 每个时期：`period_stats.roles`
4. 如果要支持细分图表：`period_stats.subroles`

## 6. 建议交付方式

建议你把这两个文件一起给队友：

- `frontend/public/task1/data.template.json`
- `frontend/public/task1/data.template.readme.md`

队友只需要：

1. 复制 `data.template.json`
2. 改名或另存成 `data.json`
3. 按模板补齐 `scripts` 和 `period_stats`

## 7. 备注

当前页面已经支持“剧本联动到时期”和“剧本人物优先展示”，所以只要：

- `scripts[].title`
- `scripts[].period`
- `scripts[].characters`

这些字段填对，后续接真实剧本联动时就更顺。
