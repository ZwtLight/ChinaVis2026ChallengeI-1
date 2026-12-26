import { buildHierarchy } from './hierarchy.js';

// Each mount owns its DOM, playback clock, layout caches and animation frames.
export function mountNetwork(root, network, label, onSelect) {
  const hierarchy = buildHierarchy(network.plays);
  const state = {
    playId: null,
    selectedId: null,
    viewMode: "overview",
    playbackIndex: 0,
    playbackTimer: null,
    playing: true,
    playbackSpeed: 1,
    autoCenter: true,
    playerCollapsed: false,
    relationIndex: 0,
    relationOwnerId: null,
    query: "",
    currentPositions: null,
    animationFrame: null,
    hierarchy: {
      level: "category",
      filters: {},
      history: [],
      positions: null,
      animationFrame: null,
      transitionDirection: "forward",
      transitionOrigin: null,
    },
  };

  const graph = root.getElementById("graph");
  const playSearch = root.getElementById("playSearch");
  const searchResults = root.getElementById("searchResults");
  const playMeta = root.getElementById("playMeta");
  const methodBars = root.getElementById("methodBars");
  const insight = root.getElementById("networkInsight");
  const heroCard = root.getElementById("heroCard");
  const relationList = root.getElementById("relationList");
  const relationPrev = root.getElementById("relationPrev");
  const relationNext = root.getElementById("relationNext");
  const relationPage = root.getElementById("relationPage");
  const hierarchyGraph = root.getElementById("hierarchyGraph");
  const hierarchySummary = root.getElementById("hierarchySummary");
  const hierarchyTitle = root.getElementById("hierarchyTitle");
  const hierarchyCrumbs = root.getElementById("hierarchyCrumbs");
  const hierarchyTrail = root.getElementById("hierarchyTrail");
  const hierarchyBack = root.getElementById("hierarchyBack");
  const resetView = root.getElementById("resetView");
  const starCanvas = root.getElementById("starfield");
  const playbackRestart = root.getElementById("playbackRestart");
  const playbackToggle = root.getElementById("playbackToggle");
  const playbackHiddenPause = root.getElementById("playbackHiddenPause");
  const playbackHidePanel = root.getElementById("playbackHidePanel");
  const playbackRestorePanel = root.getElementById("playbackRestorePanel");
  const playbackRange = root.getElementById("playbackRange");
  const playbackSpeed = root.getElementById("playbackSpeed");
  const playbackScene = root.getElementById("playbackScene");
  const playbackCount = root.getElementById("playbackCount");
  const graphWrap = graph.closest(".graph-wrap");
  const stage = root.querySelector(".stage");
  const typeOverview = root.getElementById("typeOverview");
  const typeStackedBars = root.getElementById("typeStackedBars");
  const typeStackedLegend = root.getElementById("typeStackedLegend");
  const typeOverviewEyebrow = root.getElementById("typeOverviewEyebrow");
  const typeOverviewTitle = root.getElementById("typeOverviewTitle");
  const typeOverviewDescription = root.getElementById("typeOverviewDescription");
  const playInfoTitle = root.getElementById("playInfoTitle");
  const heroInfoTitle = root.getElementById("heroInfoTitle");
  const lineLegend = root.querySelector(".line-legend");
  const svgns = "http://www.w3.org/2000/svg";

  if (graphWrap && playbackHidePanel && playbackRestorePanel && playbackHidePanel.parentElement !== graphWrap) {
    graphWrap.insertBefore(playbackHidePanel, playbackRestorePanel);
  }

  const rolePalettes = {
    生: { paper: "#f4ead6", edge: "#d7b66f", accent: "#7f9a8b", ink: "#1d2835", glow: "#d7b66f" },
    旦: { paper: "#f6e6e8", edge: "#d69aaa", accent: "#b8697d", ink: "#2f2635", glow: "#d69aaa" },
    净: { paper: "#f1e6d9", edge: "#c66b5d", accent: "#304e70", ink: "#231f20", glow: "#c66b5d" },
    丑: { paper: "#e8edf0", edge: "#9aa8ad", accent: "#3d4a52", ink: "#171c22", glow: "#9aa8ad" },
    default: { paper: "#efe8d5", edge: "#c9b071", accent: "#6d8796", ink: "#1d2835", glow: "#c9b071" },
  };
  const transitionMs = 480;
  const relationKinds = [
    { key: "conflict", label: "冲突对抗", color: "#b85f54" },
    { key: "family", label: "亲缘家庭", color: "#d3a448" },
    { key: "authority", label: "上下权力", color: "#6686a3" },
    { key: "case", label: "案堂对质", color: "#92719a" },
    { key: "alliance", label: "协作扶助", color: "#5e9785" },
    { key: "contact", label: "一般互动", color: "#a99a87" },
  ];
  const categoryOrder = ["历史戏", "家庭戏", "公案戏", "爱情戏", "神话传奇戏", "社会世情戏"];
  const relationStyleRules = [
    { key: "father", label: "父子/父女", color: "#b88436", dash: "", width: 3.2, keywords: ["父子", "父女", "父子相称", "父女相称"] },
    { key: "mother", label: "母子/母女", color: "#c58a99", dash: "", width: 3.2, keywords: ["母子", "母女", "母子相称", "母女相称"] },
    { key: "couple", label: "夫妻", color: "#b86f82", dash: "", width: 3.1, keywords: ["夫妻", "夫妇", "婚姻"] },
    { key: "sibling", label: "兄弟/姐妹", color: "#d2a33f", dash: "8 4", width: 3.0, keywords: ["兄弟", "姐妹", "兄妹", "姐弟", "兄弟相称", "姐妹相称", "兄妹相称", "姐弟相称"] },
    { key: "sworn", label: "结义", color: "#8f9852", dash: "3 4", width: 3.0, keywords: ["结义", "义兄", "义弟", "义妹"] },
    { key: "kin", label: "其他亲属", color: "#c9b15d", dash: "", width: 2.8, keywords: ["祖孙", "叔侄", "舅甥", "姑侄", "婆媳", "岳婿", "家族", "亲缘", "相依"] },
    { key: "enemy", label: "敌对冲突", color: "#b9574d", dash: "", width: 3.4, keywords: ["敌", "仇", "相抗", "相争", "敌阵", "冲突", "责问", "交锋"] },
    { key: "authority", label: "主从承命", color: "#6b88a7", dash: "", width: 2.8, keywords: ["主从", "上下", "承命", "君臣", "将令"] },
    { key: "case", label: "案堂对质", color: "#8d7898", dash: "6 5", width: 2.8, keywords: ["案", "质", "公堂", "宾主"] },
    { key: "alliance", label: "协作扶助", color: "#669b88", dash: "", width: 2.7, keywords: ["同帐", "同营", "相助", "相护", "联盟", "扶助"] },
    { key: "contact", label: "一般互动", color: "#a99a87", dash: "3 7", width: 2.0, keywords: [] },
  ];
  const roleLabelKeywords = [
    "铜锤花脸",
    "架子花脸",
    "娃娃生",
    "刀马旦",
    "武小生",
    "武老生",
    "文老生",
    "文武生",
    "文武丑",
    "武花脸",
    "老生",
    "小生",
    "武生",
    "红生",
    "青衣",
    "花旦",
    "武旦",
    "老旦",
    "彩旦",
    "正旦",
    "花脸",
    "武净",
    "文丑",
    "武丑",
    "净",
    "生",
    "旦",
    "丑",
    "末",
    "外",
  ];

  function play() {
    return network.plays.find((item) => item.id === state.playId) || network.plays[0];
  }

  function activePlay() {
    const base = play();
    if (state.viewMode === "overview") return base;
    const events = base.storyEvents || [];
    if (!events.length || state.playbackIndex >= events.length - 1) return base;

    const end = Math.max(0, Math.min(state.playbackIndex, events.length - 1));
    const seen = new Set();
    const appearances = new Map();
    const edgeTurns = new Map();
    const baseEdges = new Map(base.edges.map((edge) => [[edge.source, edge.target].sort().join("::"), edge]));
    const degree = new Map();

    for (let index = 0; index <= end; index += 1) {
      const [sceneIndex, nodeIndex] = events[index];
      const node = base.nodes[nodeIndex];
      if (!node) continue;
      seen.add(node.id);
      appearances.set(node.id, (appearances.get(node.id) || 0) + 1);
      if (index === 0) continue;
      const [previousScene, previousNodeIndex] = events[index - 1];
      const previousNode = base.nodes[previousNodeIndex];
      if (!previousNode || previousScene !== sceneIndex || previousNode.id === node.id) continue;
      const key = [previousNode.id, node.id].sort().join("::");
      if (!baseEdges.has(key)) continue;
      edgeTurns.set(key, (edgeTurns.get(key) || 0) + 1);
    }

    const edges = Array.from(edgeTurns.entries()).map(([key, turns]) => {
      const baseEdge = baseEdges.get(key);
      const weight = turns * 2 + 1;
      degree.set(baseEdge.source, (degree.get(baseEdge.source) || 0) + weight);
      degree.set(baseEdge.target, (degree.get(baseEdge.target) || 0) + weight);
      return {
        ...baseEdge,
        weight,
        turns,
        coScenes: 1,
      };
    }).sort((a, b) => b.weight - a.weight);

    const nodes = base.nodes
      .filter((node) => seen.has(node.id))
      .map((node) => {
        const progress = (appearances.get(node.id) || 1)
          / Math.max(1, events.filter((event) => base.nodes[event[1]]?.id === node.id).length);
        return {
          ...node,
          charCount: Math.max(1, Math.round(node.charCount * progress)),
          lineCount: appearances.get(node.id) || 1,
          degree: degree.get(node.id) || 0,
        };
      });
    const center = [...nodes].sort((a, b) => (b.degree - a.degree) || (b.lineCount - a.lineCount))[0];
    const sceneName = base.storyScenes[events[end][0]] || "开场";
    return {
      ...base,
      centerId: center?.id || nodes[0]?.id || base.centerId,
      nodes,
      edges,
      metrics: {
        ...base.metrics,
        lineCount: end + 1,
        interactionDensity: nodes.length > 1
          ? edges.length / (nodes.length * (nodes.length - 1) / 2)
          : 0,
      },
      insight: `${sceneName}推进至第 ${end + 1} 个角色转换，已有 ${nodes.length} 位主要角色进入关系网络。`,
    };
  }

  function nodeById(playData, id) {
    return playData.nodes.find((node) => node.id === id);
  }

  function edgeTouches(edge, id) {
    return edge.source === id || edge.target === id;
  }

  function otherNode(edge, id) {
    return edge.source === id ? edge.target : edge.source;
  }

  function syncAutoCenter(playData = activePlay()) {
    if (!playData.nodes.length) return state.selectedId;
    const nextCenterId = playData.centerId || playData.nodes[0].id;
    if (state.autoCenter || !nodeById(playData, state.selectedId)) {
      state.selectedId = nextCenterId;
    }
    return state.selectedId;
  }

  function shortName(name) {
    return name.length <= 3 ? name : name.slice(0, 3);
  }

  function sealName(name) {
    const text = String(name || "");
    return text.slice(0, 1);
  }

  function clampValue(value, min, max) {
    return Math.max(min, Math.min(value, max));
  }

  function estimateTextWidth(text, fontSize = 10) {
    return Math.max(24, String(text || "").length * fontSize + 12);
  }

  function boxesOverlap(a, b, padding = 4) {
    return a.x < b.x + b.width + padding
      && a.x + a.width + padding > b.x
      && a.y < b.y + b.height + padding
      && a.y + a.height + padding > b.y;
  }

  function resolveNodeLabelPlacements(playData, positions, selectedId, activeIds, width, height) {
    const placements = new Map();
    playData.nodes.forEach((node) => {
      const pos = positions.get(node.id);
      if (!pos) return;
      const selected = node.id === selectedId;
      const radius = selected ? Math.max(pos.radius || 0, 40) : pos.radius || 18;
      const name = shortName(node.name);
      placements.set(node.id, {
        x: pos.x,
        y: pos.y,
        width: Math.min(radius * 1.8, estimateTextWidth(name, selected ? 12 : 10)),
        height: 18,
        selected,
        showRole: false,
        name,
        roleLabel: "",
        external: false,
      });
    });

    return placements;
  }

  function el(name, attrs = {}, text = "") {
    const node = document.createElementNS(svgns, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  }

  function appendAvatarName(parent, label, selected) {
    const text = el("text", {
      class: "avatar-name",
      y: selected ? 5 : 4,
    });
    text.textContent = label.name;
    parent.appendChild(text);
  }

  function easeInOutCubic(value) {
    return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
  }

  function clonePositions(positions) {
    return new Map(Array.from(positions.entries()).map(([id, pos]) => [id, { ...pos }]));
  }

  function interpolatePositions(fromPositions, toPositions, progress, playData) {
    const eased = easeInOutCubic(progress);
    const mixed = new Map();
    const origin =
      Array.from(fromPositions.values()).find((position) => position.ring === "center")
      || Array.from(fromPositions.values())[0]
      || { x: 0, y: 0, radius: 0, ring: "center", camp: "center" };
    playData.nodes.forEach((node) => {
      const to = toPositions.get(node.id);
      if (!to) return;
      const from = fromPositions.get(node.id) || {
        ...to,
        x: origin.x,
        y: origin.y,
        radius: 0,
      };
      mixed.set(node.id, {
        x: from.x + (to.x - from.x) * eased,
        y: from.y + (to.y - from.y) * eased,
        ring: progress > 0.5 ? to.ring : from.ring,
        radius: from.radius + ((to.radius || from.radius) - from.radius) * eased,
        camp: progress > 0.5 ? to.camp : from.camp,
      });
    });
    return mixed;
  }

  function normalEdgeClass(edge) {
    if (isFamilyRelation(edge.label)) return "family";
    if (edge.label.includes("冲突") || edge.label.includes("责问") || edge.label.includes("交锋")) return "conflict";
    return "";
  }

  function isFamilyRelation(label = "") {
    return ["父子", "父女", "母子", "母女", "夫妻", "兄弟", "姐妹", "兄妹", "姐弟", "祖孙", "叔侄", "舅甥", "姑侄", "婆媳", "岳婿", "结义", "家族", "主仆", "相依"]
      .some((keyword) => label.includes(keyword));
  }

  function paletteForRole(roleType = "") {
    if (roleType.includes("旦")) return rolePalettes.旦;
    if (roleType.includes("净")) return rolePalettes.净;
    if (roleType.includes("丑")) return rolePalettes.丑;
    if (roleType.includes("生") || roleType.includes("外")) return rolePalettes.生;
    return rolePalettes.default;
  }

  function cleanRoleLabel(node) {
    const raw = `${node.roleType || ""} ${node.dominantMethod || ""}`;
    const label = roleLabelKeywords.find((keyword) => raw.includes(keyword));
    return label || "";
  }

  const campPalettes = {
    center: { name: "中心", fill: "#b14d3f", ring: "#efb39f", text: "#fffaf0" },
    shu: { name: "蜀汉", fill: "#3f8c62", ring: "#a8d6ba", text: "#fffdf7" },
    wei: { name: "曹魏", fill: "#4e79ad", ring: "#b9d0ec", text: "#fffdf7" },
    wu: { name: "东吴", fill: "#3f9390", ring: "#acd9d5", text: "#fffdf7" },
    court: { name: "朝廷", fill: "#b57a28", ring: "#ecc983", text: "#fffaf0" },
    official: { name: "官府", fill: "#667985", ring: "#c7d4d8", text: "#fffdf7" },
    clan: { name: "同族", fill: "#9360a0", ring: "#d7b4df", text: "#fffaf8" },
    opponent: { name: "对立", fill: "#b84f43", ring: "#ecaea3", text: "#fffaf5" },
    common: { name: "民间", fill: "#98743e", ring: "#ddc28b", text: "#fffdf7" },
    neutral: { name: "未定", fill: "#60796d", ring: "#bbd0c7", text: "#fffdf7" },
  };

  const roleNodePalettes = {
    sheng: { name: "生", fill: "#3f8c62", ring: "#a8d6ba", text: "#fffdf7" },
    dan: { name: "旦", fill: "#b86f82", ring: "#e7b7c3", text: "#fffaf8" },
    jing: { name: "净", fill: "#4e79ad", ring: "#b9d0ec", text: "#fffdf7" },
    chou: { name: "丑", fill: "#b57a28", ring: "#ecc983", text: "#fffaf0" },
    other: { name: "其他", fill: "#60796d", ring: "#bbd0c7", text: "#fffdf7" },
  };

  function roleKindForNode(node = {}) {
    const raw = `${node.roleType || ""} ${node.dominantMethod || ""}`;
    if (raw.includes("旦")) return "dan";
    if (raw.includes("净")) return "jing";
    if (raw.includes("丑")) return "chou";
    if (raw.includes("生") || raw.includes("外")) return "sheng";
    return "other";
  }

  function rolePaletteForNode(node = {}) {
    return roleNodePalettes[roleKindForNode(node)] || roleNodePalettes.other;
  }

  const campRules = [
    ["shu", ["诸葛亮", "赵云", "刘备", "关羽", "张飞", "马谡", "王平", "姜维", "黄忠", "魏延", "刘禅", "糜竺"]],
    ["wei", ["曹操", "曹丕", "曹植", "曹彰", "曹妃", "司马懿", "司马昭", "张郃", "夏侯", "贾诩", "荀攸", "郭嘉"]],
    ["wu", ["孙权", "周瑜", "鲁肃", "吕蒙", "陆逊", "黄盖", "小乔", "大乔"]],
    ["court", ["汉献帝", "皇", "王爷", "太后", "公主", "娘娘", "万岁", "圣上", "伏后", "伏完"]],
    ["official", ["包拯", "包公", "公孙策", "展昭", "王朝", "马汉", "张龙", "赵虎", "寇准", "县官", "知县", "太守"]],
    ["clan", ["杨延昭", "杨宗保", "杨继业", "佘太君", "孟良", "焦赞", "穆桂英", "王春娥", "薛倚哥", "薛保"]],
    ["opponent", ["潘仁美", "潘洪", "赵大", "张别古", "庞洪"]],
  ];

  function campFromName(name = "") {
    const hit = campRules.find(([, names]) => names.some((token) => name.includes(token)));
    return hit ? hit[0] : "";
  }

  function broadRelationKind(edge = {}) {
    const label = edge.label || "";
    if (label.includes("敌") || label.includes("仇") || label.includes("相抗") || label.includes("相争")) return "conflict";
    if (label.includes("案") || label.includes("质") || label.includes("宾主")) return "case";
    if (isFamilyRelation(label) || label.includes("故旧")) return "family";
    if (label.includes("主从") || label.includes("上下") || label.includes("承命")) return "authority";
    if (label.includes("同帐") || label.includes("同营") || label.includes("相助") || label.includes("相护")) return "alliance";
    return "contact";
  }

  const structureMetricDefs = [
    { key: "density", label: "密度", color: "#9b5d37", hint: "关系紧不紧", format: (value) => value.toFixed(2) },
    { key: "centralization", label: "中心化", color: "#b86f82", hint: "是否被核心人物主导", format: (value) => value.toFixed(2) },
    { key: "modularity", label: "模块度", color: "#6f8f7a", hint: "社群分得开不开", format: (value) => value.toFixed(2) },
    { key: "clustering", label: "聚类", color: "#d3a448", hint: "局部关系是否闭合", format: (value) => value.toFixed(2) },
    { key: "pathLength", label: "路径", color: "#6686a3", hint: "联系是短链还是长链", format: (value) => value.toFixed(2) },
    { key: "betweenness", label: "介数", color: "#92719a", hint: "桥接角色是否突出", format: (value) => value.toFixed(2) },
    { key: "assortativity", label: "同配", color: "#8f9852", hint: "相似角色是否更易连接", format: (value) => (value >= 0 ? "+" : "") + value.toFixed(2) },
  ];

  const structureTypeKinds = [
    { key: "一主辐射", label: "一主辐射", color: "#b76458" },
    { key: "焦点转移", label: "焦点转移", color: "#d0a24b" },
    { key: "双核对峙", label: "双核对峙", color: "#6d8ca5" },
    { key: "密网纠葛", label: "密网纠葛", color: "#9a789f" },
    { key: "多线并行", label: "多线并行", color: "#5f9a86" },
    { key: "小群深描", label: "小群深描", color: "#b88a62" },
    { key: "疏线对照", label: "疏线对照", color: "#a89c8b" },
  ];

  function graphStatsForPlay(playData = {}) {
    const nodes = playData.nodes || [];
    const edges = playData.edges || [];
    const nodeIds = nodes.map((node) => node.id);
    const indexById = new Map(nodeIds.map((id, index) => [id, index]));
    const adjacency = new Map(nodeIds.map((id) => [id, new Map()]));
    edges.forEach((edge) => {
      if (!indexById.has(edge.source) || !indexById.has(edge.target) || edge.source === edge.target) return;
      const weight = edge.weight || 1;
      adjacency.get(edge.source).set(edge.target, (adjacency.get(edge.source).get(edge.target) || 0) + weight);
      adjacency.get(edge.target).set(edge.source, (adjacency.get(edge.target).get(edge.source) || 0) + weight);
    });

    const n = nodes.length;
    const m = edges.length;
    const maxEdges = n > 1 ? (n * (n - 1)) / 2 : 1;
    const degrees = nodeIds.map((id) => adjacency.get(id).size);
    const weightedDegrees = nodeIds.map((id) =>
      Array.from(adjacency.get(id).values()).reduce((sum, value) => sum + value, 0),
    );
    const maxDegree = Math.max(...degrees, 0);
    const centralization = n > 2
      ? degrees.reduce((sum, degree) => sum + maxDegree - degree, 0) / ((n - 1) * (n - 2))
      : 0;

    const clustering = n
      ? nodeIds.reduce((sum, id) => {
        const neighbors = Array.from(adjacency.get(id).keys());
        const k = neighbors.length;
        if (k < 2) return sum;
        let links = 0;
        for (let i = 0; i < k; i += 1) {
          for (let j = i + 1; j < k; j += 1) {
            if (adjacency.get(neighbors[i]).has(neighbors[j])) links += 1;
          }
        }
        return sum + links / ((k * (k - 1)) / 2);
      }, 0) / n
      : 0;

    const labels = new Map(nodeIds.map((id) => [id, id]));
    for (let iter = 0; iter < 8; iter += 1) {
      nodeIds.forEach((id) => {
        const scores = new Map();
        adjacency.get(id).forEach((weight, neighbor) => {
          const label = labels.get(neighbor);
          scores.set(label, (scores.get(label) || 0) + weight);
        });
        const best = Array.from(scores.entries()).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "zh-Hans-CN"))[0];
        if (best) labels.set(id, best[0]);
      });
    }
    const communities = new Map();
    labels.forEach((label, id) => {
      if (!communities.has(label)) communities.set(label, []);
      communities.get(label).push(id);
    });
    const totalWeight = edges.reduce((sum, edge) => sum + (edge.weight || 1), 0) || 1;
    let modularity = 0;
    communities.forEach((members) => {
      const memberSet = new Set(members);
      const innerWeight = edges.reduce((sum, edge) => (
        memberSet.has(edge.source) && memberSet.has(edge.target) ? sum + (edge.weight || 1) : sum
      ), 0);
      const degreeWeight = members.reduce((sum, id) => sum + (weightedDegrees[indexById.get(id)] || 0), 0);
      modularity += innerWeight / totalWeight - Math.pow(degreeWeight / (2 * totalWeight), 2);
    });
    modularity = Math.max(0, modularity);

    let pathSum = 0;
    let pathPairs = 0;
    nodeIds.forEach((source) => {
      const distances = new Map([[source, 0]]);
      const queue = [source];
      while (queue.length) {
        const current = queue.shift();
        const nextDistance = distances.get(current) + 1;
        adjacency.get(current).forEach((_, neighbor) => {
          if (distances.has(neighbor)) return;
          distances.set(neighbor, nextDistance);
          queue.push(neighbor);
        });
      }
      distances.forEach((distance, target) => {
        if (indexById.get(target) <= indexById.get(source)) return;
        pathSum += distance;
        pathPairs += 1;
      });
    });
    const pathLength = pathPairs ? pathSum / pathPairs : 0;

    const betweenness = Object.fromEntries(nodeIds.map((id) => [id, 0]));
    nodeIds.forEach((source) => {
      const stack = [];
      const predecessors = Object.fromEntries(nodeIds.map((id) => [id, []]));
      const sigma = Object.fromEntries(nodeIds.map((id) => [id, 0]));
      const distance = Object.fromEntries(nodeIds.map((id) => [id, -1]));
      sigma[source] = 1;
      distance[source] = 0;
      const queue = [source];
      while (queue.length) {
        const current = queue.shift();
        stack.push(current);
        adjacency.get(current).forEach((_, neighbor) => {
          if (distance[neighbor] < 0) {
            queue.push(neighbor);
            distance[neighbor] = distance[current] + 1;
          }
          if (distance[neighbor] === distance[current] + 1) {
            sigma[neighbor] += sigma[current];
            predecessors[neighbor].push(current);
          }
        });
      }
      const delta = Object.fromEntries(nodeIds.map((id) => [id, 0]));
      while (stack.length) {
        const node = stack.pop();
        predecessors[node].forEach((previous) => {
          delta[previous] += (sigma[previous] / Math.max(sigma[node], 1)) * (1 + delta[node]);
        });
        if (node !== source) betweenness[node] += delta[node];
      }
    });
    Object.keys(betweenness).forEach((id) => {
      betweenness[id] /= 2;
    });
    const betweennessNorm = n > 2 ? ((n - 1) * (n - 2)) / 2 : 1;
    const bridgeId = Object.entries(betweenness).sort((a, b) => b[1] - a[1])[0]?.[0] || nodeIds[0] || "";
    const betweennessValue = betweennessNorm ? (betweenness[bridgeId] || 0) / betweennessNorm : 0;

    let assortativity = 0;
    if (edges.length > 1) {
      const pairs = edges
        .filter((edge) => indexById.has(edge.source) && indexById.has(edge.target))
        .map((edge) => [degrees[indexById.get(edge.source)] || 0, degrees[indexById.get(edge.target)] || 0]);
      const leftMean = pairs.reduce((sum, pair) => sum + pair[0], 0) / pairs.length;
      const rightMean = pairs.reduce((sum, pair) => sum + pair[1], 0) / pairs.length;
      const numerator = pairs.reduce((sum, pair) => sum + (pair[0] - leftMean) * (pair[1] - rightMean), 0);
      const leftVar = pairs.reduce((sum, pair) => sum + Math.pow(pair[0] - leftMean, 2), 0);
      const rightVar = pairs.reduce((sum, pair) => sum + Math.pow(pair[1] - rightMean, 2), 0);
      assortativity = leftVar && rightVar ? numerator / Math.sqrt(leftVar * rightVar) : 0;
    }

    return {
      density: n > 1 ? m / maxEdges : 0,
      centralization,
      modularity,
      clustering,
      pathLength,
      betweenness: betweennessValue,
      assortativity,
      bridgeId,
      bridgeName: nodes.find((node) => node.id === bridgeId)?.name || bridgeId || "无",
    };
  }

  function metricDisplayValue(key, value) {
    const def = structureMetricDefs.find((item) => item.key === key);
    return def ? def.format(value || 0) : Number(value || 0).toFixed(2);
  }

  function structureSummary(metrics = {}) {
    const items = [];
    if ((metrics.centralization || 0) >= 0.36) items.push("核心主导");
    if ((metrics.density || 0) >= 0.45) items.push("关系紧密");
    if ((metrics.modularity || 0) >= 0.28) items.push("社群分明");
    if ((metrics.clustering || 0) >= 0.38) items.push("局部闭合");
    if ((metrics.pathLength || 0) >= 2.35) items.push("链条偏长");
    else if ((metrics.pathLength || 0) > 0) items.push("短链可达");
    if ((metrics.betweenness || 0) >= 0.22) items.push("桥接突出");
    if ((metrics.assortativity || 0) >= 0.18) items.push("相似相连");
    if ((metrics.assortativity || 0) <= -0.18) items.push("异质连接");
    return items.slice(0, 3).join(" · ") || "结构均衡";
  }

  function relationCompositionForHierarchy() {
    const level = state.hierarchy.level;
    const config = hierarchyConfig[level] || hierarchyConfig.category;
    const filters = state.hierarchy.filters;
    const source = playsForFilters(filters);
    const branchGroups = config.field === "play"
      ? [...source]
          .sort((a, b) => b.edgeCount - a.edgeCount || b.lineCount - a.lineCount)
          .slice(0, 12)
          .map((item) => ({ label: item.name, items: [item] }))
      : Array.from(
          source.reduce((groups, item) => {
            const label = item[config.field] || "未分类";
            if (!groups.has(label)) groups.set(label, []);
            groups.get(label).push(item);
            return groups;
          }, new Map()),
          ([label, items]) => ({ label, items }),
        ).sort((a, b) => {
          if (config.field === "category") {
            const aIndex = categoryOrder.indexOf(a.label);
            const bIndex = categoryOrder.indexOf(b.label);
            if (aIndex !== bIndex) return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex);
          }
          return b.items.length - a.items.length || a.label.localeCompare(b.label, "zh-Hans-CN");
        });

    return branchGroups.map((branch) => {
      const plays = branch.items.map((item) => fullPlayById(item.id)).filter(Boolean);
      const counts = Object.fromEntries(relationKinds.map((kind) => [kind.key, 0]));
      let densitySum = 0;
      let centerShareSum = 0;
      let roleSum = 0;
      let edgeSum = 0;
      plays.forEach((item) => {
        densitySum += networkDensity(item);
        roleSum += item.nodes.length;
        edgeSum += item.edges.length;
        const degrees = item.nodes.map((node) => node.degree || 0);
        const degreeTotal = degrees.reduce((sum, value) => sum + value, 0);
        centerShareSum += degreeTotal ? Math.max(...degrees) / degreeTotal : 0;
        item.edges.forEach((edge) => {
          const kind = broadRelationKind(edge);
          const weight = edge.weight || 1;
          counts[kind] += weight;
        });
      });
      const relationStrength = Object.values(counts).reduce((sum, value) => sum + value, 0);
      const total = relationStrength || 1;
      return {
        label: branch.label,
        plays: plays.length,
        relations: relationStrength,
        counts,
        percentages: Object.fromEntries(
          relationKinds.map((kind) => [kind.key, (counts[kind.key] / total) * 100]),
        ),
        avgDensity: plays.length ? densitySum / plays.length : 0,
        avgCenterShare: plays.length ? centerShareSum / plays.length : 0,
        avgRoles: plays.length ? roleSum / plays.length : 0,
        avgEdges: plays.length ? edgeSum / plays.length : 0,
      };
    });
  }

  function structureCompositionForHierarchy() {
    const level = state.hierarchy.level;
    const config = hierarchyConfig[level] || hierarchyConfig.category;
    const filters = state.hierarchy.filters;
    const source = playsForFilters(filters);
    const branchGroups = config.field === "play"
      ? [...source]
          .sort((a, b) => b.edgeCount - a.edgeCount || b.lineCount - a.lineCount)
          .slice(0, 12)
          .map((item) => ({ label: item.name, items: [item] }))
      : Array.from(
          source.reduce((groups, item) => {
            const label = item[config.field] || "未分类";
            if (!groups.has(label)) groups.set(label, []);
            groups.get(label).push(item);
            return groups;
          }, new Map()),
          ([label, items]) => ({ label, items }),
        ).sort((a, b) => {
          if (config.field === "category") {
            const aIndex = categoryOrder.indexOf(a.label);
            const bIndex = categoryOrder.indexOf(b.label);
            if (aIndex !== bIndex) return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex);
          }
          return b.items.length - a.items.length || a.label.localeCompare(b.label, "zh-Hans-CN");
        });

    return branchGroups.map((branch) => {
      const counts = Object.fromEntries(structureTypeKinds.map((kind) => [kind.key, 0]));
      branch.items.forEach((item) => {
        const key = item.structure || "疏线对照";
        counts[key] = (counts[key] || 0) + 1;
      });
      const total = branch.items.length || 1;
      const percentages = Object.fromEntries(
        structureTypeKinds.map((kind) => [kind.key, ((counts[kind.key] || 0) / total) * 100]),
      );
      const leading = structureTypeKinds
        .map((kind) => ({ ...kind, value: percentages[kind.key] || 0 }))
        .sort((a, b) => b.value - a.value)[0] || structureTypeKinds[0];
      return {
        label: branch.label,
        plays: branch.items.length,
        counts,
        percentages,
        leading,
      };
    });
  }

  function structureMetricsForHierarchy() {
    const level = state.hierarchy.level;
    const config = hierarchyConfig[level] || hierarchyConfig.category;
    const filters = state.hierarchy.filters;
    const source = playsForFilters(filters);
    const branchGroups = config.field === "play"
      ? [...source]
          .sort((a, b) => b.edgeCount - a.edgeCount || b.lineCount - a.lineCount)
          .slice(0, 12)
          .map((item) => ({ label: item.name, items: [item] }))
      : Array.from(
          source.reduce((groups, item) => {
            const label = item[config.field] || "未分类";
            if (!groups.has(label)) groups.set(label, []);
            groups.get(label).push(item);
            return groups;
          }, new Map()),
          ([label, items]) => ({ label, items }),
        ).sort((a, b) => {
          if (config.field === "category") {
            const aIndex = categoryOrder.indexOf(a.label);
            const bIndex = categoryOrder.indexOf(b.label);
            if (aIndex !== bIndex) return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex);
          }
          return b.items.length - a.items.length || a.label.localeCompare(b.label, "zh-Hans-CN");
        });

    return branchGroups.map((branch) => {
      const plays = branch.items.map((item) => fullPlayById(item.id)).filter(Boolean);
      const totals = Object.fromEntries(structureMetricDefs.map((metric) => [metric.key, 0]));
      const bridges = new Map();
      plays.forEach((item) => {
        const stats = graphStatsForPlay(item);
        structureMetricDefs.forEach((metric) => {
          totals[metric.key] += stats[metric.key] || 0;
        });
        if (stats.bridgeName) bridges.set(stats.bridgeName, (bridges.get(stats.bridgeName) || 0) + (stats.betweenness || 0));
      });
      const metrics = Object.fromEntries(
        structureMetricDefs.map((metric) => [metric.key, plays.length ? totals[metric.key] / plays.length : 0]),
      );
      const bridgeName = Array.from(bridges.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "无";
      return {
        label: branch.label,
        plays: plays.length,
        metrics,
        bridgeName,
        summary: structureSummary(metrics),
      };
    });
  }

  function dominantRelationProfile(row) {
    const leading = relationKinds
      .map((kind) => ({ ...kind, value: row.percentages[kind.key] || 0 }))
      .sort((a, b) => b.value - a.value)[0] || relationKinds[relationKinds.length - 1];
    const typeName = `${leading.label}型`;
    return {
      leading,
      text: `关系判定：${typeName} · 占比 ${leading.value.toFixed(1)}%`,
    };
  }

  function relationPatternProfile(row) {
    const p = (key) => row.percentages[key] || 0;
    const conflict = p("conflict");
    const family = p("family");
    const authority = p("authority");
    const court = p("case");
    const alliance = p("alliance");
    const contact = p("contact");
    const ordered = relationKinds
      .map((kind) => ({ ...kind, value: p(kind.key) }))
      .sort((a, b) => b.value - a.value);
    const gap = (ordered[0]?.value || 0) - (ordered[1]?.value || 0);
    const density = row.avgDensity || 0;
    const centerShare = row.avgCenterShare || 0;
    const choose = (typeName, reason, score) => ({
      typeName,
      reason,
      scoreLabel: "结构归纳",
      text: `格局判定：${typeName} · ${reason}`,
    });

    if (court >= 16 && conflict + authority >= 34) {
      return choose("权力审判型", "案堂对质、身份压迫与冲突线共同推进", court * 0.8 + authority * 0.45 + conflict * 0.35);
    }
    if (family >= 28 && conflict >= 16) {
      return choose("家门冲突型", "亲缘纽带不是终点，而是矛盾爆发的核心场域", family * 0.7 + conflict * 0.55);
    }
    if (family >= 34 && authority + alliance >= 18) {
      return choose("家族伦理型", "亲缘关系与规训、照护共同塑造人物行动", family * 0.75 + (authority + alliance) * 0.25);
    }
    if (conflict >= 30 && alliance >= 16) {
      return choose("阵营拉锯型", "对抗和互助同时存在，人物被阵营关系牵引", conflict * 0.62 + alliance * 0.48);
    }
    if (authority >= 30 && centerShare >= 0.38) {
      return choose("主从枢纽型", "关系集中在核心人物和命令链条上", authority * 0.7 + centerShare * 45);
    }
    if (density >= 0.55 && gap < 18) {
      return choose("多线缠结型", "网络较密且关系成分均衡，呈现多线并进", density * 70 + (18 - gap));
    }
    if (alliance >= 25 && conflict < 24) {
      return choose("情义周旋型", "协助关系占优，但重点在互相托举与局势周旋", alliance * 0.72 + authority * 0.18);
    }
    if (contact >= 36 || density < 0.28) {
      return choose("疏联群像型", "互动分散，人物多以弱连接进入情节", contact * 0.58 + (0.32 - Math.min(density, 0.32)) * 80);
    }

    const scores = [
      { typeName: "矛盾驱动型", reason: "冲突张力是情节推进的主要动力", score: conflict * 0.72 + court * 0.35 },
      { typeName: "伦理牵引型", reason: "人物选择主要受亲缘与身份责任牵引", score: family * 0.7 + authority * 0.28 },
      { typeName: "公堂权衡型", reason: "判断、质询和权力关系共同组织网络", score: court * 0.7 + authority * 0.36 },
      { typeName: "同盟周旋型", reason: "协作关系与策略互动共同支撑人物行动", score: alliance * 0.65 + authority * 0.2 },
      { typeName: "群像流转型", reason: "关系类型较分散，人物以多点接触展开", score: contact * 0.5 + (gap < 20 ? 12 : 0) },
    ].sort((a, b) => b.score - a.score)[0];
    return choose(scores.typeName, scores.reason, scores.score);
  }

  function mergeRowsByRelationPattern(rows) {
    const groups = new Map();
    rows.forEach((row) => {
      const profile = relationPatternProfile(row);
      if (!groups.has(profile.typeName)) {
        groups.set(profile.typeName, {
          label: profile.typeName,
          patternTypeName: profile.typeName,
          patternReason: profile.reason,
          sourceLabels: [],
          plays: 0,
          relations: 0,
          counts: Object.fromEntries(relationKinds.map((kind) => [kind.key, 0])),
          densitySum: 0,
          centerShareSum: 0,
          roleSum: 0,
          edgeSum: 0,
        });
      }
      const group = groups.get(profile.typeName);
      group.sourceLabels.push(row.label);
      group.plays += row.plays || 0;
      group.relations += row.relations || 0;
      relationKinds.forEach((kind) => {
        group.counts[kind.key] += row.counts[kind.key] || 0;
      });
      group.densitySum += (row.avgDensity || 0) * (row.plays || 0);
      group.centerShareSum += (row.avgCenterShare || 0) * (row.plays || 0);
      group.roleSum += (row.avgRoles || 0) * (row.plays || 0);
      group.edgeSum += (row.avgEdges || 0) * (row.plays || 0);
    });

    return Array.from(groups.values()).map((group) => {
      const total = Object.values(group.counts).reduce((sum, value) => sum + value, 0) || 1;
      const playCount = group.plays || 1;
      return {
        label: group.label,
        patternTypeName: group.patternTypeName,
        patternReason: group.patternReason,
        sourceLabels: group.sourceLabels,
        plays: group.plays,
        relations: group.relations,
        counts: group.counts,
        percentages: Object.fromEntries(
          relationKinds.map((kind) => [kind.key, (group.counts[kind.key] / total) * 100]),
        ),
        avgDensity: group.densitySum / playCount,
        avgCenterShare: group.centerShareSum / playCount,
        avgRoles: group.roleSum / playCount,
        avgEdges: group.edgeSum / playCount,
      };
    }).sort((a, b) => b.plays - a.plays || a.label.localeCompare(b.label, "zh-Hans-CN"));
  }

  function renderTypeOverview() {
    const level = state.hierarchy.level;
    let rows = relationCompositionForHierarchy();
    if (level === "relation") rows = mergeRowsByRelationPattern(rows);
    const structureRows = structureCompositionForHierarchy();
    const structureByLabel = new Map(structureRows.map((row) => [row.label, row]));
    const showStructureComposition = level === "category";
    const config = hierarchyConfig[level] || hierarchyConfig.category;
    const breadcrumb = hierarchyBreadcrumb(state.hierarchy.filters);
    const titleMap = {
      category: "不同大类剧目的网络特征",
      subtype: `${state.hierarchy.filters.category || "当前大类"} · 题材分支对比`,
      relation: `${state.hierarchy.filters.subtype || "当前小类"} · 关系格局对比`,
      structure: `${state.hierarchy.filters.relationPattern || state.hierarchy.filters.relation || "当前格局"} · 网络形态对比`,
      play: `${state.hierarchy.filters.structure || "当前形态"} · 代表剧目对比`,
    };
    graphWrap.classList.toggle("overview-mode", state.viewMode === "overview");
    stage.classList.toggle("overview-stage", state.viewMode === "overview");
    if (state.viewMode !== "overview") return;

    typeOverviewEyebrow.textContent = breadcrumb === "京剧剧目" ? "全库关系构成" : breadcrumb;
    typeOverviewTitle.textContent = titleMap[level] || "当前分支的网络特征";
    typeOverviewDescription.textContent = "";
    typeStackedBars.classList.toggle("category-composition", showStructureComposition);
    typeStackedBars.classList.toggle("relation-only", !showStructureComposition);
    typeStackedBars.classList.toggle("dense", rows.length > 6);

    typeStackedBars.innerHTML = rows.map((row) => {
      const structureRow = showStructureComposition ? structureByLabel.get(row.label) || {
        percentages: {},
        leading: { label: "疏线对照", value: 0 },
      } : null;
      const profile = row.patternTypeName ? {
        typeName: row.patternTypeName,
        reason: row.patternReason || "按关系组合特征归纳",
      } : relationPatternProfile(row);
      const usePatternAsLabel = level === "relation";
      const primaryLabel = usePatternAsLabel ? profile.typeName : row.label;
      const primaryTitle = usePatternAsLabel
        ? `${profile.reason}${row.sourceLabels?.length ? `；包含：${row.sourceLabels.join("、")}` : ""}`
        : row.label;
      const leading = relationKinds
        .map((kind) => ({ ...kind, value: row.percentages[kind.key] || 0 }))
        .sort((a, b) => b.value - a.value)[0] || relationKinds[relationKinds.length - 1];
      const segments = relationKinds.map((kind) => {
        const percentage = row.percentages[kind.key];
        if (percentage <= 0) return "";
        return `
          <span
            class="type-stack-segment ${kind.key}"
            style="width:${percentage}%;background:${kind.color}"
            title="${kind.label} ${percentage.toFixed(1)}%"
          ></span>
        `;
      }).join("");
      const structureSegments = showStructureComposition ? structureTypeKinds.map((kind) => {
        const percentage = structureRow.percentages[kind.key] || 0;
        if (percentage <= 0) return "";
        return `
          <span
            class="type-stack-segment structure-${kind.key}"
            style="width:${percentage}%;background:${kind.color}"
            title="${kind.label} ${percentage.toFixed(1)}%"
          ></span>
        `;
      }).join("") : "";
      return `
        <article class="type-stack-row">
          <div class="type-stack-label">
            <strong title="${primaryTitle}">${primaryLabel}</strong>
          </div>
          ${showStructureComposition ? `<div class="type-stack-duo">
            <div class="type-stack-line">
              <span class="type-stack-axis">关系</span>
              <div class="type-stack-track relation-track">${segments}</div>
            </div>
            <div class="type-stack-line">
              <span class="type-stack-axis">结构</span>
              <div class="type-stack-track structure-track">${structureSegments}</div>
            </div>
          </div>` : `<div class="type-stack-track relation-track">${segments}</div>`}
          <div class="type-stack-insight">
            <b>${leading.label}</b>
            <span>${leading.value.toFixed(1)}%</span>
            ${showStructureComposition ? `<b>${structureRow.leading.label}</b>
            <span>${structureRow.leading.value.toFixed(1)}%</span>` : ""}
          </div>
        </article>
      `;
    }).join("");

    typeStackedLegend.innerHTML = `
      <div class="legend-group">
        <b>关系类型</b>
        ${relationKinds.map((kind) => `<span><i style="background:${kind.color}"></i>${kind.label}</span>`).join("")}
      </div>
      ${showStructureComposition ? `
      <div class="legend-group">
        <b>网络形态</b>
        ${structureTypeKinds.map((kind) => `<span><i style="background:${kind.color}"></i>${kind.label}</span>`).join("")}
      </div>` : ""}
    `;
  }

  function renderStructureOverview() {
    const rows = structureMetricsForHierarchy();
    const level = state.hierarchy.level;
    const breadcrumb = hierarchyBreadcrumb(state.hierarchy.filters);
    const titleMap = {
      category: "六类剧目的静态网络结构指标",
      subtype: `${state.hierarchy.filters.category || "当前大类"} · 题材分支结构比较`,
      relation: `${state.hierarchy.filters.subtype || "当前小类"} · 结构指标比较`,
      structure: `${state.hierarchy.filters.relationPattern || state.hierarchy.filters.relation || "当前格局"} · 网络指标比较`,
      play: `${state.hierarchy.filters.structure || "当前形态"} · 代表剧目指标比较`,
    };
    graphWrap.classList.toggle("overview-mode", state.viewMode === "overview");
    stage.classList.toggle("overview-stage", state.viewMode === "overview");
    if (state.viewMode !== "overview") return;

    typeOverviewEyebrow.textContent = breadcrumb === "京剧剧目" ? "静态网络结构指标" : breadcrumb;
    typeOverviewTitle.textContent = titleMap[level] || "当前分支的网络结构指标";
    typeOverviewDescription.textContent = "比较密度、中心化、模块度、聚类、路径、介数与同配性，观察不同剧目类型的结构差异。";
    typeStackedBars.classList.remove("category-composition", "relation-only");
    typeStackedBars.classList.toggle("dense", rows.length > 6);
    const maxPath = Math.max(...rows.map((row) => row.metrics.pathLength || 0), 1);

    typeStackedBars.innerHTML = rows.map((row) => {
      const metricCells = structureMetricDefs.map((metric) => {
        const value = row.metrics[metric.key] || 0;
        const normalized = metric.key === "pathLength"
          ? value / maxPath
          : metric.key === "assortativity"
            ? (value + 1) / 2
            : value;
        const width = Math.max(3, Math.min(100, normalized * 100));
        return `
          <div class="type-metric-cell" title="${metric.label}：${metricDisplayValue(metric.key, value)} · ${metric.hint}">
            <span>${metric.label}</span>
            <i><em style="width:${width}%;background:${metric.color}"></em></i>
            <b>${metricDisplayValue(metric.key, value)}</b>
          </div>
        `;
      }).join("");
      const leadMetric = structureMetricDefs
        .map((metric) => {
          const value = row.metrics[metric.key] || 0;
          const normalized = metric.key === "pathLength"
            ? value / maxPath
            : metric.key === "assortativity"
              ? Math.abs(value)
              : value;
          return { ...metric, value, normalized };
        })
        .sort((a, b) => b.normalized - a.normalized)[0] || structureMetricDefs[0];
      return `
        <article class="type-stack-row">
          <div class="type-stack-label">
            <strong title="${row.label}">${row.label}</strong>
            <span class="type-pattern-name" title="代表桥接角色：${row.bridgeName}">${row.summary}</span>
          </div>
          <div class="type-metric-track">${metricCells}</div>
          <div class="type-stack-insight">
            <b>${leadMetric.label}</b>
            <span>${metricDisplayValue(leadMetric.key, leadMetric.value)}</span>
          </div>
        </article>
      `;
    }).join("");

    typeStackedLegend.innerHTML = structureMetricDefs.map((metric) => `
      <span title="${metric.hint}"><i style="background:${metric.color}"></i>${metric.label}</span>
    `).join("");
  }

  function edgeBetween(playData, a, b) {
    return playData.edges.find((edge) => (edge.source === a && edge.target === b) || (edge.source === b && edge.target === a));
  }

  function campForNode(playData, node, selectedId) {
    const named = campFromName(node.name);
    if (named) return named;
    const selected = nodeById(playData, selectedId);
    const selectedCamp = selected ? campFromName(selected.name) : "";
    const edge = edgeBetween(playData, node.id, selectedId);
    const kind = broadRelationKind(edge);
    if (kind === "conflict" || kind === "case") return "opponent";
    if (kind === "family") return selectedCamp || "clan";
    if (kind === "alliance" || kind === "authority") return selectedCamp || "official";
    if (cleanRoleLabel(node).includes("丑")) return "common";
    return "neutral";
  }

  function campPalette(camp) {
    if (roleNodePalettes[camp]) return roleNodePalettes[camp];
    return campPalettes[camp] || campPalettes.neutral;
  }

  function relationStyleFor(edge = {}) {
    const label = edge.label || "";
    return relationStyleRules.find((rule) => rule.keywords.some((keyword) => label.includes(keyword)))
      || relationStyleRules[relationStyleRules.length - 1];
  }

  function relationVisual(edge, active) {
    const style = relationStyleFor(edge);
    if (!active) return { ...style, width: 1.25, opacity: 0.2 };
    return { ...style, opacity: 0.92, width: style.width + 0.7 };
  }

  function renderLineLegend(playData = activePlay()) {
    if (!lineLegend || state.viewMode === "overview") return;
    const selectedId = state.selectedId || playData.centerId;
    const edges = [
      ...playData.edges.filter((edge) => edgeTouches(edge, selectedId)),
      ...playData.edges.filter((edge) => !edgeTouches(edge, selectedId)),
    ];
    const seen = new Set();
    const styles = [];
    edges.forEach((edge) => {
      const style = relationStyleFor(edge);
      if (seen.has(style.key)) return;
      seen.add(style.key);
      styles.push(style);
    });
    const visibleStyles = styles.slice(0, 7);
    lineLegend.innerHTML = `
      <b>具体关系</b>
      ${visibleStyles.map((style) => `
        <span><i style="border-top-color:${style.color};border-top-style:${style.dash ? "dashed" : "solid"}"></i>${style.label}</span>
      `).join("")}
    `;
  }

  function populatePlaySelect() {
    if (!playSearch || playSearch.tagName !== "SELECT") return;
    playSearch.innerHTML = network.plays
      .map((item) => `<option value="${item.id}">${label(item.id, item.name)}</option>`)
      .join("");
  }

  function initControls() {
    state.playId = network.plays[0].id;
    state.playbackIndex = 0;
    state.autoCenter = true;
    state.selectedId = activePlay().centerId;
    populatePlaySelect();
    if (playSearch) playSearch.value = state.playId;

    playSearch?.addEventListener("change", () => {
      if (playSearch.value) selectPlay(playSearch.value);
    });

    resetView?.addEventListener("click", () => {
      const playData = activePlay();
      const { width, height } = graphSize();
      const fromPositions = state.currentPositions || layoutNodes(playData, width, height, state.selectedId || playData.centerId);
      state.autoCenter = true;
      state.selectedId = playData.centerId;
      renderHero();
      renderGraph({ animate: true, fromPositions: clonePositions(fromPositions) });
    });

    playbackRestart.addEventListener("click", restartPlayback);
    playbackToggle.addEventListener("click", togglePlayback);
    playbackHiddenPause?.addEventListener("click", pausePlayback);
    playbackHidePanel?.addEventListener("click", hidePlaybackPanel);
    playbackRestorePanel?.addEventListener("click", restorePlaybackPanel);
    relationPrev?.addEventListener("click", () => shiftRelation(-1));
    relationNext?.addEventListener("click", () => shiftRelation(1));
    playbackRange.addEventListener("pointerdown", pausePlayback);
    playbackRange.addEventListener("input", () => {
      const nextIndex = Number(playbackRange.value);
      pausePlayback(); // Repaints controls, including the previous slider value.
      setPlaybackIndex(nextIndex, true);
    });
    playbackSpeed.addEventListener("change", () => {
      state.playbackSpeed = Number(playbackSpeed.value) || 1;
      if (state.playing) schedulePlayback();
    });
    hierarchyBack.addEventListener("click", stepHierarchyBack);

  }

  function resize() {
    drawStars();
    state.currentPositions = null;
    renderGraph();
    renderHierarchyGraph();
  }

  function filteredPlays(limit = 36) {
    const query = (state.query || "").toLowerCase();
    const all = network.plays;
    if (!query) {
      const current = play();
      const byLines = [...all].sort((a, b) => b.metrics.lineCount - a.metrics.lineCount).slice(0, limit - 1);
      return [current, ...byLines.filter((item) => item.id !== current.id)].slice(0, limit);
    }
    const matches = all
      .filter((item) => {
        const text = `${item.id} ${item.name} ${item.category} ${item.centerId}`.toLowerCase();
        return text.includes(query);
      });
    return limit ? matches.slice(0, limit) : matches;
  }

  function selectPlay(id, options = {}) {
    if (!network.plays.some((item) => item.id === id)) return;
    pausePlayback();
    state.playId = id;
    if (!options.external && !options.representative) onSelect(id);
    if (options.representative !== true) state.viewMode = "detail";
    state.playbackIndex = 0;
    state.autoCenter = true;
    state.playerCollapsed = false;
    state.relationIndex = 0;
    state.relationOwnerId = null;
    state.selectedId = activePlay().centerId;
    state.currentPositions = null;
    if (playSearch) playSearch.value = state.playId;
    state.query = "";
    searchResults?.classList.remove("open");
    if (options.revealHierarchy !== false) revealPlayInHierarchy(id);
    if (options.render !== false) {
      render();
      if (state.viewMode === "detail") startPlayback();
    }
  }

  function renderSearchResults(forceOpen = false) {
    if (!searchResults) return;
    const results = filteredPlays(state.query ? null : 36);
    searchResults.innerHTML =
      `<div class="search-summary">${state.query ? `匹配 ${results.length} 个剧目，已全部列出` : `全库 ${network.plays.length} 个剧目，展示代表剧目`}</div>` +
      (results
        .map(
          (item) => `
            <button class="search-item ${item.id === state.playId ? "active" : ""}" type="button" data-play-id="${item.id}">
              <strong>${label(item.id, item.name)}</strong>
              <em>${item.category}</em>
              <span>${item.id} · 角色 ${item.nodes.length} · 关系 ${item.edges.length} · 台词 ${item.metrics.lineCount}</span>
            </button>
          `,
        )
        .join("") || `<div class="search-item"><strong>没有匹配剧目</strong><span>换一个关键词试试</span></div>`);

    searchResults.querySelectorAll("button[data-play-id]").forEach((button) => {
      button.addEventListener("click", () => selectPlay(button.dataset.playId));
    });
    searchResults.classList.toggle("open", forceOpen || Boolean(state.query));
  }

  function drawStars() {
    const rect = starCanvas.parentElement.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    starCanvas.width = Math.floor(rect.width * ratio);
    starCanvas.height = Math.floor(rect.height * ratio);
    starCanvas.style.width = `${rect.width}px`;
    starCanvas.style.height = `${rect.height}px`;

    const ctx = starCanvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    gradient.addColorStop(0, "#f7efe1");
    gradient.addColorStop(0.52, "#efe1cc");
    gradient.addColorStop(1, "#ead7bd");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, rect.width, rect.height);

    for (let i = 0; i < 180; i += 1) {
      const x = (Math.sin(i * 93.7) * 0.5 + 0.5) * rect.width;
      const y = (Math.cos(i * 41.3) * 0.5 + 0.5) * rect.height;
      const radius = 0.5 + ((i * 17) % 10) / 14;
      ctx.globalAlpha = 0.08 + ((i * 13) % 12) / 55;
      ctx.fillStyle = i % 9 === 0 ? "#9f6b45" : "#8b735e";
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function graphSize() {
    const rect = graph.getBoundingClientRect();
    return {
      width: rect.width || 800,
      height: rect.height || 620,
    };
  }

  function graphRingRadii(width, height) {
    const minDim = Math.min(width, height);
    return {
      intimate: minDim * 0.17,
      close: minDim * 0.28,
      distant: minDim * 0.37,
      outer: minDim * 0.41,
    };
  }

  function shortestDistances(playData, rootId) {
    const distances = new Map([[rootId, 0]]);
    const queue = [rootId];
    while (queue.length) {
      const current = queue.shift();
      const currentDistance = distances.get(current);
      playData.edges.forEach((edge) => {
        if (!edgeTouches(edge, current)) return;
        const next = otherNode(edge, current);
        if (distances.has(next)) return;
        distances.set(next, currentDistance + 1);
        queue.push(next);
      });
    }
    return distances;
  }

  function layoutNodes(playData, width, height, selectedId = state.selectedId || playData.centerId) {
    const center = { x: width * 0.5, y: height * 0.52 };
    const activeEdges = playData.edges.filter((edge) => edgeTouches(edge, selectedId));
    const neighbors = activeEdges
      .map((edge) => ({ id: otherNode(edge, selectedId), edge }))
      .filter((item, index, arr) => arr.findIndex((other) => other.id === item.id) === index)
      .sort((a, b) => b.edge.weight - a.edge.weight);
    const neighborIds = neighbors.map((item) => item.id);
    const outerIds = playData.nodes.map((node) => node.id).filter((id) => id !== selectedId && !neighborIds.includes(id));
    const positions = new Map();
    const maxDegree = Math.max(...playData.nodes.map((node) => node.degree || 0), 1);
    const selectedNode = nodeById(playData, selectedId);
    positions.set(selectedId, {
      ...center,
      ring: "center",
      radius: 32 + Math.sqrt(((selectedNode && selectedNode.degree) || maxDegree) / maxDegree) * 8,
      camp: roleKindForNode(selectedNode),
    });

    const maxWeight = Math.max(...activeEdges.map((edge) => edge.weight || 1), 1);
    const ringRadius = graphRingRadii(width, height);
    const campAngle = { sheng: -0.15, dan: 2.25, jing: -2.35, chou: 1.3, other: 0.72 };
    const buckets = new Map();
    const campBuckets = new Map();
    neighbors.forEach((item) => {
      const ratio = (item.edge.weight || 1) / maxWeight;
      const ring = ratio >= 0.62 ? "intimate" : ratio >= 0.32 ? "close" : "distant";
      const node = nodeById(playData, item.id);
      const camp = roleKindForNode(node);
      const key = `${ring}:${camp}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push({ ...item, ring, camp });
      if (!campBuckets.has(camp)) campBuckets.set(camp, []);
      campBuckets.get(camp).push({ ...item, ring, camp });
    });

    neighbors.forEach((item) => {
      const node = nodeById(playData, item.id);
      const ratio = (item.edge.weight || 1) / maxWeight;
      const ring = ratio >= 0.62 ? "intimate" : ratio >= 0.32 ? "close" : "distant";
      const camp = roleKindForNode(node);
      const bucket = buckets.get(`${ring}:${camp}`) || [item];
      const campBucket = campBuckets.get(camp) || [item];
      const bucketIndex = bucket.findIndex((entry) => entry.id === item.id);
      const campIndex = campBucket.findIndex((entry) => entry.id === item.id);
      const spread = Math.min(0.72, 0.2 + bucket.length * 0.13);
      const campSpread = Math.min(1.34, 0.32 + campBucket.length * 0.16);
      const ringOffset = ring === "intimate" ? -0.12 : ring === "close" ? 0.04 : 0.16;
      const baseAngle = campAngle[camp] ?? (Math.PI * 2 * neighborIds.indexOf(item.id)) / Math.max(1, neighborIds.length);
      const angle = baseAngle
        + (campIndex - (campBucket.length - 1) / 2) * campSpread
        + (bucketIndex - (bucket.length - 1) / 2) * spread * 0.35
        + ringOffset;
      const influence = Math.sqrt(((node && node.degree) || 1) / maxDegree);
      const radius = ring === "intimate" ? 18 + influence * 7 : ring === "close" ? 16 + influence * 6 : 13 + influence * 5;
      positions.set(item.id, {
        x: center.x + Math.cos(angle) * ringRadius[ring],
        y: center.y + Math.sin(angle) * ringRadius[ring],
        ring,
        radius,
        camp,
      });
    });

    outerIds.forEach((id, index) => {
      const node = nodeById(playData, id);
      const camp = roleKindForNode(node);
      const baseAngle = campAngle[camp] ?? Math.PI / 7;
      const angle = baseAngle + (index / Math.max(1, outerIds.length)) * Math.PI * 2;
      const influence = Math.sqrt(((node && node.degree) || 1) / maxDegree);
      positions.set(id, {
        x: center.x + Math.cos(angle) * ringRadius.outer,
        y: center.y + Math.sin(angle) * ringRadius.outer,
        ring: "outer",
        radius: 10 + influence * 4,
        camp,
      });
    });

    return positions;
  }

  function drawGraphFrame(positions, selectedId, interactive = true) {
    const playData = activePlay();
    const { width, height } = graphSize();
    graph.setAttribute("viewBox", `0 0 ${width} ${height}`);
    graph.innerHTML = "";

    const defs = el("defs");
    const shine = el("radialGradient", { id: "avatarShine", cx: "30%", cy: "18%", r: "58%" });
    shine.appendChild(el("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.82" }));
    shine.appendChild(el("stop", { offset: "42%", "stop-color": "#ffffff", "stop-opacity": "0.16" }));
    shine.appendChild(el("stop", { offset: "100%", "stop-color": "#ffffff", "stop-opacity": "0" }));
    defs.appendChild(shine);
    graph.appendChild(defs);

    const activeIds = new Set([selectedId]);
    playData.edges.filter((edge) => edgeTouches(edge, selectedId)).forEach((edge) => activeIds.add(otherNode(edge, selectedId)));

    const ringLayer = el("g", { class: "affinity-rings" });
    const edgeLayer = el("g", { class: "edges" });
    const labelLayer = el("g", { class: "edge-labels" });
    const nodeLayer = el("g", { class: "nodes" });
    const nodeLabelLayer = el("g", { class: "node-labels" });
    graph.appendChild(ringLayer);
    graph.appendChild(edgeLayer);
    graph.appendChild(labelLayer);
    graph.appendChild(nodeLayer);
    graph.appendChild(nodeLabelLayer);

    const center = positions.get(selectedId);
    if (center) {
      const ringRadius = graphRingRadii(width, height);
      [
        ["至亲近", ringRadius.intimate],
        ["同场近", ringRadius.close],
        ["疏联系", ringRadius.distant],
      ].forEach(([label, radius]) => {
        ringLayer.appendChild(el("circle", { class: "affinity-ring", cx: center.x, cy: center.y, r: radius }));
        ringLayer.appendChild(el("text", { class: "affinity-ring-label", x: center.x + radius + 6, y: center.y - 4 }, label));
      });
    }

    const labelCandidates = [];
    const occupiedLabelBoxes = [];
    const nodeLabelPlacements = resolveNodeLabelPlacements(playData, positions, selectedId, activeIds, width, height);

    playData.edges.forEach((edge, edgeIndex) => {
      const a = positions.get(edge.source);
      const b = positions.get(edge.target);
      if (!a || !b) return;
      const active = edgeTouches(edge, selectedId);
      const dxLine = b.x - a.x;
      const dyLine = b.y - a.y;
      const lengthLine = Math.hypot(dxLine, dyLine) || 1;
      const edgeStart = {
        x: a.x + (dxLine / lengthLine) * ((a.radius || 18) + 4),
        y: a.y + (dyLine / lengthLine) * ((a.radius || 18) + 4),
      };
      const edgeEnd = {
        x: b.x - (dxLine / lengthLine) * ((b.radius || 18) + 4),
        y: b.y - (dyLine / lengthLine) * ((b.radius || 18) + 4),
      };
      const visual = relationVisual(edge, active);
      const className = ["edge", broadRelationKind(edge), active ? "active" : ""].filter(Boolean).join(" ");
      const line = el("line", {
        x1: edgeStart.x,
        y1: edgeStart.y,
        x2: edgeEnd.x,
        y2: edgeEnd.y,
        class: className,
        stroke: visual.color,
        "stroke-width": visual.width + Math.min(edge.weight || 1, 10) * (active ? 0.08 : 0),
        "stroke-dasharray": visual.dash,
        opacity: visual.opacity,
      });
      line.appendChild(el("title", {}, `${edge.label} · ${edge.weight}`));
      edgeLayer.appendChild(line);

      if (labelCandidates.includes(edge)) {
        const midpointX = (edgeStart.x + edgeEnd.x) / 2;
        const midpointY = (edgeStart.y + edgeEnd.y) / 2;
        const textWidth = Math.max(34, edge.label.length * 12 + 14);
        const offsets = active ? [10, -10, 25, -25, 40, -40] : [7, -7, 22, -22, 37, -37];
        let labelX = midpointX;
        let labelY = midpointY;
        let labelBox = null;
        for (const offset of offsets) {
          const candidateX = midpointX + (-dyLine / lengthLine) * offset;
          const candidateY = midpointY + (dxLine / lengthLine) * offset;
          const candidateBox = {
            x: candidateX - textWidth / 2 - 3,
            y: candidateY - 13,
            width: textWidth + 6,
            height: 26,
          };
          const overlaps = occupiedLabelBoxes.some((box) =>
            candidateBox.x < box.x + box.width
            && candidateBox.x + candidateBox.width > box.x
            && candidateBox.y < box.y + box.height
            && candidateBox.y + candidateBox.height > box.y
          );
          if (!overlaps) {
            labelX = candidateX;
            labelY = candidateY;
            labelBox = candidateBox;
            break;
          }
        }
        occupiedLabelBoxes.push(labelBox || {
          x: labelX - textWidth / 2,
          y: labelY - 10,
          width: textWidth,
          height: 20,
        });
        const group = el("g", {
          class: `edge-label-group ${active ? "active" : ""} ${isFamilyRelation(edge.label) ? "family" : ""}`,
          transform: `translate(${labelX} ${labelY})`,
        });
        group.appendChild(el("rect", {
          x: -textWidth / 2,
          y: -10,
          width: textWidth,
          height: 20,
          rx: 4,
        }));
        group.appendChild(el("text", {
          class: `edge-label ${active ? "active" : ""}`,
          "text-anchor": "middle",
          y: 4,
        }, edge.label));
        labelLayer.appendChild(group);
      }
    });

    playData.nodes.forEach((node, index) => {
      const pos = positions.get(node.id);
      if (!pos) return;
      const color = campPalette(pos.camp);
      const roleLabel = cleanRoleLabel(node);
      const selected = node.id === selectedId;
      const dim = !activeIds.has(node.id);
      const radius = selected ? Math.max(pos.radius || 0, 40) : pos.radius || 18;
      const group = el("g", {
        class: ["node", selected ? "selected" : "", dim ? "dim" : ""].filter(Boolean).join(" "),
        transform: `translate(${pos.x} ${pos.y})`,
        tabindex: interactive ? "0" : "-1",
        role: "button",
        "aria-label": `选择${node.name}`,
      });

      group.appendChild(
        el("circle", {
          class: "avatar-aura",
          r: radius + 8,
          stroke: color.ring,
        }),
      );
      group.appendChild(
        el("circle", {
          class: "avatar-ring",
          r: radius + 4,
          stroke: color.ring,
        }),
      );
      group.appendChild(
        el("circle", {
          class: "avatar-core",
          r: radius,
          fill: color.fill,
          stroke: color.ring,
        }),
      );
      group.appendChild(el("path", {
        class: "avatar-mask-mark",
        d: `M ${-radius * 0.42} ${-radius * 0.16} C ${-radius * 0.2} ${-radius * 0.42}, ${radius * 0.22} ${-radius * 0.42}, ${radius * 0.42} ${-radius * 0.16} C ${radius * 0.22} ${radius * 0.02}, ${-radius * 0.22} ${radius * 0.02}, ${-radius * 0.42} ${-radius * 0.16} Z`,
        fill: color.ring,
      }));
      group.appendChild(el("path", {
        class: "avatar-mask-mark",
        d: `M ${-radius * 0.34} ${radius * 0.32} C ${-radius * 0.1} ${radius * 0.48}, ${radius * 0.12} ${radius * 0.48}, ${radius * 0.36} ${radius * 0.32}`,
        fill: "none",
        stroke: color.ring,
        "stroke-width": Math.max(1.6, radius * 0.06),
        "stroke-linecap": "round",
      }));
      group.appendChild(el("circle", { class: "avatar-shine", r: radius * 0.82, fill: "url(#avatarShine)" }));
      group.appendChild(el("circle", { class: "avatar-inner-ring", r: Math.max(4, radius - 4), stroke: color.ring }));
      if (interactive) {
        group.addEventListener("click", () => focusNode(node.id));
        group.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") focusNode(node.id);
        });
      }
      nodeLayer.appendChild(group);

      const label = nodeLabelPlacements.get(node.id);
      if (label) {
        const labelGroup = el("g", {
          class: ["node-label", "inside", selected ? "selected" : "", dim ? "dim" : ""].filter(Boolean).join(" "),
          transform: `translate(${label.x} ${label.y})`,
        });
        appendAvatarName(labelGroup, label, selected);
        if (label.showRole) {
          labelGroup.appendChild(el("text", { class: "avatar-role", y: radius + 17 }, label.roleLabel));
        }
        nodeLabelLayer.appendChild(labelGroup);
      }
    });
  }

  function animateGraph(fromPositions, toPositions, selectedId) {
    const playData = activePlay();
    if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
    const startedAt = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startedAt) / transitionMs);
      const positions = interpolatePositions(fromPositions, toPositions, progress, playData);
      drawGraphFrame(positions, selectedId, false);
      state.currentPositions = clonePositions(positions);

      if (progress < 1) {
        state.animationFrame = requestAnimationFrame(step);
        return;
      }

      state.animationFrame = null;
      state.currentPositions = clonePositions(toPositions);
      drawGraphFrame(toPositions, selectedId, true);
    }

    state.animationFrame = requestAnimationFrame(step);
  }

  function renderGraph(options = {}) {
    if (state.viewMode === "overview") {
      if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
      state.animationFrame = null;
      graph.innerHTML = "";
      return;
    }
    const playData = activePlay();
    syncAutoCenter(playData);
    renderLineLegend(playData);
    const { width, height } = graphSize();
    const selectedId = state.selectedId || playData.centerId;
    const targetPositions = layoutNodes(playData, width, height, selectedId);

    if (options.animate && options.fromPositions) {
      animateGraph(options.fromPositions, targetPositions, selectedId);
      return;
    }

    if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
    state.animationFrame = null;
    state.currentPositions = clonePositions(targetPositions);
    drawGraphFrame(targetPositions, selectedId, true);
  }

  function focusNode(id, options = {}) {
    const playData = activePlay();
    if (!id || id === state.selectedId) return;
    const { width, height } = graphSize();
    const fromPositions = state.currentPositions || layoutNodes(playData, width, height, state.selectedId || playData.centerId);
    if (options.lock !== false) state.autoCenter = false;
    state.selectedId = id;
    state.relationIndex = 0;
    state.relationOwnerId = null;
    renderHero();
    renderGraph({ animate: true, fromPositions: clonePositions(fromPositions) });
  }

  function renderMeta() {
    const p = activePlay();
    const stats = graphStatsForPlay(p);
    const typicalPrefix = state.viewMode === "overview" ? "在该大类下最典型剧目的" : "";
    if (playInfoTitle) playInfoTitle.textContent = `${typicalPrefix}剧目画像`;
    playMeta.innerHTML = [
      ["类型", p.category],
      ["网络角色", p.nodes.length],
      ["台词数", p.metrics.lineCount],
      ["关系数", p.edges.length],
      ["互动密度", density.toFixed(2)],
      ["中心连接", center ? center.degree : 0],
    ]
      .map(([label, value]) => `<div class="meta-card"><b>${label}</b><span>${value}</span></div>`)
      .join("");

    insight.textContent = p.insight;
    insight.textContent = `模块度 ${stats.modularity.toFixed(2)}，聚类系数 ${stats.clustering.toFixed(2)}，平均路径 ${stats.pathLength.toFixed(2)}，最高介数 ${stats.betweenness.toFixed(2)}，同配性 ${metricDisplayValue("assortativity", stats.assortativity)}。`;
    const max = Math.max(...p.methodStats.map((item) => item.count), 1);
    methodBars.innerHTML = p.methodStats
      .slice(0, 6)
      .map(
        (item) => `
          <div class="bar-row">
            <div class="bar-head"><span>${item.method}</span><span>${item.count}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.max(6, (item.count / max) * 100)}%"></div></div>
          </div>
        `,
      )
      .join("");
  }

  function renderStructureMeta() {
    const p = activePlay();
    const stats = graphStatsForPlay(p);
    const typicalPrefix = state.viewMode === "overview" ? "在该大类下最典型剧目的" : "";
    if (playInfoTitle) playInfoTitle.textContent = `${typicalPrefix}剧目画像`;
    playMeta.innerHTML = [
      ["类型", p.category],
      ["角色规模", p.nodes.length],
      ["关系数量", p.edges.length],
      ["网络密度", stats.density.toFixed(2)],
      ["中心化", stats.centralization.toFixed(2)],
      ["桥接角色", stats.bridgeName],
    ]
      .map(([label, value]) => `<div class="meta-card"><b>${label}</b><span>${value}</span></div>`)
      .join("");

    insight.textContent = `模块度 ${stats.modularity.toFixed(2)}，聚类系数 ${stats.clustering.toFixed(2)}，平均路径 ${stats.pathLength.toFixed(2)}，最高介数 ${stats.betweenness.toFixed(2)}，同配性 ${metricDisplayValue("assortativity", stats.assortativity)}。${structureSummary(stats)}。`;
    insight.textContent = `模块度 ${stats.modularity.toFixed(2)}，聚类系数 ${stats.clustering.toFixed(2)}，平均路径 ${stats.pathLength.toFixed(2)}，最高介数 ${stats.betweenness.toFixed(2)}，同配性 ${metricDisplayValue("assortativity", stats.assortativity)}。`;
    const max = Math.max(...p.methodStats.map((item) => item.count), 1);
    methodBars.innerHTML = p.methodStats
      .slice(0, 6)
      .map(
        (item) => `
          <div class="bar-row">
            <div class="bar-head"><span>${item.method}</span><span>${item.count}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.max(6, (item.count / max) * 100)}%"></div></div>
          </div>
        `,
      )
      .join("");
  }

  function networkDensity(item) {
    if (Number.isFinite(item.metrics && item.metrics.interactionDensity)) {
      return item.metrics.interactionDensity;
    }
    const roleCount = item.nodes.length || 1;
    const maxEdges = (roleCount * (roleCount - 1)) / 2 || 1;
    return item.edges.length / maxEdges;
  }

  function renderHero() {
    const p = activePlay();
    syncAutoCenter(p);
    const selected = nodeById(p, state.selectedId) || nodeById(p, p.centerId);
    const typicalPrefix = state.viewMode === "overview" ? "在该大类下最典型剧目的" : "";
    if (heroInfoTitle) heroInfoTitle.textContent = `${typicalPrefix}中心人物`;
    const roleLabel = cleanRoleLabel(selected);
    const heroPalette = rolePaletteForNode(selected);
    const heroStyle = `--hero-fill:${heroPalette.fill};--hero-ring:${heroPalette.ring};--hero-text:${heroPalette.text};`;
    const relations = p.edges
      .filter((edge) => edgeTouches(edge, selected.id))
      .sort((a, b) => b.weight - a.weight);

    heroCard.innerHTML = `
      <div class="hero-head">
        <div class="hero-portrait" style="${heroStyle}" aria-label="${selected.name}">${sealName(selected.name)}</div>
        <div class="hero-title">
          <b>${selected.name}</b>
          <span>${roleLabel || "角色"}</span>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b>台词字数</b><span>${selected.charCount}</span></div>
        <div class="hero-stat"><b>台词条数</b><span>${selected.lineCount}</span></div>
        <div class="hero-stat"><b>连接角色</b><span>${relations.length}</span></div>
        <div class="hero-stat"><b>中心性</b><span>${selected.degree}</span></div>
      </div>
    `;

    if (state.relationOwnerId !== selected.id) {
      state.relationOwnerId = selected.id;
      state.relationIndex = 0;
    }

    state.relationIndex = Math.max(0, Math.min(state.relationIndex, Math.max(0, relations.length - 1)));
    if (relationPage) relationPage.textContent = relations.length ? `${state.relationIndex + 1} / ${relations.length}` : "0 / 0";
    if (relationPrev) relationPrev.disabled = relations.length <= 1 || state.relationIndex <= 0;
    if (relationNext) relationNext.disabled = relations.length <= 1 || state.relationIndex >= relations.length - 1;

    const edge = relations[state.relationIndex];
    if (!edge) {
      relationList.innerHTML = `<article class="relation-card"><p>该角色在样例数据中没有形成主要互动边。</p></article>`;
      return;
    }

    const other = nodeById(p, otherNode(edge, selected.id));
    const confidence = Number.isFinite(edge.relationConfidence)
      ? `${Math.round(edge.relationConfidence * 100)}%`
      : "未标注";
    relationList.innerHTML = `
      <article class="relation-card">
        <strong><span>${other.name}</span><em>${edge.label}</em></strong>
        <p>互动强度 ${edge.weight}，相邻对白 ${edge.turns} 次，同场共现 ${edge.coScenes} 场；主要发生在 ${edge.sceneSample}。</p>
        ${edge.relationBasis ? `<small>推断依据：${edge.relationBasis} · 置信度 ${confidence}</small>` : ""}
      </article>
    `;
  }

  function shiftRelation(delta) {
    const p = activePlay();
    const selected = nodeById(p, state.selectedId) || nodeById(p, p.centerId);
    const count = p.edges.filter((edge) => edgeTouches(edge, selected.id)).length;
    if (count <= 1) return;
    state.relationIndex = Math.max(0, Math.min(state.relationIndex + delta, count - 1));
    renderHero();
  }

  function playbackStepSize() {
    const count = (play().storyEvents || []).length;
    return Math.max(1, Math.ceil(count / 72));
  }

  function updatePlaybackPanelVisibility() {
    const events = play().storyEvents || [];
    const max = Math.max(0, events.length - 1);
    const ended = state.viewMode === "detail" && state.playbackIndex >= max;
    if (!ended) state.playerCollapsed = false;
    graphWrap.classList.toggle("player-ended", ended);
    graphWrap.classList.toggle("player-collapsed", ended && state.playerCollapsed);
  }

  function renderPlaybackControls() {
    const base = play();
    const events = base.storyEvents || [];
    const max = Math.max(0, events.length - 1);
    const index = Math.max(0, Math.min(state.playbackIndex, max));
    playbackRange.max = String(max);
    playbackRange.value = String(index);
    playbackToggle.textContent = state.playing ? "Ⅱ" : "▶";
    playbackToggle.setAttribute("aria-label", state.playing ? "暂停演化" : "继续演化");
    const sceneIndex = events[index]?.[0] ?? 0;
    playbackScene.textContent = state.playbackIndex >= max
      ? "全剧网络"
      : base.storyScenes?.[sceneIndex] || "开场";
    const current = activePlay();
    playbackCount.textContent = `${current.nodes.length} 人 · ${current.edges.length} 组关系 · ${index + 1}/${events.length || 1}`;
    updatePlaybackPanelVisibility();
  }

  function setPlaybackIndex(index, animate = false) {
    const events = play().storyEvents || [];
    const max = Math.max(0, events.length - 1);
    const nextIndex = Math.max(0, Math.min(index, max));
    const previousPositions = state.currentPositions ? clonePositions(state.currentPositions) : null;
    state.playbackIndex = nextIndex;
    const current = activePlay();
    syncAutoCenter(current);
    renderStructureMeta();
    renderHero();
    renderPlaybackControls();
    if (animate && previousPositions) {
      renderGraph({ animate: true, fromPositions: previousPositions });
    } else {
      renderGraph();
    }
  }

  function schedulePlayback() {
    if (state.playbackTimer) clearTimeout(state.playbackTimer);
    if (!state.playing) return;
    state.playbackTimer = setTimeout(() => {
      const events = play().storyEvents || [];
      const max = Math.max(0, events.length - 1);
      if (state.playbackIndex >= max) {
        pausePlayback();
        renderPlaybackControls();
        return;
      }
      setPlaybackIndex(state.playbackIndex + playbackStepSize(), true);
      schedulePlayback();
    }, state.playbackIndex === 0 ? 1200 : Math.round(420 / state.playbackSpeed));
  }

  function startPlayback() {
    state.autoCenter = true;
    state.playing = true;
    renderPlaybackControls();
    schedulePlayback();
  }

  function pausePlayback() {
    state.playing = false;
    if (state.playbackTimer) clearTimeout(state.playbackTimer);
    state.playbackTimer = null;
    renderPlaybackControls();
  }

  function hidePlaybackPanel() {
    const max = Math.max(0, (play().storyEvents || []).length - 1);
    if (state.viewMode !== "detail" || state.playbackIndex < max) return;
    state.playerCollapsed = true;
    updatePlaybackPanelVisibility();
  }

  function restorePlaybackPanel() {
    state.playerCollapsed = false;
    updatePlaybackPanelVisibility();
  }

  function togglePlayback() {
    if (state.playing) {
      pausePlayback();
      return;
    }
    const max = Math.max(0, (play().storyEvents || []).length - 1);
    if (state.playbackIndex >= max) {
      state.playbackIndex = 0;
      state.playerCollapsed = false;
    }
    startPlayback();
  }

  function restartPlayback() {
    pausePlayback();
    state.playbackIndex = 0;
    state.autoCenter = true;
    state.playerCollapsed = false;
    state.relationIndex = 0;
    state.relationOwnerId = null;
    state.selectedId = activePlay().centerId;
    state.currentPositions = null;
    renderStructureMeta();
    renderHero();
    renderGraph();
    startPlayback();
  }

  const hierarchyConfig = {
    category: { parent: "京剧剧目", parentLevel: "总集", field: "category", next: "subtype", title: "剧目大类" },
    subtype: { parentField: "category", parentLevel: "大类", field: "subtype", next: "relation", title: "题材小类" },
    relation: { parentField: "subtype", parentLevel: "小类", field: "relation", next: "structure", title: "关系格局" },
    structure: { parentField: "relation", parentLevel: "关系格局", field: "structure", next: "play", title: "网络形态" },
    play: { parentField: "structure", parentLevel: "网络形态", field: "play", next: null, title: "剧目落点" },
  };

  function cloneFilters(filters = {}) {
    return { ...filters };
  }

  function playsForFilters(filters = {}) {
    return hierarchy.plays.filter((item) =>
      Object.entries(filters).every(([key, value]) => {
        if (key === "relationGroup") return Array.isArray(value) ? value.includes(item.relation) : true;
        if (key === "relationPattern") return true;
        return item[key] === value;
      }),
    );
  }

  function fullPlayById(id) {
    return network.plays.find((item) => item.id === id);
  }

  function representativePlayId(filters = {}) {
    const candidates = playsForFilters(filters);
    const ranked = [...candidates].sort((a, b) => {
      const edgeDiff = b.edgeCount - a.edgeCount;
      if (edgeDiff) return edgeDiff;
      return b.lineCount - a.lineCount;
    });
    return ranked[0]?.id;
  }

  function groupByField(items, field) {
    const map = new Map();
    items.forEach((item) => {
      const key = item[field] || "未分小类";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "zh-Hans-CN"));
  }

  function hierarchyShort(label, max = 8) {
    // Keep the full edition suffix within the original label budget.
    const suffix = label.match(/\(\d{4}\)$/)?.[0];
    if (suffix) {
      const title = label.slice(0, -suffix.length);
      return hierarchyShort(title, max - 3) + suffix;
    }
    return label.length > max ? `${label.slice(0, max - 1)}…` : label;
  }

  function hierarchyBreadcrumb(filters = {}) {
    return [filters.category, filters.subtype, filters.relationPattern || filters.relation, filters.structure].filter(Boolean).join(" / ") || "京剧剧目";
  }

  function setHierarchyRepresentative() {
    const id = representativePlayId(state.hierarchy.filters);
    if (!id || id === state.playId) return;
    selectPlay(id, { revealHierarchy: false, render: false, representative: true });
  }

  function enterHierarchy(level, filters) {
    pausePlayback();
    state.viewMode = "overview";
    state.hierarchy.history.push({
      level: state.hierarchy.level,
      filters: cloneFilters(state.hierarchy.filters),
    });
    state.hierarchy.level = level;
    state.hierarchy.filters = cloneFilters(filters);
    state.hierarchy.transitionDirection = "forward";
    setHierarchyRepresentative();
    render();
  }

  function stepHierarchyBack() {
    const previous = state.hierarchy.history.pop();
    if (!previous) return;
    state.hierarchy.transitionOrigin = null;
    state.hierarchy.level = previous.level;
    state.hierarchy.filters = cloneFilters(previous.filters);
    state.hierarchy.transitionDirection = "backward";
    state.viewMode = previous.level === "path" ? "detail" : "overview";
    setHierarchyRepresentative();
    render();
  }

  function revealPlayInHierarchy(id) {
    const item = hierarchy.plays.find((playItem) => playItem.id === id);
    if (!item) return;
    state.hierarchy.level = "path";
    state.hierarchy.filters = {
      category: item.category,
      subtype: item.subtype,
      relation: item.relation,
      structure: item.structure,
      playId: item.id,
    };
    state.hierarchy.history = [{ level: "category", filters: {} }];
    state.hierarchy.transitionDirection = "forward";
    state.hierarchy.transitionOrigin = null;
  }

  function jumpToPathLevel(index) {
    const item = hierarchy.get(state.playId).current;
    const targets = [
      { level: "category", filters: {} },
      { level: "subtype", filters: { category: item.category } },
      { level: "relation", filters: { category: item.category, subtype: item.subtype } },
      { level: "structure", filters: { category: item.category, subtype: item.subtype, relation: item.relation } },
      {
        level: "play",
        filters: {
          category: item.category,
          subtype: item.subtype,
          relation: item.relation,
          structure: item.structure,
        },
      },
    ];
    const target = targets[index];
    if (!target) return;
    state.hierarchy.history.push({
      level: state.hierarchy.level,
      filters: cloneFilters(state.hierarchy.filters),
    });
    state.hierarchy.level = target.level;
    state.viewMode = "overview";
    state.hierarchy.filters = cloneFilters(target.filters);
    state.hierarchy.transitionDirection = "backward";
    state.hierarchy.transitionOrigin = null;
    setHierarchyRepresentative();
    render();
  }

  function hierarchyModel() {
    if (state.hierarchy.level === "path") return hierarchyPathModel();
    const config = hierarchyConfig[state.hierarchy.level];
    const filters = state.hierarchy.filters;
    const source = playsForFilters(filters);
    const parentLabel = config.parent || (config.parentField === "relation" ? filters.relationPattern || filters.relation : filters[config.parentField]) || "京剧剧目";
    const parent = {
      key: `parent:${state.hierarchy.level}:${parentLabel}`,
      label: parentLabel,
      level: config.parentLevel,
      count: source.length || network.plays.length,
      kind: state.hierarchy.level === "category" ? "root" : "parent",
    };

    const nodes = [parent];
    const edges = [];
    if (config.field === "play") {
      const plays = [...source].sort((a, b) => b.edgeCount - a.edgeCount || b.lineCount - a.lineCount).slice(0, 12);
      plays.forEach((item) => {
        const node = {
          key: `play:${item.id}`,
          label: label(item.id, item.name),
          level: "剧目",
          count: item.lineCount,
          kind: item.id === state.playId ? "play active" : "play",
          playId: item.id,
        };
        nodes.push(node);
        edges.push({ source: parent.key, target: node.key, kind: item.id === state.playId ? "active" : "normal" });
      });
    } else {
      const groups = state.hierarchy.level === "relation"
        ? mergeRowsByRelationPattern(relationCompositionForHierarchy()).map((row) => ({
          label: row.label,
          count: row.plays,
          sourceLabels: row.sourceLabels || [],
        }))
        : groupByField(source, config.field);

      groups.forEach((group) => {
        const nextFilters = state.hierarchy.level === "relation"
          ? {
            ...filters,
            relationPattern: group.label,
            relationGroup: group.sourceLabels,
          }
          : { ...filters, [config.field]: group.label };
        const node = {
          key: `${config.field}:${group.label}`,
          label: group.label,
          level: config.title,
          count: group.count,
          kind: config.field,
          action: () => enterHierarchy(config.next, nextFilters),
        };
        nodes.push(node);
        edges.push({ source: parent.key, target: node.key, kind: "normal" });
      });
    }

    return {
      key: `${state.hierarchy.level}:${hierarchyBreadcrumb(filters)}`,
      mode: "radial",
      nodes,
      edges,
      title: config.title,
      crumbs: hierarchyBreadcrumb(filters),
    };
  }

  function hierarchyPathModel() {
    const data = hierarchy.get(state.playId);
    const filters = state.hierarchy.filters;
    const pathNodes = data.path.map((item, index) => ({
      key: `path:${index}:${item.label}`,
      label: item.level === "剧目" ? label(state.playId, item.label) : item.label,
      level: item.level,
      count: item.value,
      kind: index === 0 ? "root" : index === data.path.length - 1 ? "play active" : "path",
      action: index < data.path.length - 1 ? () => jumpToPathLevel(index) : null,
    }));
    const nodes = [...pathNodes];
    const edges = pathNodes.slice(0, -1).map((item, index) => ({
      source: item.key,
      target: pathNodes[index + 1].key,
      kind: "active",
    }));

    return {
      key: `path:${state.playId}`,
      mode: "path",
      nodes,
      edges,
      title: "检索定位",
      crumbs: hierarchyBreadcrumb(filters),
    };
  }

  function hierarchySize() {
    const rect = hierarchyGraph.getBoundingClientRect();
    return { width: rect.width || 440, height: rect.height || 520 };
  }

  function layoutHierarchy(model, width, height) {
    const positions = new Map();
    if (model.mode === "path") {
      const pathNodes = model.nodes.filter((node) => node.key.startsWith("path:"));
      pathNodes.forEach((node, index) => {
        positions.set(node.key, {
          x: width * 0.5,
          y: 68 + (index * (height - 136)) / Math.max(pathNodes.length - 1, 1),
        });
      });
      return positions;
    }

    const parent = model.nodes[0];
    positions.set(parent.key, { x: width * 0.5, y: height * 0.5 });
    const children = model.nodes.slice(1);
    const radiusX = Math.min(width * 0.39, 235);
    const radiusY = Math.min(height * 0.37, 210);
    const start = children.length <= 4 ? -Math.PI / 2 : -Math.PI * 0.72;
    children.forEach((node, index) => {
      const angle = start + (Math.PI * 2 * index) / Math.max(children.length, 1);
      positions.set(node.key, {
        x: width * 0.5 + Math.cos(angle) * radiusX,
        y: height * 0.5 + Math.sin(angle) * radiusY,
      });
    });
    return positions;
  }

  function hierarchyNodeBounds(node, model) {
    const isCircle =
      model.mode !== "path" &&
      ["root", "parent", "category", "subtype", "relation", "structure"].some((kind) => node.kind.includes(kind));
    if (isCircle) {
      const radius = node.kind.includes("root") || node.kind.includes("parent") ? 58 : 44 + Math.min(node.count, 300) / 26;
      return { shape: "circle", r: Math.min(radius, 68) + 7 };
    }
    return {
      shape: "rect",
      w: model.mode === "path" ? (node.kind.includes("active") ? 152 : 136) : node.kind.includes("active") ? 120 : 104,
      h: model.mode === "path" ? 54 : 48,
    };
  }

  function trimPointFromNode(from, to, bounds) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    if (bounds.shape === "circle") {
      return {
        x: from.x + (dx / length) * bounds.r,
        y: from.y + (dy / length) * bounds.r,
      };
    }
    const halfW = bounds.w / 2;
    const halfH = bounds.h / 2;
    const scale = Math.min(
      Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity,
      Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity,
    );
    return {
      x: from.x + dx * scale,
      y: from.y + dy * scale,
    };
  }

  function trimmedHierarchyEdge(edge, model, positions) {
    const sourceNode = model.nodes.find((node) => node.key === edge.source);
    const targetNode = model.nodes.find((node) => node.key === edge.target);
    const source = positions.get(edge.source);
    const target = positions.get(edge.target);
    if (!source || !target || !sourceNode || !targetNode) return null;
    return {
      a: trimPointFromNode(source, target, hierarchyNodeBounds(sourceNode, model)),
      b: trimPointFromNode(target, source, hierarchyNodeBounds(targetNode, model)),
    };
  }

  function interpolateHierarchyPositions(fromPositions, toPositions, progress, model, width, height) {
    const eased = easeInOutCubic(progress);
    const mixed = new Map();
    const origin = state.hierarchy.transitionOrigin;
    const direction = state.hierarchy.transitionDirection === "backward" ? -1 : 1;
    model.nodes.forEach((node) => {
      const to = toPositions.get(node.key);
      if (!to) return;
      let from = fromPositions?.get(node.key);
      if (!from && origin && direction > 0) {
        from = {
          x: origin.x,
          y: origin.y,
        };
      }
      if (!from) {
        from = {
          x: direction > 0 ? width + 160 : -160,
          y: to.y + (node.key.charCodeAt(0) % 5 - 2) * 18,
        };
      }
      mixed.set(node.key, {
        x: from.x + (to.x - from.x) * eased,
        y: from.y + (to.y - from.y) * eased,
      });
    });
    return mixed;
  }

  function drawHierarchyFrame(model, positions, interactive = true) {
    const { width, height } = hierarchySize();
    hierarchyGraph.setAttribute("viewBox", `0 0 ${width} ${height}`);
    hierarchyGraph.innerHTML = "";

    const edgeLayer = el("g", { class: "hierarchy-edges" });
    const nodeLayer = el("g", { class: "hierarchy-nodes" });
    hierarchyGraph.appendChild(edgeLayer);
    hierarchyGraph.appendChild(nodeLayer);

    model.edges.forEach((edge) => {
      const trimmed = trimmedHierarchyEdge(edge, model, positions);
      if (!trimmed) return;
      const { a, b } = trimmed;
      const d = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
      edgeLayer.appendChild(el("path", { d, class: `hierarchy-edge ${edge.kind}` }));
    });

    model.nodes.forEach((node) => {
      const pos = positions.get(node.key);
      if (!pos) return;
      const group = el("g", {
        class: `hierarchy-node ${node.kind}`,
        transform: `translate(${pos.x} ${pos.y})`,
        tabindex: interactive && (node.action || node.playId) ? "0" : "-1",
        role: node.action || node.playId ? "button" : "img",
        "aria-label": node.label,
      });
      const isCircle =
        model.mode !== "path" &&
        ["root", "parent", "category", "subtype", "relation", "structure"].some((kind) => node.kind.includes(kind));
      if (isCircle) {
        const bounds = hierarchyNodeBounds(node, model);
        group.appendChild(el("circle", { class: "hierarchy-core", r: bounds.r - 7 }));
        group.appendChild(el("circle", { class: "hierarchy-ring", r: bounds.r }));
      } else {
        const bounds = hierarchyNodeBounds(node, model);
        group.appendChild(el("rect", { class: "hierarchy-core", x: -bounds.w / 2, y: -bounds.h / 2, width: bounds.w, height: bounds.h, rx: 8 }));
      }
      group.appendChild(el("text", { class: "hierarchy-label", y: -4, "text-anchor": "middle" }, hierarchyShort(node.label)));
      group.appendChild(el("text", { class: "hierarchy-level", y: 13, "text-anchor": "middle" }, `${node.level} · ${node.count}`));

      if (interactive) {
        const handler = () => {
          state.hierarchy.transitionOrigin = {
            x: pos.x,
            y: pos.y,
            key: node.key,
            label: node.label,
          };
          if (node.action) node.action();
          if (node.playId) selectPlay(node.playId);
        };
        if (node.action || node.playId) {
          group.addEventListener("click", handler);
          group.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") handler();
          });
        }
      }
      nodeLayer.appendChild(group);
    });
  }

  function animateHierarchy(model, fromPositions, toPositions, width, height) {
    if (state.hierarchy.animationFrame) cancelAnimationFrame(state.hierarchy.animationFrame);
    const startedAt = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - startedAt) / 680);
      const positions = interpolateHierarchyPositions(fromPositions, toPositions, progress, model, width, height);
      drawHierarchyFrame(model, positions, false);
      state.hierarchy.positions = clonePositions(positions);
      if (progress < 1) {
        state.hierarchy.animationFrame = requestAnimationFrame(step);
        return;
      }
      state.hierarchy.animationFrame = null;
      state.hierarchy.positions = clonePositions(toPositions);
      drawHierarchyFrame(model, toPositions, true);
    }
    state.hierarchy.animationFrame = requestAnimationFrame(step);
  }

  function renderHierarchyText(model) {
    hierarchyTitle.textContent = model.title;
    hierarchyCrumbs.textContent = model.crumbs;
    hierarchyBack.disabled = state.hierarchy.history.length === 0;
    const current = hierarchy.get(state.playId).current;
    if (hierarchySummary) {
      hierarchySummary.textContent = `${label(current.id, current.name)} 位于「${current.category} / ${current.subtype} / ${current.relation} / ${current.structure}」；左侧分类网络可逐层下钻，右侧同步显示当前层级的代表剧目关系。`;
    }
    if (hierarchyTrail) {
      hierarchyTrail.innerHTML = [current.category, current.subtype, current.relation, current.structure, label(current.id, current.name)]
        .map((item, index) => `<span class="${index === 4 ? "active" : ""}">${item}</span>`)
        .join("");
    }
  }

  function renderHierarchyGraph() {
    if (!hierarchy || !hierarchyGraph) return;
    const previousKey = state.hierarchy.lastModelKey;
    const previousPositions = state.hierarchy.positions;
    const model = hierarchyModel();
    state.hierarchy.lastModelKey = model.key;
    renderHierarchyText(model);
    if (state.hierarchy.animationFrame) cancelAnimationFrame(state.hierarchy.animationFrame);
    state.hierarchy.animationFrame = null;
    const { width, height } = hierarchySize();
    const targetPositions = layoutHierarchy(model, width, height);
    if (previousPositions && previousKey && previousKey !== model.key && model.mode !== "path") {
      animateHierarchy(model, previousPositions, targetPositions, width, height);
      return;
    }
    state.hierarchy.positions = clonePositions(targetPositions);
    drawHierarchyFrame(model, targetPositions, true);
  }

  function render() {
    renderTypeOverview();
    renderStructureMeta();
    renderHero();
    renderGraph();
    renderHierarchyGraph();
    renderPlaybackControls();
  }

  initControls();
  drawStars();
  render();
  window.addEventListener("resize", resize);
  return {
    select(id) {
      if (id && (id !== state.playId || state.viewMode !== "detail")) {
        selectPlay(id, { external: true });
      }
    },
    dispose() {
      window.removeEventListener("resize", resize);
      clearTimeout(state.playbackTimer);
      cancelAnimationFrame(state.animationFrame);
      cancelAnimationFrame(state.hierarchy.animationFrame);
      root.replaceChildren();
    },
  };
}
