window.OPERA_HIERARCHY = (() => {
  const plays = window.OPERA_NETWORK_DATA.plays;
  const categoryOrder = ["历史戏", "家庭戏", "公案戏", "爱情戏", "神话传奇戏", "社会世情戏"];

  const relationKinds = [
    { key: "conflict", label: "冲突对抗", keywords: ["敌", "仇", "相抗", "相争", "敌阵", "冲突", "责问", "交锋"] },
    { key: "family", label: "亲缘家庭", keywords: ["父子", "父女", "母子", "母女", "夫妻", "兄弟", "姐妹", "兄妹", "姐弟", "祖孙", "叔侄", "舅甥", "姑侄", "婆媳", "岳婿", "结义", "家族", "主仆", "相依", "故旧"] },
    { key: "authority", label: "上下权力", keywords: ["主从", "上下", "承命", "君臣", "将令"] },
    { key: "case", label: "案堂对质", keywords: ["案", "质", "公堂", "宾主", "审", "断"] },
    { key: "alliance", label: "协作扶助", keywords: ["同帐", "同营", "相助", "相护", "联盟", "扶助"] },
    { key: "contact", label: "一般互动", keywords: [] },
  ];

  const categoryRules = [
    { name: "公案戏", threshold: 2, keywords: ["包公", "包拯", "包龙图", "铡", "公堂", "伸冤", "鸣冤", "知县", "海瑞", "乌盆", "审", "断案"] },
    { name: "神话传奇戏", threshold: 2, keywords: ["仙", "神", "妖", "鬼", "龙", "凤", "天宫", "瑶池", "哪吒", "白蛇", "牛郎", "织女", "西游", "宝莲", "钟馗", "观音"] },
    { name: "爱情戏", threshold: 1, keywords: ["媒", "婚", "姻", "嫁", "娶", "鸳鸯", "红娘", "花田", "拾玉", "赠帕", "情", "恋", "夫妻", "夫妇"] },
    { name: "家庭戏", threshold: 1, keywords: ["训子", "教子", "寄子", "卖子", "探母", "哭灵", "三娘", "倚哥", "孝", "贤母", "婆媳", "父子", "母子"] },
    { name: "社会世情戏", threshold: 2, keywords: ["卖", "打", "借", "店", "酒楼", "茶馆", "民", "市井", "村", "庄", "街", "院", "狱", "梦", "风尘"] },
  ];

  const subtypeRules = {
    历史戏: [
      ["三国风云", ["曹", "刘备", "关羽", "张飞", "赵云", "诸葛", "司马", "孙权", "周瑜", "吕布", "貂蝉"]],
      ["杨家将", ["杨", "佘", "孟良", "焦赞", "寇准", "萧太后", "宗保", "延昭", "穆桂英"]],
      ["楚汉兴亡", ["项羽", "刘邦", "韩信", "萧何", "张良", "虞姬", "霸王"]],
      ["隋唐瓦岗", ["秦琼", "罗成", "程咬金", "单雄信", "李世民", "尉迟", "瓦岗"]],
      ["宋元忠烈", ["岳飞", "秦桧", "文天祥", "陆秀夫", "韩世忠", "梁红玉"]],
      ["宫廷权谋", ["皇", "王", "妃", "太后", "公主", "宫", "殿", "臣"]],
    ],
    家庭戏: [
      ["教子训诫", ["教子", "训子", "三娘", "倚哥", "劝", "孝"]],
      ["父母子女", ["母", "父", "子", "儿", "探母", "哭灵"]],
      ["夫妻离合", ["妻", "夫", "别", "会", "团圆"]],
      ["家门冤情", ["冤", "命", "退", "杀", "告"]],
    ],
    公案戏: [
      ["包公断狱", ["包公", "包拯", "包龙图", "铡", "陈州", "探阴山"]],
      ["冤魂申诉", ["魂", "梦", "阴", "冤"]],
      ["命案追凶", ["杀", "刺", "捉", "追", "案"]],
      ["民间诉讼", ["告", "状", "诉", "对质", "县"]],
    ],
    爱情戏: [
      ["婚恋姻缘", ["媒", "婚", "姻", "嫁", "娶", "鸳鸯", "红娘"]],
      ["私情相会", ["情", "会", "赠", "拾玉", "花田"]],
      ["夫妻波折", ["夫妻", "夫妇", "妻", "夫", "别"]],
    ],
    神话传奇戏: [
      ["仙佛神怪", ["仙", "神", "佛", "观音", "钟馗"]],
      ["妖鬼幻化", ["妖", "鬼", "魂", "狐", "蛇"]],
      ["传奇冒险", ["龙", "凤", "宝", "天宫", "瑶池", "哪吒", "西游"]],
    ],
    社会世情戏: [
      ["市井风俗", ["卖", "店", "酒楼", "茶馆", "街", "市"]],
      ["民间纠纷", ["借", "打", "抢", "骗", "告", "争"]],
      ["仕宦遭际", ["官", "狱", "贬", "升", "府", "县"]],
    ],
  };

  function textOf(play) {
    return [play.name, play.category, ...play.nodes.map((node) => node.name), ...play.edges.map((edge) => edge.label)].join(" ");
  }

  function categoryKeywordScore(play, keywords) {
    const text = [play.name, ...play.nodes.map((node) => node.name)].join(" ");
    return keywords.reduce((sum, keyword) => sum + (text.includes(keyword) ? 1 : 0), 0);
  }

  function relationScores(play) {
    const scores = Object.fromEntries(relationKinds.map((kind) => [kind.key, 0]));
    play.edges.forEach((edge) => {
      const label = edge.label || "";
      const hit = relationKinds.find((kind) => kind.key !== "contact" && kind.keywords.some((keyword) => label.includes(keyword)));
      scores[hit ? hit.key : "contact"] += edge.weight || 1;
    });
    return scores;
  }

  function dominantRelation(play) {
    const scores = relationScores(play);
    const best = relationKinds
      .map((kind) => ({ ...kind, value: scores[kind.key] || 0 }))
      .sort((a, b) => b.value - a.value)[0];
    return best && best.value > 0 ? best : relationKinds[relationKinds.length - 1];
  }

  function classifyCategory(play) {
    const original = categoryOrder.includes(play.category) ? play.category : "";
    if (original === "公案戏" || original === "家庭戏") return original;
    const scored = categoryRules
      .map((rule) => ({ name: rule.name, score: categoryKeywordScore(play, rule.keywords) }))
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    if (best && best.score >= (categoryRules.find((rule) => rule.name === best.name)?.threshold || 2)) return best.name;
    return original || "历史戏";
  }

  function classifySubtype(play, category) {
    const rules = subtypeRules[category] || [];
    const text = textOf(play);
    let best = ["综合剧目", 0];
    rules.forEach(([name, terms]) => {
      const score = terms.reduce((sum, term) => sum + (text.includes(term) ? 1 : 0), 0);
      if (score > best[1]) best = [name, score];
    });
    if (best[1] > 0) return best[0];
    const fallback = {
      历史戏: "朝堂军旅",
      家庭戏: "伦理家常",
      公案戏: "案情审理",
      爱情戏: "情缘离合",
      神话传奇戏: "奇幻传奇",
      社会世情戏: "世情百态",
    };
    return fallback[category] || "综合剧目";
  }

  function classifyRelation(play) {
    const dominant = dominantRelation(play);
    return `${dominant.label}型`;
  }

  function classifyStructure(play) {
    const n = Math.max(play.nodes.length, 1);
    const density = play.edges.length / Math.max((n * (n - 1)) / 2, 1);
    const center = play.nodes.find((node) => node.id === play.centerId);
    const degreeSum = play.nodes.reduce((sum, node) => sum + (node.degree || 0), 0) || 1;
    const sortedDegreeShares = play.nodes
      .map((node) => ({ id: node.id, share: (node.degree || 0) / degreeSum }))
      .sort((a, b) => b.share - a.share);
    const centerShare = center ? (center.degree || 0) / degreeSum : 0;
    const topShare = sortedDegreeShares[0]?.share || 0;
    const secondShare = sortedDegreeShares[1]?.share || 0;
    const edgePerNode = play.edges.length / n;
    const focusShift = (() => {
      const events = play.storyEvents || [];
      if (events.length < 30 || n < 7) return false;
      const split = Math.floor(events.length / 2);
      const halves = [events.slice(0, split), events.slice(split)];
      const leaders = halves.map((items) => {
        const counts = new Map();
        items.forEach((event) => {
          const node = play.nodes[event[1]];
          if (!node) return;
          counts.set(node.id, (counts.get(node.id) || 0) + 1);
        });
        return [...counts.entries()]
          .map(([id, count]) => ({ id, share: count / Math.max(items.length, 1) }))
          .sort((a, b) => b.share - a.share)[0];
      });
      return leaders[0]
        && leaders[1]
        && leaders[0].id !== leaders[1].id
        && leaders[0].share >= 0.3
        && leaders[1].share >= 0.3;
    })();
    const strongCore = topShare >= 0.38
      || (topShare >= 0.26 && topShare >= secondShare * 1.8)
      || (centerShare >= 0.28 && centerShare >= secondShare * 1.65);
    if (n <= 5 && density >= 0.35) return "小群深描";
    if (strongCore) return "一主辐射";
    if (focusShift) return "焦点转移";
    if (topShare >= 0.22 && secondShare >= 0.18 && Math.abs(topShare - secondShare) <= 0.1) return "双核对峙";
    if (density >= 0.42) return "密网纠葛";
    if (edgePerNode >= 1.55) return "多线并行";
    if (n <= 8 && density >= 0.26) return "小群深描";
    return "疏线对照";
  }

  const enriched = plays.map((play) => {
    const category = classifyCategory(play);
    return {
      id: play.id,
      name: play.name,
      category,
      subtype: classifySubtype(play, category),
      relation: classifyRelation(play),
      structure: classifyStructure(play),
      lineCount: play.metrics.lineCount,
      roleCount: play.nodes.length,
      edgeCount: play.edges.length,
    };
  });

  const byId = new Map(enriched.map((play) => [play.id, play]));
  const categories = categoryOrder.map((category) => {
    const items = enriched.filter((play) => play.category === category);
    const subtypes = [...new Set(items.map((play) => play.subtype))].map((subtype) => ({
      name: subtype,
      count: items.filter((play) => play.subtype === subtype).length,
    }));
    return { name: category, count: items.length, subtypes };
  });

  function siblingsFor(current, limit = 7) {
    return enriched
      .filter((play) => play.id !== current.id && play.category === current.category && play.subtype === current.subtype)
      .sort((a, b) => {
        const sameRelation = Number(b.relation === current.relation) - Number(a.relation === current.relation);
        if (sameRelation) return sameRelation;
        return b.lineCount - a.lineCount;
      })
      .slice(0, limit);
  }

  function get(playId) {
    const current = byId.get(playId) || enriched[0];
    return {
      current,
      path: [
        { level: "总集", label: "京剧剧目", value: plays.length },
        { level: "大类", label: current.category, value: categories.find((item) => item.name === current.category)?.count || 0 },
        { level: "小类", label: current.subtype, value: enriched.filter((play) => play.subtype === current.subtype).length },
        { level: "关系格局", label: current.relation, value: enriched.filter((play) => play.relation === current.relation).length },
        { level: "网络形态", label: current.structure, value: enriched.filter((play) => play.structure === current.structure).length },
        { level: "剧目", label: current.name, value: current.lineCount },
      ],
      siblings: siblingsFor(current),
    };
  }

  return { categories, plays: enriched, get };
})();
