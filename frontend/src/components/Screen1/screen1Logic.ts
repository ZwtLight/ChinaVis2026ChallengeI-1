// @ts-nocheck
import { loadModule1 } from '../../hooks/useApi';
import * as echarts from 'echarts';
import { ANCIENT_THEME } from '../../lib/echartsTheme';
const periods = ["神话传奇", "先秦两汉", "三国两晋南北朝", "隋唐五代", "宋", "元", "明", "清", "近现代"];
const legacyPeriods = ["夏", "商", "周", "秦", "汉", "三国", "南北朝", "隋", "唐", "五代", "宋", "元", "明", "清", "民国"];
let runtimeData = null;
let mergedPeriodStats = null;

const periodNarratives = {
  "神话传奇": "神话、传奇与朝代指向不明的叙事更强调原型人物，角色分工偏象征化和类型化。",
  "先秦两汉": "礼制、家国与历史叙事逐步稳定，正面人物与秩序结构更容易形成鲜明行当轮廓。",
  "三国两晋南北朝": "英雄、权谋与动荡并行，忠义、智略与文武对照的角色结构更加突出。",
  "隋唐五代": "歌舞性、传奇性与时代震荡相互叠加，人物气质和行当分支都明显丰富起来。",
  宋: "市井审美上升，日常生活人物与机趣角色的舞台存在感提升。",
  元: "杂剧结构成熟，行当分工更加清楚，类型角色进入高辨识阶段。",
  明: "传奇扩展人物层次，唱念做打的分工使细分行当更丰富。",
  清: "程式与流派高度发展，主行当与细分行当的组合最为饱满。",
  "近现代": "都市舞台与新编戏并进，女性角色、世俗角色和跨行当尝试更活跃。"
};

const legacyPeriodGroupMap = {
  夏: "神话传奇",
  商: "神话传奇",
  周: "神话传奇",
  秦: "先秦两汉",
  汉: "先秦两汉",
  三国: "三国两晋南北朝",
  两晋: "三国两晋南北朝",
  南北朝: "三国两晋南北朝",
  隋: "隋唐五代",
  唐: "隋唐五代",
  五代: "隋唐五代",
  宋: "宋",
  元: "元",
  明: "明",
  清: "清",
  民国: "近现代",
  现代: "近现代",
  当代: "近现代"
};

function mergeLegacyTrendSeries(series) {
  const buckets = Object.fromEntries(periods.map((period) => [period, []]));
  legacyPeriods.forEach((legacyPeriod, index) => {
    const mergedPeriod = getMergedPeriodLabel(legacyPeriod);
    if (!buckets[mergedPeriod]) return;
    buckets[mergedPeriod].push(Number(series[index] ?? 0));
  });

  return periods.map((period) => {
    const values = buckets[period] ?? [];
    if (!values.length) return 0;
    const total = values.reduce((sum, value) => sum + value, 0);
    return Number((total / values.length).toFixed(2));
  });
}

function describeOpenArc(radius, startAngle, endAngle) {
  const start = polarToCartesian(radius, startAngle);
  const end = polarToCartesian(radius, endAngle);
  const span = Math.abs(endAngle - startAngle);
  const largeArc = span > 180 ? 1 : 0;
  const sweep = endAngle >= startAngle ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${end.x} ${end.y}`;
}

const roleTaxonomy = {
  生: {
    subtitle: "男性角色体系",
    color: "#7A9E6B",
    soft: "#dcecc8",
    text: "多用于正面男性人物，依据年龄、身份、气质和唱念重心，可推断为老生、小生、武生等分支。",
    features: ["忠义", "勇猛", "机敏", "儒雅", "潇洒", "刚直", "沉稳", "倜傥", "老成", "俊逸"],
    trend: "明清以后文武分工细化，近现代剧本中小生与武生更常和爱情、侠义叙事绑定。",
    patterns: ["男性、青年或中年、士人武将身份，常对应小生、老生、武生。", "唱念端整且性格忠义沉稳时，老生概率更高。"],
    subroles: {
      老生: {
        subtitle: "成熟男性与正面主角",
        text: "多见于帝王、忠臣、儒将、父辈角色，唱功稳定，念白端正，重人物气度。",
        features: ["忠厚", "沉稳", "仁义", "端方", "苍劲", "持重", "忠烈", "正气"],
        trend: "老生在明清剧目中占比提升，近代仍保持较高稳定度。",
        patterns: ["年龄偏长、身份较高、唱段完整，是老生识别的强信号。", "忠臣、贤父、儒将常与老生形成稳定对应。"]
      },
      小生: {
        subtitle: "青年男性与文雅角色",
        text: "常用于书生、公子、少年英雄，强调清俊、文雅、情感表达和细腻身段。",
        features: ["俊秀", "文雅", "多情", "机敏", "清朗", "潇洒", "含蓄", "温润"],
        trend: "元明之后爱情叙事增加，小生与才子、公子形象的绑定逐渐增强。",
        patterns: ["青年男性、恋爱情节、书生身份常指向小生。", "唱念偏轻巧细腻时，小生概率上升。"]
      },
      武生: {
        subtitle: "武艺男性与动作角色",
        text: "常用于将领、侠客、义士，做打提示密集，重身段、把子、翻扑与舞台节奏。",
        features: ["英武", "矫健", "豪勇", "果断", "刚烈", "敏捷", "骁勇", "侠义"],
        trend: "清代以后武戏成熟，武生在战争与侠义题材中更集中出现。",
        patterns: ["做打、开打、把子、翻扑等提示是武生关键证据。", "武将和侠客身份常与武生对应。"]
      },
      红生: {
        subtitle: "关羽式忠义角色",
        text: "以红脸人物为代表，常突出忠义、威仪与神圣化气质。",
        features: ["忠勇", "威严", "仁义", "庄重", "神武", "刚正", "沉雄", "肃穆"],
        trend: "明清民间信仰与舞台脸谱结合后，红生形象更趋固定。",
        patterns: ["红脸、长髯、忠义、关羽叙事会显著指向红生。", "身份带神圣化或崇高化时更明显。"]
      },
      娃娃生: {
        subtitle: "儿童与少年角色",
        text: "用于儿童、少年人物，动作清亮活泼，声音和表演提示更轻盈。",
        features: ["天真", "灵动", "清脆", "活泼", "稚气", "聪慧", "轻快", "纯真"],
        trend: "近现代儿童叙事增加后，娃娃生在家庭伦理题材中略有上升。",
        patterns: ["年龄儿童化、称谓幼小、声腔清亮时倾向娃娃生。", "与家庭伦理和成长叙事常共同出现。"]
      }
    }
  },
  旦: {
    subtitle: "女性角色体系",
    color: "#B8787A",
    soft: "#f5c9d1",
    text: "多承载女性人物的年龄、身份和情感表达。青衣偏端庄悲悯，花旦偏明快机巧，刀马旦偏英武。",
    features: ["端庄", "婉约", "泼辣", "聪慧", "柔美", "英迈", "贤淑", "坚贞", "娇憨", "果决"],
    trend: "近现代剧本中旦角从贞烈、贤淑的伦理符号，逐渐扩展为更鲜明的行动者与情感中心。",
    patterns: ["女性、闺阁或民间身份，常对应青衣、花旦、老旦。", "哀婉、坚贞、重唱功者多归青衣。"],
    subroles: {
      青衣: {
        subtitle: "端庄女性与唱功角色",
        text: "多为贵妇、贤妻、烈女或命运沉重的女性，重唱功与情感铺陈。",
        features: ["端庄", "贞静", "哀婉", "坚贞", "贤淑", "含蓄", "深情", "自持"],
        trend: "明清传奇中青衣与贞烈、伦理叙事结合紧密，近现代阶段情感主体性增强。",
        patterns: ["重唱段、悲情处境、端庄气质是青衣高权重线索。", "贤妻、烈女、闺阁身份常对应青衣。"]
      },
      花旦: {
        subtitle: "活泼女性与生活角色",
        text: "多表现少女、侍女、民间女性，念白灵动，动作轻快，性格更鲜明外放。",
        features: ["活泼", "俏丽", "机灵", "爽快", "娇憨", "明快", "伶俐", "泼辣"],
        trend: "清代地方戏兴盛后，花旦与市井生活、喜剧情境的联系更强。",
        patterns: ["口语化念白、俏皮动作、少女或侍女身份常指向花旦。", "性格外向、情节推动力强时权重增加。"]
      },
      武旦: {
        subtitle: "武艺女性角色",
        text: "以武打、翻扑、身段见长，常用于女将、侠女、精怪等行动性强的人物。",
        features: ["英气", "敏捷", "果敢", "刚烈", "飒爽", "勇毅", "矫健", "利落"],
        trend: "武戏成熟后武旦更常承担视觉奇观与女性行动力表达。",
        patterns: ["做打提示和女性身份同时出现时，武旦概率提高。", "女将、侠女、精怪常落入武旦。"]
      },
      刀马旦: {
        subtitle: "女将与马上功夫",
        text: "偏女将、巾帼英雄，兼具唱念和武功，强调盔靠、马趟子与英武气质。",
        features: ["英武", "沉着", "威仪", "果决", "刚健", "忠勇", "端肃", "矫捷"],
        trend: "清代以来女将题材丰富，刀马旦与家国叙事的绑定更突出。",
        patterns: ["盔靠、女将、战场、马趟子是刀马旦典型组合。", "既重唱念又重武功时优先考虑刀马旦。"]
      },
      老旦: {
        subtitle: "年长女性角色",
        text: "常见母亲、老妇、太君等人物，声音、步态与身份均偏稳重。",
        features: ["慈爱", "持重", "威严", "沧桑", "稳健", "仁厚", "刚毅", "宽和"],
        trend: "家族伦理剧增多后，老旦承担更多情感裁决和秩序维护功能。",
        patterns: ["年长女性、母亲身份、稳重唱念常指向老旦。", "太君、国母、老妇等称谓权重较高。"]
      },
      彩旦: {
        subtitle: "喜剧女性角色",
        text: "带有夸张和喜剧色彩，常见媒婆、泼妇、滑稽女性等类型。",
        features: ["诙谐", "夸张", "泼辣", "市井", "机变", "热闹", "滑稽", "爽利"],
        trend: "地方戏中彩旦随生活化叙事增多，近现代阶段讽刺功能更明显。",
        patterns: ["女性身份加插科打诨、夸张动作时常指向彩旦。", "媒婆、泼妇、市井妇女是常见标签。"]
      }
    }
  },
  净: {
    subtitle: "花脸与性格化角色",
    color: "#6E8B8E",
    soft: "#c9dfec",
    text: "常对应气质强烈、身份突出或性格外化的人物，脸谱、嗓音与身段会强化忠奸、刚猛、滑稽等判断。",
    features: ["忠勇", "威严", "粗犷", "豪放", "暴烈", "刚猛", "爽直", "鲁莽", "沉雄", "威武"],
    trend: "从元明杂剧到清代地方戏，净角更稳定地承担权力、武力和道德冲突的视觉标识。",
    patterns: ["权臣、将帅、强烈道德色彩人物，常归净行。", "脸谱、洪亮嗓音、粗犷身段提示会提高净角判断。"],
    subroles: {
      正净: {
        subtitle: "大花脸与重唱角色",
        text: "多表现身份重要、气度宏大的男性人物，强调唱功、架势和脸谱象征。",
        features: ["威重", "刚正", "雄浑", "忠烈", "庄严", "沉稳", "豪壮", "肃穆"],
        trend: "正净在明清之后逐步稳定为权力和道德冲突的核心可视符号。",
        patterns: ["身份高、唱功重、脸谱明确时多归正净。", "忠奸对立强烈的角色常落在正净范围。"]
      },
      副净: {
        subtitle: "二花脸与性格角色",
        text: "比正净更偏性格化和情节推动，可正可邪，常有鲜明情绪和动作。",
        features: ["爽直", "急躁", "粗豪", "机变", "强硬", "外放", "滑稽", "暴烈"],
        trend: "地方戏成熟后，副净在喜剧性、反派性和世俗性表达中更活跃。",
        patterns: ["性格外放、行为夸张但不完全承担主轴时常为副净。", "粗豪、急躁、滑稽混合时权重提高。"]
      },
      武净: {
        subtitle: "武打花脸角色",
        text: "以武功和身段为主，常见猛将、山王、妖魔等强动作人物。",
        features: ["骁勇", "威猛", "暴烈", "矫健", "强悍", "粗犷", "悍勇", "迅猛"],
        trend: "武戏兴盛后武净在战争、神怪和绿林题材中更集中。",
        patterns: ["脸谱化人物加密集武打提示，多归武净。", "猛将、山王、妖魔等身份是常见线索。"]
      }
    }
  },
  丑: {
    subtitle: "喜剧与机趣角色",
    color: "#C4A35A",
    soft: "#f0d796",
    text: "常用于机智、滑稽、世俗或反讽性人物。身份跨度很大，可从念白、插科打诨和动作提示中识别。",
    features: ["机智", "诙谐", "狡黠", "市井", "圆滑", "机敏", "贪财", "滑稽", "急智", "轻快"],
    trend: "近现代舞台中丑角从插科调节节奏，逐渐承担更多社会观察和讽刺功能。",
    patterns: ["仆从、媒婆、市井人物与滑稽角色，常归丑行。", "插科打诨、口语化念白、夸张身段是关键识别线索。"],
    subroles: {
      文丑: {
        subtitle: "念白喜剧角色",
        text: "以念白、机趣和生活化表演见长，常见书吏、店家、媒婆、仆从等。",
        features: ["机巧", "诙谐", "圆滑", "市侩", "伶俐", "贫嘴", "滑稽", "世故"],
        trend: "市井题材增强后，文丑在社会讽刺和情节串联中更常见。",
        patterns: ["念白密集、插科打诨、生活身份是文丑主线索。", "不以武打为主而以语言推动情节时多为文丑。"]
      },
      武丑: {
        subtitle: "轻捷武功喜剧角色",
        text: "兼具武技和喜剧效果，动作灵巧，常用于盗贼、差役、机灵小人物。",
        features: ["敏捷", "轻快", "机警", "滑稽", "俏皮", "灵活", "急智", "利落"],
        trend: "清代武戏与喜剧场面成熟后，武丑识别特征更加明显。",
        patterns: ["武打提示加喜剧功能时倾向武丑。", "盗贼、差役、机灵小人物常与武丑相连。"]
      },
      小丑: {
        subtitle: "轻喜剧小人物",
        text: "多为仆从、随从、店伙等小人物，承担调节节奏和串联情节的作用。",
        features: ["俏皮", "活络", "胆小", "机灵", "讨巧", "轻松", "滑头", "热闹"],
        trend: "近代通俗剧目中小丑承担更多观众沟通和生活趣味。",
        patterns: ["身份低微、动作轻巧、调笑功能明显时常归小丑。", "与主角关系紧密但不承担主线冲突。"]
      },
      女丑: {
        subtitle: "女性喜剧角色",
        text: "用于喜剧化女性人物，常以夸张表演呈现媒婆、店妇、泼辣妇人等。",
        features: ["泼辣", "诙谐", "爽利", "夸张", "市井", "热烈", "机变", "滑稽"],
        trend: "近现代以来女丑的讽刺与生活化功能增强。",
        patterns: ["女性身份加喜剧化念白和夸张动作时，女丑权重较高。", "媒婆、店妇、泼辣妇人是典型样本。"]
      }
    }
  }
};

const fallbackLegacyRoleTrendData = {
  生: [18, 22, 25, 31, 36, 39, 42, 49, 58, 61, 64, 68, 77, 83, 86],
  旦: [12, 15, 18, 21, 26, 29, 33, 38, 45, 48, 52, 57, 69, 82, 90],
  净: [10, 13, 19, 24, 34, 42, 48, 50, 55, 57, 60, 63, 66, 70, 72],
  丑: [8, 10, 13, 16, 20, 23, 26, 31, 35, 38, 42, 46, 52, 59, 68]
};

let roleTrendData = Object.fromEntries(
  Object.entries(fallbackLegacyRoleTrendData).map(([role, series]) => [
    role,
    mergeLegacyTrendSeries(series)
  ])
);

let scriptCharacterLibrary = [
  {
    title: "空城计",
    period: "三国",
    characters: [
      { name: "诸葛亮", role: "生", subrole: "老生", identity: "蜀汉丞相", age: "老年", gender: "男", traits: ["足智多谋", "沉稳谨慎", "临危不乱"] },
      { name: "司马懿", role: "净", subrole: "副净", identity: "魏国大都督", age: "老年", gender: "男", traits: ["多疑善谋", "用兵谨慎", "刚愎自用"] },
      { name: "赵云", role: "生", subrole: "老生", identity: "蜀汉五虎上将", age: "老年", gender: "男", traits: ["忠勇无双", "武艺高强"] },
      { name: "司马昭", role: "生", subrole: "小生", identity: "魏国将领", age: "青年", gender: "男", traits: ["聪慧敏锐", "胆大激进"] }
    ]
  },
  {
    title: "洪羊洞",
    period: "宋",
    characters: [
      { name: "杨延昭", role: "生", subrole: "老生", identity: "北宋三关元帅", age: "中年", gender: "男", traits: ["忠心耿耿", "重情重义", "忧国忧民"] },
      { name: "孟良", role: "净", subrole: "副净", identity: "杨延昭部将", age: "中年", gender: "男", traits: ["勇猛莽撞", "忠心不二", "重情重义"] },
      { name: "焦赞", role: "净", subrole: "副净", identity: "杨延昭部将", age: "中年", gender: "男", traits: ["急躁好胜", "忠心不二", "重情重义"] },
      { name: "佘太君", role: "旦", subrole: "老旦", identity: "杨继业之妻", age: "老年", gender: "女", traits: ["刚毅坚韧", "深明大义"] }
    ]
  },
  {
    title: "三娘教子",
    period: "明",
    characters: [
      { name: "王春娥", role: "旦", subrole: "青衣", identity: "薛广之妾，薛倚哥养母", age: "中年", gender: "女", traits: ["坚贞", "贤淑", "爱子"] },
      { name: "薛保", role: "生", subrole: "老生", identity: "薛家老仆", age: "老年", gender: "男", traits: ["忠厚", "耿直", "尽责"] },
      { name: "薛倚哥", role: "生", subrole: "娃娃生", identity: "薛广之子", age: "少年", gender: "男", traits: ["顽皮", "率真", "孝顺"] }
    ]
  }
];

const mockPlayLinkageMap = {
  three_kingdoms_1: {
    playTitle: "空城计",
    preferredPeriod: "三国两晋南北朝"
  },
  song_dynasty_1: {
    playTitle: "洪羊洞",
    preferredPeriod: "宋"
  },
  ming_dynasty_1: {
    playTitle: "三娘教子",
    preferredPeriod: "明"
  }
};

let eraDistributionCache: any[] = [];

let currentLinkedPlay: any = null;

const selected = {
  mode: "role",
  role: "生",
  subrole: null as string | null,
  periodIndex: 6,
  periodRoleFocus: null as string | null,
  view: "ring",
  screen: "split"
};

const roleWordRadius: Record<string, number> = {
  生: 116,
  旦: 108,
  净: 116,
  丑: 134
};

let operaModule: HTMLElement | null = null;
let chartPanel: HTMLElement | null = null;
let transitionKicker: HTMLElement | null = null;
let transitionTitle: HTMLElement | null = null;
let transitionSubtitle: HTMLElement | null = null;
let svg: SVGSVGElement | null = null;
let chartWrap: HTMLElement | null = null;
let matrixView: HTMLElement | null = null;
let chartHint: HTMLElement | null = null;
let subroleList: HTMLElement | null = null;
let selectedName: HTMLElement | null = null;
let selectedSubtitle: HTMLElement | null = null;
let selectedText: HTMLElement | null = null;
let selectedDot: HTMLElement | null = null;
let confidencePanel: HTMLElement | null = null;
let confidenceTitle: HTMLElement | null = null;
let confidenceValue: HTMLElement | null = null;
let confidenceFill: HTMLElement | null = null;
let featureBlock: HTMLElement | null = null;
let featureCloud: HTMLElement | null = null;
let patternText: HTMLElement | null = null;
let trendNote: HTMLElement | null = null;
let chartHeading: HTMLElement | null = null;
let pieToolbar: HTMLElement | null = null;
let distributionLegend: HTMLElement | null = null;
let chartLegendRow: HTMLElement | null = null;
let trendBlock: HTMLElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let trendEChart: HTMLElement | null = null;
let trendChart: any = null;
let timelineTrack: HTMLElement | null = null;
let chartTooltip: HTMLElement | null = null;
let roleCardHeading: HTMLElement | null = null;
let roleCardGrid: HTMLElement | null = null;
let selectedCardPanel: HTMLElement | null = null;
let roleCardPanelEl: HTMLElement | null = null;

function bindElements(container: HTMLElement) {
  operaModule = container.querySelector(".opera-module");
  chartPanel = container.querySelector(".chart-panel");
  transitionKicker = container.querySelector("#transitionKicker");
  transitionTitle = container.querySelector("#transitionTitle");
  transitionSubtitle = container.querySelector("#transitionSubtitle");
  svg = container.querySelector("#operaChart");
  chartWrap = container.querySelector(".chart-wrap");
  matrixView = container.querySelector("#matrixView");
  chartHint = container.querySelector("#chartHint");
  subroleList = container.querySelector("#subroleList");
  selectedName = container.querySelector("#selectedName");
  selectedSubtitle = container.querySelector("#selectedSubtitle");
  selectedText = container.querySelector("#selectedText");
  selectedDot = container.querySelector("#selectedDot");
  confidencePanel = container.querySelector(".confidence-panel");
  confidenceTitle = container.querySelector("#confidenceTitle");
  confidenceValue = container.querySelector("#confidenceValue");
  confidenceFill = container.querySelector("#confidenceFill");
  featureBlock = container.querySelector("#featureBlock");
  featureCloud = container.querySelector("#featureCloud");
  patternText = container.querySelector("#patternText");
  trendNote = container.querySelector("#trendNote");
  chartHeading = container.querySelector("#chartHeading");
  pieToolbar = container.querySelector("#pieToolbar");
  selectedCardPanel = container.querySelector(".selected-card");
  roleCardPanelEl = container.querySelector(".role-card-panel");
  distributionLegend = container.querySelector("#distributionLegend");
  chartLegendRow = container.querySelector(".chart-legend-row");
  trendBlock = container.querySelector(".trend-block");
  canvas = container.querySelector("#trendCanvas");
  ctx = canvas?.getContext("2d") || null;
  trendEChart = container.querySelector("#trendEChart");
  if (trendEChart && !trendChart) {
    try {
      trendChart = echarts.init(trendEChart, ANCIENT_THEME, { renderer: 'canvas' });
      trendChart.off("click");
      trendChart.on("click", handleTrendChartClick);
      trendChart.getZr().off("click");
      trendChart.getZr().on("click", handleTrendChartBlankClick);
      requestAnimationFrame(() => {
        if (trendChart) trendChart.resize();
      });
      const ro = new ResizeObserver(() => {
        if (trendChart) trendChart.resize();
      });
      ro.observe(trendEChart);
    } catch (e) {
      console.error("ECharts init failed:", e);
    }
  }
  timelineTrack = container.querySelector("#timelineTrack");
  chartTooltip = container.querySelector("#chartTooltip");
  roleCardHeading = container.querySelector("#roleCardHeading");
  roleCardGrid = container.querySelector("#roleCardGrid");

  [chartLegendRow, distributionLegend, selectedCardPanel, roleCardGrid, roleCardPanelEl].forEach((node) => {
    if (!node || node.dataset.blankResetBound === "true") return;
    node.addEventListener("click", handlePanelBlankClick);
    node.dataset.blankResetBound = "true";
  });
}

const SCREEN_FEEDBACK_MS = 160;
const SCREEN_TRANSITION_MS = 420;
const DEFAULT_STORY_RGB = "152, 34, 34";
const MAX_CANVAS_DPR = 2;
const SIDE_LEGEND_WIDTH = 98;
let isScreenTransitioning = false;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let currentTrendHoverTargets = [];
let currentPieHoverItems = [];
let suppressTrendBlankClickUntil = 0;

function handleTrendChartClick(params) {
  if (selected.mode !== "period") return;
  if (!params || params.seriesType !== "bar" || !params.name) return;
  suppressTrendBlankClickUntil = Date.now() + 220;

  if (selected.periodRoleFocus) {
    selectSubrole(selected.periodRoleFocus, params.name, trendEChart);
    return;
  }

  selectPeriodRole(params.name, trendEChart);
}

function handleTrendChartBlankClick(event) {
  if (selected.mode !== "period" || !selected.periodRoleFocus) return;
  if (event?.target) return;
  if (Date.now() < suppressTrendBlankClickUntil) return;
  clearPeriodRoleFocus();
}

function handlePanelBlankClick(event) {
  if (selected.mode !== "period" || !selected.periodRoleFocus) return;
  if (event.target !== event.currentTarget) return;
  clearPeriodRoleFocus();
}

function setCanvasDisplaySize(displayWidth, displayHeight) {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_CANVAS_DPR);
  canvas.style.width = `${displayWidth}px`;
  canvas.style.height = `${displayHeight}px`;
  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width: displayWidth, height: displayHeight, dpr };
}

function getTrendCanvasDisplayWidth() {
  const containerWidth = chartLegendRow?.clientWidth ?? 0;
  if (containerWidth > 0) {
    return Math.max(520, Math.floor(containerWidth - SIDE_LEGEND_WIDTH - 18));
  }
  return 760;
}

function getPeriodCanvasDisplayWidth() {
  const containerWidth = chartLegendRow?.clientWidth ?? 0;
  if (containerWidth > 0) {
    return Math.max(360, Math.floor(containerWidth - 12));
  }
  return 540;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getPeriodCanvasDisplayHeight(itemCount = 4) {
  const fallback = itemCount >= 7 ? 118 : itemCount >= 5 ? 132 : 148;
  const rowHeight = (chartLegendRow?.clientHeight ?? 0) - 2;
  const blockHeight = (trendBlock?.clientHeight ?? 0)
    - (chartHeading?.offsetHeight ?? 0)
    - (distributionLegend?.offsetHeight ?? 0)
    - (trendNote?.offsetHeight ?? 0)
    - 12;
  const available = Math.max(rowHeight, blockHeight, 0);
  if (!available) return fallback;
  return clamp(Math.floor(available), 96, 148);
}

function formatPeriodLabelLines(period) {
  if (period.length <= 2) return [period];
  if (period.includes("两晋")) return ["三国两晋", "南北朝"];
  if (period.includes("五代")) return ["隋唐", "五代"];
  if (period.length >= 4) {
    const splitIndex = Math.ceil(period.length / 2);
    return [period.slice(0, splitIndex), period.slice(splitIndex)];
  }
  return [period];
}

function drawPeriodAxisLabels(padLeft, xStep, baseY, lineHeight = 12) {
  periods.forEach((period, index) => {
    const lines = formatPeriodLabelLines(period);
    lines.forEach((line, lineIndex) => {
      const offset = lines.length === 1 ? 0 : (lineIndex - (lines.length - 1) / 2) * lineHeight;
      ctx.fillText(line, padLeft + xStep * index, baseY + offset);
    });
  });
}

const matrixColumns = [
  { key: "gender", label: "性别" },
  { key: "age", label: "年龄" },
  { key: "identity", label: "身份" },
  { key: "temperament", label: "性格" },
  { key: "action", label: "动作" },
  { key: "performance", label: "唱念做打" }
];

const matrixGroups = [
  { label: "基础属性", span: 2 },
  { label: "社会身份", span: 1 },
  { label: "性格特征", span: 1 },
  { label: "动作特征", span: 1 },
  { label: "表演特征", span: 1 }
];

const featureTypeWeights = {
  gender: 1.35,
  age: 1.2,
  identity: 1.05,
  temperament: 0.95,
  action: 0.88,
  performance: 1.0
};

const featureTypeLimits = {
  gender: 1,
  age: 2,
  identity: 4,
  temperament: 8,
  action: 5,
  performance: 5
};

const identityKeywords = [
  "皇帝", "天子", "太后", "太君", "皇后", "贵妃", "公主", "丞相", "军师", "都督", "元帅",
  "将军", "将领", "部将", "主公", "谋臣", "官员", "书生", "公子", "老仆", "家仆", "仆从",
  "侍从", "侍女", "丫鬟", "书童", "家童", "太监", "内侍", "媒婆", "夫人", "小姐", "侠客",
  "义士", "寨主", "强盗", "盗贼", "差役", "军士", "士兵", "更夫", "老军", "传令兵", "探子",
  "探马", "头陀", "道人", "和尚", "母亲", "老妇"
];

const featureCloudIdentityStopwords = [
  "之子", "之女", "之妻", "之母", "之父", "养子", "义子", "长子", "次子", "幼子",
  "麾下", "身边", "帐下", "府中", "宫中", "家中", "军中", "前", "后", "等", "一名"
];

function extractFeatureCloudIdentityTokens(identity) {
  const compact = normalizeFeatureValue(identity);
  if (!compact) return [];

  const tokens = new Set();
  compact
    .split(/[，、；。]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .forEach((segment) => {
      const cleaned = featureCloudIdentityStopwords.reduce(
        (value, stopword) => value.replaceAll(stopword, ""),
        segment
      ).trim();

      if (cleaned.length >= 2) {
        tokens.add(cleaned);
      }

      identityKeywords.forEach((keyword) => {
        if (segment.includes(keyword)) {
          tokens.add(keyword);
        }
      });
    });

  return [...tokens];
}

const classificationModelCache = new Map();
const CLASSIFICATION_TEMPERATURE = 0.72;
const FEATURE_SUPPORT_CALIBRATION = { floor: 64, ceiling: 96, gamma: 0.82 };
const CONFIDENCE_CALIBRATION = { floor: 61, ceiling: 97, gamma: 0.76 };

function getMergedPeriodLabel(period) {
  const normalized = typeof period === "string" ? period.trim() : "";
  if (periods.includes(normalized)) return normalized;
  return legacyPeriodGroupMap[normalized] ?? "神话传奇";
}

function createEmptyMergedPeriodStats() {
  return Object.fromEntries(
    periods.map((period) => [
      period,
      {
        roles: Object.fromEntries(
          Object.keys(roleTaxonomy).map((role) => [role, { count: 0 }])
        ),
        subroles: Object.fromEntries(
          Object.keys(roleTaxonomy).map((role) => [
            role,
            Object.fromEntries(
              Object.keys(roleTaxonomy[role].subroles).map((subrole) => [subrole, { count: 0 }])
            )
          ])
        )
      }
    ])
  );
}

function mergePeriodStats(periodStats) {
  const merged = createEmptyMergedPeriodStats();
  Object.entries(periodStats ?? {}).forEach(([legacyPeriod, stats]) => {
    const mergedPeriod = getMergedPeriodLabel(legacyPeriod);
    const target = merged[mergedPeriod];
    if (!target) return;

    Object.keys(roleTaxonomy).forEach((role) => {
      target.roles[role].count += Number(stats?.roles?.[role]?.count ?? 0);
      Object.keys(roleTaxonomy[role].subroles).forEach((subrole) => {
        target.subroles[role][subrole].count += Number(stats?.subroles?.[role]?.[subrole]?.count ?? 0);
      });
    });
  });

  return merged;
}

function getAllScriptCharacters() {
  return scriptCharacterLibrary.flatMap((script) =>
    script.characters.map((character) => ({
      ...character,
      scriptTitle: script.title,
      scriptId: script.id,
      period: getMergedPeriodLabel(script.period),
      sourcePeriod: script.period
    }))
  );
}

function getPlayContextFromLocation() {
  const params = new URLSearchParams(window.location.search);
  return {
    playId: params.get("playId") || "",
    playName: params.get("playName") || ""
  };
}

function findScriptByLinkedContext(playId, playName) {
  const normalizedId = typeof playId === "string" ? playId.trim() : "";
  const normalizedName = typeof playName === "string" ? playName.trim() : "";

  const exact = normalizedId && scriptCharacterLibrary.find(script =>
    script.id && String(script.id).replace(/^0+/, "") === normalizedId.replace(/^0+/, ""));
  if (exact) return exact;

  if (normalizedName) {
    const byName = scriptCharacterLibrary.find((script) =>
      normalizedName.includes(script.title)
      || script.title.includes(normalizedName)
    );
    if (byName) return byName;
  }

  if (normalizedId) {
    const byIdGuess = scriptCharacterLibrary.find((script) =>
      normalizedId.includes(script.title)
      || script.title.includes(normalizedId)
    );
    if (byIdGuess) return byIdGuess;
  }

  return null;
}

function getMockLinkedPlay(playId, playName = "") {
  const normalized = typeof playId === "string" ? playId.trim() : "";
  const directConfig = normalized ? mockPlayLinkageMap[normalized] : null;
  if (directConfig) {
    const linkedScript = scriptCharacterLibrary.find((script) => script.title === directConfig.playTitle)
      ?? findScriptByLinkedContext(playId, playName);
    return {
      playId: normalized,
      playTitle: directConfig.playTitle,
      preferredPeriod: directConfig.preferredPeriod,
      script: linkedScript ?? null
    };
  }

  const fuzzyScript = findScriptByLinkedContext(playId, playName);
  if (!fuzzyScript) return null;

  return {
    playId: normalized,
    playTitle: fuzzyScript.title,
    preferredPeriod: fuzzyScript.period,
    script: fuzzyScript
  };
}

function getLinkedPlayCharacters() {
  return currentLinkedPlay?.script?.characters ?? [];
}

function isLinkedPlayCharacter(character) {
  if (!currentLinkedPlay?.playTitle) return false;
  if (character?.scriptId && currentLinkedPlay.script?.id) {
    return character.scriptId === currentLinkedPlay.script.id;
  }
  return character?.scriptTitle === currentLinkedPlay.playTitle;
}

function applyPlayLinkage(playId, playName = "") {
  currentLinkedPlay = getMockLinkedPlay(playId, playName);
  if (!currentLinkedPlay?.preferredPeriod) return;

  const nextPeriodIndex = periods.indexOf(currentLinkedPlay.preferredPeriod);
  if (nextPeriodIndex < 0) return;

  selected.mode = "period";
  selected.periodIndex = nextPeriodIndex;
  selected.periodRoleFocus = null;
  selected.subrole = null;
}

function getCharactersBySelection({ role, subrole = null, period = null }) {
  return getAllScriptCharacters().filter((character) => {
    if (period) {
      if (character.period !== period) {
        return false;
      }
    }
    if (role && character.role !== role) return false;
    if (subrole && character.subrole !== subrole) return false;
    return true;
  });
}

function buildFeatureWordsFromCharacters(characters, fallback = []) {
  const counts = new Map();
  characters.forEach((character) => {
    character.traits?.forEach((trait) => {
      if (!trait) return;
      counts.set(trait, (counts.get(trait) ?? 0) + 1);
    });
    if (character.identity) {
      extractFeatureCloudIdentityTokens(character.identity).forEach((identityPart) => {
        counts.set(identityPart, (counts.get(identityPart) ?? 0) + 1);
      });
    }
  });

  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)
    .map(([word]) => word);

  return ranked.length > 0 ? ranked.slice(0, 44) : fallback.slice(0, 44);
}

function mergeFeatureWordSources(...sources) {
  const words = [];
  const seen = new Set();

  sources.forEach((source) => {
    (source ?? []).forEach((word) => {
      const normalized = normalizeFeatureValue(word);
      if (!normalized || seen.has(normalized)) return;
      seen.add(normalized);
      words.push(normalized);
    });
  });

  return words;
}

function normalizeFeatureValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function uniqueFeatureValues(values) {
  return [...new Set(values.map(normalizeFeatureValue).filter(Boolean))];
}

function normalizeAgeBucket(age) {
  const value = normalizeFeatureValue(age);
  if (!value || value === "未知") return "";
  if (/[老]/.test(value)) return "老年";
  if (/[中]/.test(value)) return "中年";
  if (/[青]/.test(value)) return "青年";
  if (/[少幼童娃]/.test(value)) return "少年";
  return value;
}

function extractIdentityTokens(identity) {
  const compact = normalizeFeatureValue(identity).split(/[，、；。]/)[0];
  if (!compact) return [];

  const tokens = new Set();
  identityKeywords.forEach((keyword) => {
    if (compact.includes(keyword)) {
      tokens.add(keyword);
    }
  });

  if (!tokens.size) {
    tokens.add(compact);
  }

  return [...tokens];
}

function buildCharacterFeatureBuckets(character) {
  return {
    gender: uniqueFeatureValues([character.gender]),
    age: uniqueFeatureValues([normalizeAgeBucket(character.age)]),
    identity: uniqueFeatureValues(extractIdentityTokens(character.identity)),
    temperament: uniqueFeatureValues(character.traits ?? []),
    action: uniqueFeatureValues(character.actions ?? []),
    performance: uniqueFeatureValues(character.performance_tags ?? [])
  };
}

function createFeatureCountBuckets() {
  return matrixColumns.reduce((acc, column) => {
    acc[column.key] = new Map();
    return acc;
  }, {});
}

function getRoleLabelKey(role) {
  return `role:${role}`;
}

function getSubroleLabelKey(role, subrole) {
  return `subrole:${role}:${subrole}`;
}

function getRoleLabelDefinitions() {
  return Object.keys(roleTaxonomy).map((role) => ({
    id: getRoleLabelKey(role),
    role,
    subrole: null
  }));
}

function getSubroleLabelDefinitions(role) {
  return Object.keys(roleTaxonomy[role]?.subroles ?? {}).map((subrole) => ({
    id: getSubroleLabelKey(role, subrole),
    role,
    subrole
  }));
}

function getCharactersForLabel(definition) {
  return getCharactersBySelection({
    role: definition.role,
    subrole: definition.subrole
  });
}

function weightedAverage(items, valueGetter, weightGetter) {
  const totalWeight = items.reduce((sum, item) => sum + weightGetter(item), 0);
  if (!totalWeight) return 0;
  return items.reduce((sum, item) => sum + valueGetter(item) * weightGetter(item), 0) / totalWeight;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function calibratePercentFromUnit(value, calibration) {
  const normalized = clamp01(value);
  const boosted = Math.pow(normalized, calibration.gamma ?? 1);
  return calibration.floor + (calibration.ceiling - calibration.floor) * boosted;
}

function buildClassificationModel(modelKey, definitions) {
  if (classificationModelCache.has(modelKey)) {
    return classificationModelCache.get(modelKey);
  }

  const globalCounts = createFeatureCountBuckets();
  const labels = definitions.map((definition) => {
    const characters = getCharactersForLabel(definition);
    const counts = createFeatureCountBuckets();

    characters.forEach((character) => {
      const buckets = buildCharacterFeatureBuckets(character);
      matrixColumns.forEach((column) => {
        const values = buckets[column.key] ?? [];
        values.forEach((value) => {
          counts[column.key].set(value, (counts[column.key].get(value) ?? 0) + 1);
          globalCounts[column.key].set(value, (globalCounts[column.key].get(value) ?? 0) + 1);
        });
      });
    });

    return {
      ...definition,
      characters,
      size: characters.length,
      counts
    };
  });

  const featureCandidates = new Map();
  const supportScores = new Map();

  labels.forEach((label) => {
    const candidates = [];

    matrixColumns.forEach((column) => {
      const type = column.key;
      const entries = [...label.counts[type].entries()]
        .map(([value, count]) => {
          const coverage = label.size > 0 ? count / label.size : 0;
          const globalCount = globalCounts[type].get(value) ?? count;
          const purity = globalCount > 0 ? count / globalCount : 0;
          const support = Math.max(0, Math.min(1, coverage * 0.45 + purity * 0.55));
          const weight = featureTypeWeights[type] * (0.45 + coverage * 0.55);
          return { type, value, count, coverage, purity, support, weight };
        })
        .sort((a, b) => {
          const scoreDelta = (b.support * b.weight) - (a.support * a.weight);
          if (Math.abs(scoreDelta) > 1e-6) return scoreDelta;
          return b.count - a.count;
        })
        .slice(0, featureTypeLimits[type] ?? 4);

      candidates.push(...entries);
    });

    featureCandidates.set(label.id, candidates);
    supportScores.set(
      label.id,
      weightedAverage(candidates, (item) => item.support, (item) => item.weight)
    );
  });

  const model = { labels, featureCandidates, supportScores };
  classificationModelCache.set(modelKey, model);
  return model;
}

function getRoleClassificationModel() {
  return buildClassificationModel("role", getRoleLabelDefinitions());
}

function getSubroleClassificationModel(role) {
  return buildClassificationModel(`subrole:${role}`, getSubroleLabelDefinitions(role));
}

function getFeatureSupportScore(role, subrole = null) {
  if (subrole) {
    const model = getSubroleClassificationModel(role);
    const raw = model.supportScores.get(getSubroleLabelKey(role, subrole)) ?? 0;
    return calibratePercentFromUnit(raw, FEATURE_SUPPORT_CALIBRATION);
  }

  const model = getRoleClassificationModel();
  const raw = model.supportScores.get(getRoleLabelKey(role)) ?? 0;
  return calibratePercentFromUnit(raw, FEATURE_SUPPORT_CALIBRATION);
}

function getFeatureCandidatesForSelection(role, subrole = null) {
  if (subrole) {
    const model = getSubroleClassificationModel(role);
    return model.featureCandidates.get(getSubroleLabelKey(role, subrole)) ?? [];
  }

  const model = getRoleClassificationModel();
  return model.featureCandidates.get(getRoleLabelKey(role)) ?? [];
}

function getFeatureTypeScore(role, subrole, type) {
  const features = getFeatureCandidatesForSelection(role, subrole).filter((item) => item.type === type);
  if (!features.length) return 0.18;
  return Math.max(0.16, Math.min(0.98, weightedAverage(features, (item) => item.support, (item) => item.weight)));
}

function computeFeatureMatchScore(character, features) {
  const buckets = buildCharacterFeatureBuckets(character);
  return features.reduce((sum, feature) => {
    const matched = buckets[feature.type]?.includes(feature.value) ? 1 : 0;
    return sum + feature.weight * matched * feature.support;
  }, 0);
}

function softmax(values, temperature = CLASSIFICATION_TEMPERATURE) {
  if (!values.length) return [];
  const scaled = values.map((value) => value / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map((value) => Math.exp(value - max));
  const total = exps.reduce((sum, value) => sum + value, 0);
  return total > 0 ? exps.map((value) => value / total) : values.map(() => 0);
}

function getFallbackConfidencePercent(character) {
  const raw = Number(character?.confidence);
  if (!Number.isFinite(raw)) return 0;
  return raw <= 1 ? raw * 100 : raw;
}

function getCharacterClassificationConfidence(character, target) {
  if (!character || !target?.role) {
    return getFallbackConfidencePercent(character);
  }

  const model = target.subrole
    ? getSubroleClassificationModel(target.role)
    : getRoleClassificationModel();
  const targetId = target.subrole
    ? getSubroleLabelKey(target.role, target.subrole)
    : getRoleLabelKey(target.role);

  const scores = model.labels.map((label) =>
    computeFeatureMatchScore(character, model.featureCandidates.get(label.id) ?? [])
  );
  const probabilities = softmax(scores);
  const index = model.labels.findIndex((label) => label.id === targetId);
  if (index < 0 || !Number.isFinite(probabilities[index])) {
    return getFallbackConfidencePercent(character);
  }

  const targetFeatures = model.featureCandidates.get(targetId) ?? [];
  const targetScore = computeFeatureMatchScore(character, targetFeatures);
  const maxTargetScore = targetFeatures.reduce((sum, feature) => sum + feature.weight * feature.support, 0);
  const matchStrength = maxTargetScore > 0 ? clamp01(targetScore / maxTargetScore) : probabilities[index];
  const baseline = model.labels.length > 1 ? 1 / model.labels.length : 1;
  const relativeProbability = model.labels.length > 1
    ? clamp01((probabilities[index] - baseline) / (1 - baseline))
    : probabilities[index];
  const blended = relativeProbability * 0.42 + matchStrength * 0.58;
  return calibratePercentFromUnit(blended, CONFIDENCE_CALIBRATION);
}

function getCharacterClassificationEvidence(character, target, maxItems = 3) {
  if (!character || !target?.role) return [];

  const features = getFeatureCandidatesForSelection(target.role, target.subrole);
  const buckets = buildCharacterFeatureBuckets(character);
  const topByType = new Map();

  features.forEach((feature) => {
    if (!buckets[feature.type]?.includes(feature.value)) return;
    const score = feature.weight * feature.support;
    const current = topByType.get(feature.type);
    if (!current || score > current.score) {
      topByType.set(feature.type, { ...feature, score });
    }
  });

  return [...topByType.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems)
    .map((feature) => {
      const label = matrixColumns.find((column) => column.key === feature.type)?.label ?? feature.type;
      return `${label}:${feature.value}`;
    });
}

function buildReadableClassificationBasis(character, target, maxItems = 4) {
  if (!character) return [];

  const basis = [];
  if (character.identity) {
    basis.push(character.identity.replace(/，.*/, "").trim());
  }

  const gender = character.gender && character.gender !== "未知" ? character.gender : "";
  const age = character.age && character.age !== "未知" ? character.age : "";
  if (gender && age) {
    basis.push(`${gender}·${age}`);
  } else if (gender) {
    basis.push(gender);
  } else if (age) {
    basis.push(age);
  }

  const traits = (character.traits ?? []).filter(Boolean);
  if (traits.length) {
    basis.push(traits[0]);
  }

  if (basis.length < maxItems && traits.length > 1) {
    basis.push(traits[1]);
  }

  if (basis.length < 3) {
    const fallbackEvidence = getCharacterClassificationEvidence(character, target, 3)
      .map((item) => item.replace(/^[^:：]+[:：]/, "").trim())
      .filter(Boolean);
    fallbackEvidence.forEach((item) => basis.push(item));
  }

  return [...new Set(basis)].slice(0, maxItems);
}

function polarToCartesian(radius, angle) {
  const rad = (angle - 90) * Math.PI / 180;
  return {
    x: radius * Math.cos(rad),
    y: radius * Math.sin(rad)
  };
}

function setTransitionState(className, active) {
  operaModule.classList.toggle(className, active);
}

function setTransitionNarrative(narrative) {
  const {
    kicker = "换景",
    title = "折入新章",
    subtitle = "从总览收束到更具体的一层观察。",
    accent
  } = narrative ?? {};

  transitionKicker.textContent = kicker;
  transitionTitle.textContent = title;
  transitionSubtitle.textContent = subtitle;

  if (accent) {
    const { r, g, b } = hexToRgb(accent);
    operaModule.style.setProperty("--story-accent-rgb", `${r}, ${g}, ${b}`);
  } else {
    operaModule.style.setProperty("--story-accent-rgb", DEFAULT_STORY_RGB);
  }
}

function markPressed(target) {
  if (!(target instanceof Element)) {
    return () => {};
  }

  const pressedTarget = target.closest(".timeline-node, .back-chip") || target;
  pressedTarget.classList.add("is-pressing");
  return () => pressedTarget.classList.remove("is-pressing");
}

function roleNarrative(role) {
  const roleData = roleTaxonomy[role];
  return {
    kicker: "启卷观行",
    title: `折入${role}行`,
    subtitle: roleData.subtitle,
    accent: roleData.color
  };
}

function subroleNarrative(role, subrole) {
  return {
    kicker: "循脉细辨",
    title: `${subrole}细览`,
    subtitle: `沿着${role}行的唱念身段，再往这一支脉里收束。`,
    accent: roleTaxonomy[role].color
  };
}

function periodNarrativeCopy(index) {
  const period = periods[index];
  return {
    kicker: "移步换景",
    title: `转入${period}`,
    subtitle: periodNarratives[period],
    accent: "#bb8b2d"
  };
}

function periodRoleNarrative(role) {
  const period = periods[selected.periodIndex];
  return {
    kicker: "由时入行",
    title: `${period} · ${role}行`,
    subtitle: `从${period}的整体格局里，收束到${role}行内部的活跃分布。`,
    accent: roleTaxonomy[role].color
  };
}

function overviewNarrative() {
  return {
    kicker: "回到台前",
    title: "重回总览",
    subtitle: "诸行并陈，脉络再开，便于重新拣选下一处落点。",
    accent: "#8B4513"
  };
}

function transitionScreen(nextScreen, applySelection, target, narrative) {
  applySelection();
  selected.screen = "split";
  if (target) {
    const clearPressed = markPressed(target);
    window.setTimeout(() => clearPressed(), Math.min(180, SCREEN_FEEDBACK_MS));
  }
  renderAll();
}

function describeArc(inner, outer, startAngle, endAngle) {
  const p1 = polarToCartesian(outer, startAngle);
  const p2 = polarToCartesian(outer, endAngle);
  const p3 = polarToCartesian(inner, endAngle);
  const p4 = polarToCartesian(inner, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outer} ${outer} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${inner} ${inner} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    "Z"
  ].join(" ");
}

function textOnArcRadius(text, radius, angle, className, fill) {
  const point = polarToCartesian(radius, angle);
  const node = document.createElementNS("http://www.w3.org/2000/svg", "text");
  node.setAttribute("x", point.x);
  node.setAttribute("y", point.y);
  node.setAttribute("class", className);
  if (fill) node.setAttribute("fill", fill);
  node.textContent = text;
  return node;
}

function createPeriodArcLabel(period, radius, angle, index, isActivePeriod) {
  const pathId = `period-arc-${index}`;
  const arcSpan = period.length >= 7 ? 42 : period.length >= 5 ? 34 : 26;
  const upsideDown = angle > 90 && angle < 270;
  const startAngle = upsideDown ? angle + arcSpan / 2 : angle - arcSpan / 2;
  const endAngle = upsideDown ? angle - arcSpan / 2 : angle + arcSpan / 2;

  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("class", "period-arc-group");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("id", pathId);
  path.setAttribute("d", describeOpenArc(radius, startAngle, endAngle));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "none");
  path.setAttribute("class", "period-arc-guide");
  group.appendChild(path);

  const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
  text.setAttribute("class", `period-label${isActivePeriod ? " active-period-label" : ""}`);
  text.dataset.periodIndex = String(index);

  const textPath = document.createElementNS("http://www.w3.org/2000/svg", "textPath");
  textPath.setAttribute("href", `#${pathId}`);
  textPath.setAttribute("startOffset", "50%");
  textPath.setAttribute("text-anchor", "middle");
  textPath.textContent = period;
  text.appendChild(textPath);

  text.addEventListener("click", (event) => selectPeriod(index, event.currentTarget));
  group.appendChild(text);

  return group;
}

function appendPath({ d, fill, stroke = "rgba(255,255,255,.76)", className = "", role, subrole }) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", fill);
  path.setAttribute("stroke", stroke);
  path.setAttribute("stroke-width", "1.7");
  if (className) path.setAttribute("class", className);
  if (role) {
    path.dataset.role = role;
    if (subrole) path.dataset.subrole = subrole;
    path.addEventListener("click", (event) => {
      if (subrole) selectSubrole(role, subrole, event.currentTarget);
      else selectRole(role, event.currentTarget);
    });
  }
  svg.appendChild(path);
  return path;
}

function appendCircle({ cx, cy, r, className = "", fill, stroke, periodIndex }) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  node.setAttribute("cx", cx);
  node.setAttribute("cy", cy);
  node.setAttribute("r", r);
  if (className) node.setAttribute("class", className);
  if (fill) node.setAttribute("fill", fill);
  if (stroke) node.setAttribute("stroke", stroke);
  if (typeof periodIndex === "number") {
    node.dataset.periodIndex = String(periodIndex);
    node.addEventListener("click", (event) => selectPeriod(periodIndex, event.currentTarget));
  }
  svg.appendChild(node);
  return node;
}

function hexToRgb(hex) {
  if (hex.startsWith("rgb")) {
    const matches = hex.match(/\d+/g);
    if (matches && matches.length >= 3) {
      return {
        r: Number(matches[0]),
        g: Number(matches[1]),
        b: Number(matches[2])
      };
    }
  }

  const normalized = hex.replace("#", "");
  const full = normalized.length === 3
    ? normalized.split("").map((char) => char + char).join("")
    : normalized;
  const value = parseInt(full, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}

function mixColor(hex, amount, target = "#ffffff") {
  const source = hexToRgb(hex);
  const destination = hexToRgb(target);
  const blend = (start, end) => Math.round(start + (end - start) * amount);
  return `rgb(${blend(source.r, destination.r)}, ${blend(source.g, destination.g)}, ${blend(source.b, destination.b)})`;
}

function desaturateColor(hex, amount = 0.15) {
  const { r, g, b } = hexToRgb(hex);
  const gray = 0.299 * r + 0.587 * g + 0.114 * b;
  const d = (start) => Math.round(start + (gray - start) * amount);
  return `rgb(${d(r)}, ${d(g)}, ${d(b)})`;
}

function createMatrixScores(role, subrole) {
  return matrixColumns.reduce((acc, column) => {
    acc[column.key] = getFeatureTypeScore(role, subrole, column.key);
    return acc;
  }, {});
}

function buildMatrixRows(role) {
  const roleData = roleTaxonomy[role];
  const rows = [{
    name: role,
    role,
    type: "主行当",
    color: roleData.color,
    scores: createMatrixScores(role, null)
  }];

  Object.keys(roleData.subroles).forEach((subrole, index) => {
    rows.push({
      name: subrole,
      role,
      subrole,
      type: index < 3 ? "核心分支" : "细分分支",
      color: desaturateColor(mixColor(roleData.color, 0.12 + index * 0.06), 0.12),
      scores: createMatrixScores(role, subrole)
    });
  });

  return rows.slice(0, 6);
}

function createSvgNode(tagName, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tagName);
  Object.entries(attrs).forEach(([key, value]) => {
    node.setAttribute(key, String(value));
  });
  return node;
}

function buildChordFeatureNodes() {
  return matrixColumns.map((column, index) => ({
    ...column,
    weight: 0.7 + index * 0.08,
    color: ["#7b5a43", "#8e6846", "#a3784e", "#8e2a24", "#b68734", "#6c4a39"][index % 6]
  }));
}

function chordPoint(cx, cy, radius, degrees) {
  const radians = degrees * Math.PI / 180;
  return {
    x: cx + Math.cos(radians) * radius,
    y: cy + Math.sin(radians) * radius
  };
}

function getCurrentRoleData() {
  const roleData = roleTaxonomy[selected.role];
  const roleCharacters = getCharactersBySelection({
    role: selected.role,
    subrole: selected.subrole
  });
  if (!selected.subrole) {
    const roleFeatureCandidates = getFeatureCandidatesForSelection(selected.role)
      .map((item) => item.value);
    const leadSubroleFeatures = Object.entries(roleData.subroles)
      .slice(0, 4)
      .flatMap(([, subroleData]) => subroleData.features.slice(0, 4));
    return {
      name: selected.role,
      subtitle: roleData.subtitle,
      color: roleData.color,
      text: roleData.text,
      features: mergeFeatureWordSources(
        buildFeatureWordsFromCharacters(roleCharacters, roleData.features),
        roleData.features,
        leadSubroleFeatures,
        roleFeatureCandidates,
        [selected.role, "主行当", "角色谱系", "舞台程式", "表演重心", "身份线索", "性格线索"]
      ),
      trend: roleData.trend,
      patterns: roleData.patterns,
      trendValues: roleTrendData[selected.role]
    };
  }

  const subData = roleData.subroles[selected.subrole];
  const parentFeatureCandidates = getFeatureCandidatesForSelection(selected.role)
    .map((item) => item.value);
  const subroleFeatureCandidates = getFeatureCandidatesForSelection(selected.role, selected.subrole)
    .map((item) => item.value);
  return {
    name: selected.subrole,
    subtitle: `${selected.role} · ${subData.subtitle}`,
    color: roleData.color,
    text: subData.text,
    features: mergeFeatureWordSources(
      buildFeatureWordsFromCharacters(roleCharacters, subData.features),
      subData.features,
      roleData.features,
      subroleFeatureCandidates,
      parentFeatureCandidates,
      [selected.role, selected.subrole, "行当分支", "舞台程式", "角色气质", "表演线索"]
    ),
    trend: subData.trend,
    patterns: subData.patterns,
    trendValues: buildSubroleTrend(selected.role, selected.subrole)
  };
}

function buildSubroleTrend(role, subrole) {
  const base = roleTrendData[role];
  const names = Object.keys(roleTaxonomy[role].subroles);
  const index = names.indexOf(subrole);
  return base.map((value, i) => {
    const wave = Math.sin((i + 1) * (index + 1) * 0.65) * 7;
    const split = 0.48 + index * 0.07;
    return Math.max(4, Math.min(96, Math.round(value * split + wave + i * (0.6 + index * 0.08))));
  });
}

function buildInferenceSummary(data) {
  if (selected.subrole) {
    return `根据角色的身份线索、性格描写与唱念做打提示，当前未标注角色更可能归入${selected.role}行中的${selected.subrole}。`;
  }

  return `综合性别、年龄、身份和表演提示等特征，当前未标注角色优先推断为${selected.role}行。`;
}

function buildInferenceEvidenceScores() {
  const scores = createMatrixScores(selected.role, selected.subrole);
  return matrixColumns.map((column) => ({
    label: column.label,
    value: Math.round((scores[column.key] ?? 0) * 100)
  }));
}

function buildInferencePattern(data) {
  if (selected.subrole) {
    return data.patterns[0];
  }

  return data.patterns.join("；");
}

function buildRoleCardsForRole(role) {
  const realCharacters = getCharactersBySelection({
    role,
    subrole: selected.subrole
  })
    .sort((a, b) => Number(isLinkedPlayCharacter(b)) - Number(isLinkedPlayCharacter(a)))
    .slice(0, 10);

  if (realCharacters.length > 0) {
    return realCharacters.map((character, index) => ({
      title: character.name,
      subtitle: `${displayTitle(character.scriptId, character.scriptTitle)} · ${character.subrole || character.role}`,
      description: character.identity,
      badges: [],
      accent: mixColor(roleTaxonomy[role].color, 0.1 + index * 0.04, "#fff8ec"),
      confidence: getCharacterClassificationConfidence(character, {
        role,
        subrole: selected.subrole
      }),
      classificationBasis: buildReadableClassificationBasis(character, {
        role,
        subrole: selected.subrole
      })
    }));
  }

  const roleData = roleTaxonomy[role];
  return Object.entries(roleData.subroles).slice(0, 8).map(([name, item], index) => ({
    title: name,
    subtitle: item.subtitle,
    description: item.text,
    badges: item.features.slice(0, 3),
    accent: mixColor(roleData.color, 0.12 + index * 0.08)
  }));
}

function buildRoleCardsForPeriod(data, focusRole) {
  const realCharacters = getCharactersBySelection({
    role: focusRole,
    period: data.label
  })
    .sort((a, b) => Number(isLinkedPlayCharacter(b)) - Number(isLinkedPlayCharacter(a)))
    .slice(0, 12);

  if (realCharacters.length > 0) {
    return realCharacters.map((character, index) => ({
      title: character.name,
      subtitle: `${displayTitle(character.scriptId, character.scriptTitle)} · ${character.subrole || character.role}`,
      description: character.identity,
      badges: [],
      accent: mixColor(roleTaxonomy[character.role]?.color ?? "#bb8b2d", 0.08 + index * 0.04, "#fff8ec"),
      confidence: getCharacterClassificationConfidence(character, {
        role: focusRole || character.role
      }),
      classificationBasis: buildReadableClassificationBasis(character, {
        role: focusRole || character.role
      })
    }));
  }

  const source = focusRole
    ? data.subroles.filter((item) => item.role === focusRole)
    : data.roles;

  return [...source]
    .sort((a, b) => (b.share ?? b.percent) - (a.share ?? a.percent))
    .slice(0, 8)
    .map((item, index) => ({
      title: item.name,
      subtitle: focusRole ? `${focusRole}行细分角色` : `${data.label}时期高频角色`,
      description: focusRole
        ? `当前时期中，该细分支约占${(item.share ?? item.percent).toFixed(1)}%，是${focusRole}行内的重要构成。`
        : `当前时期中，该主行当约占${(item.share ?? item.percent).toFixed(1)}%，处于相对活跃位置。`,
      badges: focusRole
        ? [focusRole, `${(item.share ?? item.percent).toFixed(1)}%`, "时期高频"]
        : [data.label, `${item.percent.toFixed(1)}%`, "主行当"],
      accent: item.color || mixColor(roleTaxonomy[item.name]?.color ?? "#bb8b2d", 0.2 + index * 0.06)
    }));
}

function renderRoleCards(cards, heading) {
  roleCardHeading.textContent = heading;
  roleCardGrid.replaceChildren();

  cards.forEach((card) => {
    const article = document.createElement("article");
    article.className = "role-card";

    const head = document.createElement("div");
    head.className = "role-card-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "role-card-title-wrap";

    const title = document.createElement("strong");
    title.className = "role-card-title";
    title.textContent = card.title;

    const subtitle = document.createElement("span");
    subtitle.className = "role-card-subtitle";
    subtitle.textContent = card.subtitle;

    const body = document.createElement("p");
    body.className = "role-card-copy";
    body.textContent = card.description;

    const badges = document.createElement("div");
    badges.className = "role-card-badges";
    card.badges.forEach((badge) => {
      const chip = document.createElement("span");
      chip.className = "role-card-badge";
      chip.style.setProperty("--badge-accent", card.accent);
      chip.textContent = badge;
      badges.appendChild(chip);
    });

    const confidenceValue = Number(card.confidence);
    const normalizedConfidence = Number.isFinite(confidenceValue)
      ? Math.max(0, Math.min(100, Math.round(confidenceValue <= 1 ? confidenceValue * 100 : confidenceValue)))
      : null;

    titleWrap.append(title, subtitle);
    head.appendChild(titleWrap);
    article.append(head, body);
    if (card.badges.length) {
      article.appendChild(badges);
    }

    if (Array.isArray(card.classificationBasis) && card.classificationBasis.length) {
      const basisBlock = document.createElement("div");
      basisBlock.className = "role-card-basis";

      const basisLabel = document.createElement("span");
      basisLabel.className = "role-card-basis-label";
      basisLabel.textContent = "归类依据";
      basisBlock.appendChild(basisLabel);

      const basisWrap = document.createElement("div");
      basisWrap.className = "role-card-basis-tags";

      card.classificationBasis.forEach((item) => {
        const chip = document.createElement("span");
        chip.className = "role-card-basis-chip";
        chip.textContent = item;
        basisWrap.appendChild(chip);
      });

      basisBlock.appendChild(basisWrap);
      article.appendChild(basisBlock);
    }

    if (normalizedConfidence !== null) {
      const confidenceBar = document.createElement("div");
      confidenceBar.className = "role-card-confidence";
      confidenceBar.setAttribute("aria-label", `${card.title}归类置信度 ${normalizedConfidence}%`);
      confidenceBar.title = `${card.title}归类置信度 ${normalizedConfidence}%`;

      const confidenceTrack = document.createElement("span");
      confidenceTrack.className = "role-card-confidence-track";

      const confidenceFill = document.createElement("span");
      confidenceFill.className = "role-card-confidence-fill";
      confidenceFill.style.width = `${normalizedConfidence}%`;
      confidenceFill.style.background = `linear-gradient(90deg, ${mixColor(card.accent, 0.16, "#fff5df")} 0%, ${card.accent} 100%)`;

      confidenceTrack.appendChild(confidenceFill);
      confidenceBar.appendChild(confidenceTrack);
      article.appendChild(confidenceBar);

      const confidenceLabel = document.createElement("span");
      confidenceLabel.className = "role-card-confidence-label";
      confidenceLabel.textContent = `归类置信度 ${normalizedConfidence}%`;
      article.appendChild(confidenceLabel);
    }

    roleCardGrid.appendChild(article);
  });
}

function buildEraDistribution(periodIndex) {
  const periodKey = periods[periodIndex];
  const runtimePeriodStats = mergedPeriodStats?.[periodKey];
  if (runtimePeriodStats?.roles && runtimePeriodStats?.subroles) {
    const roles = Object.keys(roleTaxonomy).map((role) => {
      const value = Number(runtimePeriodStats.roles?.[role]?.count ?? 0);
      return {
        name: role,
        value,
        color: roleTaxonomy[role].color
      };
    });

    const total = roles.reduce((sum, item) => sum + item.value, 0) || 1;
    roles.forEach((item) => {
      item.percent = item.value / total * 100;
    });

    const subroles = [];
    roles.forEach((roleItem) => {
      const names = Object.keys(roleTaxonomy[roleItem.name].subroles);
      names.forEach((name, index) => {
        const value = Number(runtimePeriodStats.subroles?.[roleItem.name]?.[name]?.count ?? 0);
        subroles.push({
          name,
          role: roleItem.name,
          value,
          percent: value / total * 100,
          color: desaturateColor(mixColor(roleItem.color, 0.18 + (index / Math.max(1, names.length)) * 0.52, "#fff6e6"), 0.12)
        });
      });
    });

    const sortedRoles = [...roles].sort((a, b) => b.percent - a.percent);
    const sortedSubroles = [...subroles].sort((a, b) => b.percent - a.percent);
    const dominantRole = sortedRoles[0];
    const secondRole = sortedRoles[1] ?? sortedRoles[0];
    const leadSubroles = sortedSubroles.slice(0, 3).map((item) => item.name).join("、");
    const subtitle = `${periodKey}行当分布`;
    const description = `${periodNarratives[periodKey]} 这一时期以${dominantRole.name}行为主轴，${secondRole.name}行紧随其后，细分层面则以${leadSubroles || "暂无数据"}更为突出。`;
    const patterns = [
      `${dominantRole.name}行约占${dominantRole.percent.toFixed(1)}%，说明该时期的舞台重心更多围绕${roleTaxonomy[dominantRole.name].subtitle}展开。`,
      sortedSubroles.length >= 3
        ? `${sortedSubroles[0].name}、${sortedSubroles[1].name}和${sortedSubroles[2].name}是最活跃的细分行当，体现出该时期更偏好的表演类型和人物气质。`
        : "该时期细分行当数据量有限。"
    ];
    const note = "该时期的饼图与细分分布均来自真实统计数据。";
    const tags = [
      `${dominantRole.name} ${dominantRole.percent.toFixed(1)}%`,
      `${secondRole.name} ${secondRole.percent.toFixed(1)}%`,
      ...sortedSubroles.slice(0, 4).map((item) => `${item.name} ${item.percent.toFixed(1)}%`)
    ];

    return {
      label: periodKey,
      subtitle,
      description,
      patterns,
      note,
      dominantRole,
      roles,
      subroles,
      tags
    };
  }

  const roles = Object.keys(roleTaxonomy).map((role) => {
    const value = roleTrendData[role][periodIndex];
    return {
      name: role,
      value,
      color: roleTaxonomy[role].color
    };
  });

  const total = roles.reduce((sum, item) => sum + item.value, 0);
  roles.forEach((item) => {
    item.percent = item.value / total * 100;
  });

  const subroles = [];
  roles.forEach((roleItem) => {
    const names = Object.keys(roleTaxonomy[roleItem.name].subroles);
    const weights = names.map((name, index) => {
      const base = 1.08 + (names.length - index) * 0.12;
      const wave = Math.sin((periodIndex + 1) * (index + 1) * 0.58 + roleItem.name.charCodeAt(0)) * 0.22;
      const growth = (periodIndex / (periods.length - 1)) * (index % 2 === 0 ? 0.28 : 0.16);
      return Math.max(0.42, base + wave + growth);
    });
    const weightTotal = weights.reduce((sum, value) => sum + value, 0);

    names.forEach((name, index) => {
      const value = roleItem.value * weights[index] / weightTotal;
      subroles.push({
        name,
        role: roleItem.name,
        value,
        percent: value / total * 100,
        color: desaturateColor(mixColor(roleItem.color, 0.18 + (index / names.length) * 0.52, "#fff6e6"), 0.12)
      });
    });
  });

  const sortedRoles = [...roles].sort((a, b) => b.percent - a.percent);
  const sortedSubroles = [...subroles].sort((a, b) => b.percent - a.percent);
  const dominantRole = sortedRoles[0];
  const secondRole = sortedRoles[1];
  const leadSubroles = sortedSubroles.slice(0, 3).map((item) => item.name).join("、");
  const subtitle = `${periods[periodIndex]}行当分布`;
  const description = `${periodNarratives[periods[periodIndex]]} 这一时期以${dominantRole.name}行为主轴，${secondRole.name}行紧随其后，细分层面则以${leadSubroles}更为突出。`;
  const patterns = [
    `${dominantRole.name}行约占${dominantRole.percent.toFixed(1)}%，说明该时期的舞台重心更多围绕${roleTaxonomy[dominantRole.name].subtitle}展开。`,
    `${sortedSubroles[0].name}、${sortedSubroles[1].name}和${sortedSubroles[2].name}是最活跃的细分行当，体现出该时期更偏好的表演类型和人物气质。`
  ];
  const note = "该时期的饼图以 4 类主行当为主层、全部细分行当为细分层。";
  const tags = [
    `${dominantRole.name} ${dominantRole.percent.toFixed(1)}%`,
    `${secondRole.name} ${secondRole.percent.toFixed(1)}%`,
    ...sortedSubroles.slice(0, 4).map((item) => `${item.name} ${item.percent.toFixed(1)}%`)
  ];

  return {
    label: periods[periodIndex],
    subtitle,
    description,
    patterns,
    note,
    dominantRole,
    roles,
    subroles,
    tags
  };
}

function getEraData(index) {
  return eraDistributionCache[index];
}

function hydrateDataFromJson(data) {
  if (!data) return;
  runtimeData = data;
  mergedPeriodStats = null;
  classificationModelCache.clear();

  if (Array.isArray(data.scripts) && data.scripts.length) {
    scriptCharacterLibrary = data.scripts.map((script) => ({
      id: script.script_id,
      title: script.title,
      period: getMergedPeriodLabel(script.period),
      characters: (script.characters ?? []).map((character) => ({
        name: character.name,
        role: character.role,
        subrole: character.subrole,
        identity: character.identity,
        age: character.age,
        gender: character.gender,
        traits: character.traits ?? [],
        actions: character.actions ?? [],
        performance_tags: character.performance_tags ?? [],
        confidence: character.confidence,
        is_inferred: character.is_inferred
      }))
    }));
  }

  if (data.period_stats) {
    mergedPeriodStats = mergePeriodStats(data.period_stats);
    roleTrendData = Object.fromEntries(
      Object.keys(roleTaxonomy).map((role) => [
        role,
        periods.map((period) => {
          const periodRoles = mergedPeriodStats?.[period]?.roles;
          const total = Object.values(periodRoles ?? {}).reduce((sum, item) => sum + Number(item?.count ?? 0), 0);
          const current = Number(periodRoles?.[role]?.count ?? 0);
          return total > 0 ? current / total * 100 : 0;
        })
      ])
    );
  }

  eraDistributionCache = periods.map((_, index) => buildEraDistribution(index));
}

function setConfidence(value) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  confidenceValue.textContent = `${clamped}%`;
  confidenceFill.style.width = `${clamped}%`;
}

function setConfidencePanelVisible(visible, title = "特征支持度") {
  if (!confidencePanel) return;
  confidencePanel.hidden = !visible;
  confidencePanel.setAttribute("aria-hidden", visible ? "false" : "true");
  confidencePanel.setAttribute("aria-label", title);
  if (confidenceTitle) {
    confidenceTitle.textContent = title;
  }
}

function getRoleConfidence(role, subrole) {
  return getFeatureSupportScore(role, subrole);
}

function renderChart() {
  if (selected.view === "matrix") {
    renderMatrixView();
    return;
  }

  svg.replaceChildren();
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `
    <radialGradient id="centerGlow">
      <stop offset="0%" stop-color="#fffaf0"/>
      <stop offset="100%" stop-color="#efd39a"/>
    </radialGradient>
  `;
  svg.appendChild(defs);

  const eraRole = selected.mode === "period" ? getEraData(selected.periodIndex).dominantRole.name : selected.role;
  const eraSubrole = selected.mode === "role" ? selected.subrole : null;

  const outerCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  outerCircle.setAttribute("r", "286");
  outerCircle.setAttribute("fill", "none");
  outerCircle.setAttribute("stroke", "#8B4513");
  outerCircle.setAttribute("stroke-width", "1.1");
  outerCircle.setAttribute("opacity", ".72");
  svg.appendChild(outerCircle);

  periods.forEach((period, index) => {
    const angle = index * 360 / periods.length;
    const pOuter = polarToCartesian(292, angle);
    const pInner = polarToCartesian(282, angle);
    const isActivePeriod = selected.mode === "period" && selected.periodIndex === index;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", pInner.x);
    line.setAttribute("y1", pInner.y);
    line.setAttribute("x2", pOuter.x);
    line.setAttribute("y2", pOuter.y);
    line.setAttribute("class", `period-line${isActivePeriod ? " active-period-line" : ""}`);
    svg.appendChild(line);

    appendCircle({
      cx: pOuter.x,
      cy: pOuter.y,
      r: isActivePeriod ? 6.2 : 4.2,
      className: `period-dot${isActivePeriod ? " active-period-dot" : ""}`,
      fill: isActivePeriod ? "#8B4513" : "#CD853F",
      periodIndex: index
    });

    svg.appendChild(createPeriodArcLabel(period, 308, angle, index, isActivePeriod));
  });

  const outerCircleOverlay = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  outerCircleOverlay.setAttribute("r", "286");
  outerCircleOverlay.setAttribute("fill", "none");
  outerCircleOverlay.setAttribute("stroke", "#8B4513");
  outerCircleOverlay.setAttribute("stroke-width", "1.1");
  outerCircleOverlay.setAttribute("opacity", ".72");
  outerCircleOverlay.setAttribute("pointer-events", "none");
  svg.appendChild(outerCircleOverlay);

  const roleNames = Object.keys(roleTaxonomy);
  const gap = 8;
  const segmentSize = (360 - roleNames.length * gap) / roleNames.length;
  roleNames.forEach((role, i) => {
    const start = -45 + i * (segmentSize + gap);
    const end = start + segmentSize;
    const mid = (start + end) / 2;
    const data = roleTaxonomy[role];
    const roleActive = role === eraRole;
    const coreFill = roleActive ? mixColor(desaturateColor(data.color, 0.12), 0.74) : "rgba(238, 224, 196, .72)";
    const subFill = roleActive ? mixColor(desaturateColor(data.color, 0.12), 0.48) : "rgba(228, 213, 183, .58)";
    const outerFill = roleActive ? mixColor(desaturateColor(data.color, 0.12), 0.22) : "rgba(217, 199, 169, .46)";

    appendPath({
      d: describeArc(76, 166, start, end),
      fill: coreFill,
      className: "role-core",
      role
    });

    const roleText = textOnArcRadius(role, roleWordRadius[role] ?? 116, mid, "role-word", desaturateColor(data.color, 0.12));
    roleText.setAttribute("font-size", roleActive ? "50" : "42");
    svg.appendChild(roleText);

    const subroles = Object.keys(data.subroles);
    const subStep = (end - start) / subroles.length;
    subroles.forEach((subrole, j) => {
      const s = start + j * subStep + 0.45;
      const e = start + (j + 1) * subStep - 0.45;
      const subActive = role === eraRole && subrole === eraSubrole;
      appendPath({
        d: describeArc(166, 218, s, e),
        fill: roleActive ? (subActive ? mixColor(data.color, 0.38) : subFill) : "rgba(232, 218, 186, .48)",
        className: `ring-segment${subActive ? " selected-segment" : ""}`,
        role,
        subrole
      });
      svg.appendChild(textOnArcRadius(subrole, 192, (s + e) / 2, "sector-label"));
    });

    const features = data.features.slice(0, 10);
    const featureStep = (end - start) / features.length;
    features.forEach((feature, j) => {
      const s = start + j * featureStep + 0.35;
      const e = start + (j + 1) * featureStep - 0.35;
      appendPath({
        d: describeArc(218, 276, s, e),
        fill: roleActive ? outerFill : "rgba(220, 205, 172, .38)",
        className: "ring-segment",
        role
      });
      svg.appendChild(textOnArcRadius(feature, 247, (s + e) / 2, "outer-label"));
    });
  });

  const centerOuter = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  centerOuter.setAttribute("r", "68");
  centerOuter.setAttribute("fill", "url(#centerGlow)");
  centerOuter.setAttribute("stroke", "#d2a24b");
  centerOuter.setAttribute("stroke-width", "3.2");
  svg.appendChild(centerOuter);

  const centerInner = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  centerInner.setAttribute("r", "59");
  centerInner.setAttribute("fill", "none");
  centerInner.setAttribute("stroke", "#9c2222");
  centerInner.setAttribute("stroke-width", "1");
  centerInner.setAttribute("opacity", ".42");
  svg.appendChild(centerInner);

  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("class", "center-title");
  title.innerHTML = `<tspan x="0" y="-13">观</tspan><tspan x="0" y="27">象</tspan>`;
  svg.appendChild(title);
}

function renderMatrixView() {
  svg.replaceChildren();
  matrixView.replaceChildren();
  chartWrap.classList.add("matrix-active");
  chartHint.textContent = selected.mode === "period"
    ? "当前按时期观察，弦图会突出这一时期最稳定的特征-行当连接。"
    : "切换到弦图后，可直观看到哪些特征把角色拉向某类行当。";

  const focusRole = selected.mode === "period"
    ? (selected.periodRoleFocus || getEraData(selected.periodIndex).dominantRole.name)
    : selected.role;
  const matrixRows = buildMatrixRows(focusRole);
  const featureNodes = buildChordFeatureNodes();
  const roleData = getCurrentRoleData();
  const frame = document.createElement("div");
  frame.className = "matrix-frame chord-frame";

  const head = document.createElement("div");
  head.className = "matrix-head";
  head.innerHTML = `
    <div class="matrix-title">
      <strong>${focusRole}行特征关系弦图</strong>
      <span>左侧是推断特征，右侧是当前行当家族角色，中间弦线表示映射强度。</span>
    </div>
    <span class="matrix-badge">${selected.mode === "period" ? periods[selected.periodIndex] : roleData.name}</span>
  `;
  frame.appendChild(head);

  const scene = document.createElement("div");
  scene.className = "chord-scene";
  const svgNode = createSvgNode("svg", {
    class: "chord-svg",
    viewBox: "0 0 420 290",
    "aria-label": `${focusRole}行角色特征与细分行当关系弦图`
  });

  const leftCenter = { x: 118, y: 146 };
  const rightCenter = { x: 302, y: 146 };
  const radius = 86;
  const leftAngles = featureNodes.map((_, index) => 128 + index * 20);
  const rightAngles = matrixRows.map((_, index) => -58 + index * 23);

  svgNode.appendChild(createSvgNode("path", {
    d: `M ${leftCenter.x} ${leftCenter.y - radius} A ${radius} ${radius} 0 0 0 ${leftCenter.x} ${leftCenter.y + radius}`,
    class: "chord-guide"
  }));
  svgNode.appendChild(createSvgNode("path", {
    d: `M ${rightCenter.x} ${rightCenter.y - radius} A ${radius} ${radius} 0 0 1 ${rightCenter.x} ${rightCenter.y + radius}`,
    class: "chord-guide"
  }));

  const links = [];
  matrixRows.forEach((row, roleIndex) => {
    featureNodes.forEach((feature, featureIndex) => {
      const score = row.scores[feature.key];
      if (score < 0.36) return;
      links.push({
        row,
        feature,
        score,
        featureIndex,
        roleIndex,
        active: selected.mode === "role"
          ? row.role === selected.role && (row.subrole ?? null) === selected.subrole
          : row.role === focusRole
      });
    });
  });

  links.sort((a, b) => a.score - b.score).forEach((link) => {
    const start = chordPoint(leftCenter.x, leftCenter.y, radius, leftAngles[link.featureIndex]);
    const end = chordPoint(rightCenter.x, rightCenter.y, radius, rightAngles[link.roleIndex]);
    const controlA = { x: 184, y: start.y + (link.featureIndex - 2.5) * 8 };
    const controlB = { x: 236, y: end.y + (link.roleIndex - 2.5) * 8 };
    const path = createSvgNode("path", {
      d: `M ${start.x} ${start.y} C ${controlA.x} ${controlA.y}, ${controlB.x} ${controlB.y}, ${end.x} ${end.y}`,
      class: `chord-link${link.active ? " is-active" : ""}`,
      stroke: desaturateColor(mixColor(link.row.color, 0.18, "#f7e6c9"), 0.12),
      "stroke-width": (2 + link.score * 8).toFixed(2),
      "stroke-opacity": link.active ? Math.min(0.96, 0.36 + link.score * 0.72) : Math.min(0.58, 0.2 + link.score * 0.35)
    });
    svgNode.appendChild(path);
  });

  featureNodes.forEach((feature, index) => {
    const point = chordPoint(leftCenter.x, leftCenter.y, radius, leftAngles[index]);
    const textPoint = chordPoint(leftCenter.x, leftCenter.y, radius + 30, leftAngles[index]);
    svgNode.appendChild(createSvgNode("circle", {
      cx: point.x,
      cy: point.y,
      r: 5.5,
      class: "chord-node-dot",
      fill: feature.color
    }));
    const text = createSvgNode("text", {
      x: textPoint.x,
      y: textPoint.y,
      class: "chord-label feature-label",
      "text-anchor": "end"
    });
    text.textContent = feature.label;
    svgNode.appendChild(text);
  });

  matrixRows.forEach((row, index) => {
    const point = chordPoint(rightCenter.x, rightCenter.y, radius, rightAngles[index]);
    const textPoint = chordPoint(rightCenter.x, rightCenter.y, radius + 30, rightAngles[index]);
    const active = selected.mode === "role"
      ? row.role === selected.role && (row.subrole ?? null) === selected.subrole
      : row.role === focusRole;

    const nodeGroup = createSvgNode("g", {
      class: `chord-role-node${active ? " is-active" : ""}`,
      tabindex: "0"
    });
    const hit = createSvgNode("circle", {
      cx: point.x,
      cy: point.y,
      r: active ? 8.2 : 6.6,
      fill: row.color,
      stroke: active ? "#fff7e8" : "rgba(255,247,232,0.72)",
      "stroke-width": active ? "2.2" : "1.4"
    });
    nodeGroup.appendChild(hit);
    nodeGroup.addEventListener("click", () => {
      selected.mode = "role";
      selected.role = row.role;
      selected.subrole = row.subrole ?? null;
      renderAll();
    });

    const label = createSvgNode("text", {
      x: textPoint.x,
      y: textPoint.y,
      class: "chord-label role-label",
      "text-anchor": "start"
    });
    label.textContent = row.name;
    nodeGroup.appendChild(label);
    svgNode.appendChild(nodeGroup);
  });

  const centerTag = createSvgNode("g", { class: "chord-center-tag" });
  centerTag.appendChild(createSvgNode("circle", {
    cx: 210,
    cy: 146,
    r: 34,
    fill: "rgba(255,249,236,0.94)",
    stroke: "rgba(182,135,52,0.55)",
    "stroke-width": "1.4"
  }));
  const centerText = createSvgNode("text", {
    x: 210,
    y: 141,
    class: "chord-center-text"
  });
  centerText.textContent = focusRole;
  centerTag.appendChild(centerText);
  const centerSub = createSvgNode("text", {
    x: 210,
    y: 157,
    class: "chord-center-sub"
  });
  centerSub.textContent = "特征映射";
  centerTag.appendChild(centerSub);
  svgNode.appendChild(centerTag);

  scene.appendChild(svgNode);
  frame.appendChild(scene);

  const summary = document.createElement("div");
  summary.className = "matrix-summary";
  summary.innerHTML = `
    <p>${selected.mode === "period"
      ? `${periodNarratives[periods[selected.periodIndex]]} 这张弦图把该时期最稳定的“特征 → 行当”拉线压进同一视图里，更适合讲结构漂移。`
      : `${roleData.name}不再以表格比较，而是通过弦线强度展示“哪些特征共同把角色拉向当前行当家族”。`}</p>
    <div class="matrix-legend">
      <span>弱连接</span>
      <i class="matrix-legend-bar"></i>
      <span>强连接</span>
    </div>
  `;
  frame.appendChild(summary);
  matrixView.appendChild(frame);
}

function renderPanel() {
  if (selected.mode === "period") {
    renderPeriodPanel();
    return;
  }
  renderRolePanel();
}

function renderRolePanel() {
  const roleData = roleTaxonomy[selected.role];
  const data = getCurrentRoleData();
  const roleCountSeries = buildRoleCountSeries();
  const focusedSubroleSeries = selected.subrole ? buildFocusedSubroleCountSeries(selected.role) : null;
  selectedName.textContent = data.name;
  selectedSubtitle.textContent = selected.subrole
    ? `推断归属：${selected.role} · ${selected.subrole}`
    : `推断归属：${data.subtitle}`;
  selectedDot.style.background = data.color;
  selectedDot.style.boxShadow = `0 0 0 4px ${data.color}22`;
  setConfidencePanelVisible(true, "特征支持度");
  setConfidence(getRoleConfidence(selected.role, selected.subrole));
  patternText.textContent = "";
  trendNote.textContent = "";
  chartHeading.textContent = "梨园流变";
  if (trendEChart) trendEChart.setAttribute("aria-label", selected.subrole ? "细分行当折线趋势图" : "四大行当河流趋势图");

  featureBlock.classList.remove("is-hidden");
  trendBlock.insertBefore(pieToolbar, chartLegendRow);
  pieToolbar.classList.remove("visible");
  pieToolbar.replaceChildren();
  chartLegendRow.classList.remove("is-period");
  chartLegendRow.classList.add("is-trend");
  trendBlock.insertBefore(distributionLegend, trendNote);
  distributionLegend.classList.remove("is-top");
  distributionLegend.classList.remove("visible");
  distributionLegend.replaceChildren();
  renderFeatureCloud(data.features, data.color);

  subroleList.replaceChildren();
  Object.keys(roleData.subroles).forEach((subrole) => {
    const item = document.createElement("li");
    item.textContent = subrole;
    item.style.setProperty("--chip-color", roleData.color);
    if (selected.subrole === subrole) item.classList.add("active");
    item.addEventListener("click", () => selectSubrole(selected.role, subrole));
    subroleList.appendChild(item);
  });

  renderRoleCards(
    buildRoleCardsForRole(selected.role),
    `${selected.role}行谱影`
  );
  if (selected.subrole) {
    drawSubroleLineChart(
      focusedSubroleSeries,
      {
        highlightedName: selected.subrole
      }
    );
    renderDistributionLegend(
      focusedSubroleSeries.map((item) => ({ name: item.name, color: item.color })),
      {
        highlightedName: selected.subrole,
        clickable: true,
        onClick: (name) => selectSubrole(selected.role, name),
        roleLevel: false
      }
    );
  } else {
    drawRiverChart(
      roleCountSeries,
      {
        highlightedName: selected.role
      }
    );
    renderDistributionLegend(
      roleCountSeries.map((item) => ({ name: item.name, color: item.color })),
      {
        highlightedName: selected.role,
        clickable: true,
        onClick: (name) => selectRole(name),
        roleLevel: true
      }
    );
  }
}

function renderPeriodPanel() {
  const data = getEraData(selected.periodIndex);
  const focusRole = selected.periodRoleFocus;
  const focusRoleData = focusRole ? roleTaxonomy[focusRole] : null;
  const featureSource = focusRole
    ? buildPeriodRoleFeatures(data, focusRole)
    : buildPeriodFeatures(data);
  const title = currentLinkedPlay?.playTitle;
  selectedName.textContent = title ? displayTitle(currentLinkedPlay.script?.id, title) : data.label;
  selectedSubtitle.textContent = currentLinkedPlay?.playTitle
    ? `所属时期：${data.label} · ${data.subtitle}`
    : data.subtitle;
  selectedDot.style.background = focusRoleData ? focusRoleData.color : data.dominantRole.color;
  selectedDot.style.boxShadow = `0 0 0 4px ${(focusRoleData ? focusRoleData.color : data.dominantRole.color)}22`;
  setConfidencePanelVisible(false);
  patternText.textContent = "";
  trendNote.textContent = "";
  chartHeading.textContent = focusRole ? `${data.label}${focusRole}谱系` : `${data.label}行当格局`;
  if (trendEChart) trendEChart.setAttribute("aria-label", focusRole ? `${data.label}${focusRole}行细分横向条形图` : `${data.label}四大行当横向条形图`);

  renderFeatureCloud(featureSource.words, featureSource.color, title || data.label);

  subroleList.replaceChildren();
  data.roles.forEach((roleItem, index) => {
    const item = document.createElement("li");
    item.textContent = `${roleItem.name} ${roleItem.percent.toFixed(1)}%`;
    item.style.setProperty("--chip-color", roleItem.color);
    if (selected.periodRoleFocus === roleItem.name) {
      item.classList.add("active");
    }
    item.addEventListener("click", () => {
      if (selected.periodRoleFocus === roleItem.name) {
        clearPeriodRoleFocus();
        return;
      }
      selectPeriodRole(roleItem.name);
    });
    subroleList.appendChild(item);
  });

  renderRoleCards(
    buildRoleCardsForPeriod(data, focusRole),
    focusRole ? `${data.label}${focusRole}谱影` : `${data.label}人物谱影`
  );

  distributionLegend.classList.remove("visible");
  distributionLegend.replaceChildren();
  chartLegendRow.classList.remove("is-trend");
  chartLegendRow.classList.add("is-period");
  trendBlock.insertBefore(distributionLegend, trendNote);
  distributionLegend.classList.remove("is-top");
  pieToolbar.classList.remove("visible");
  pieToolbar.replaceChildren();
  if (focusRole) {
    const subroleItems = buildPeriodSubroleBarItems(selected.periodIndex, focusRole);
    drawHorizontalBarChart(
      subroleItems,
      {}
    );
    renderDistributionLegend(
      subroleItems.map((item) => ({ name: item.name, color: item.color })),
      {
        roleLevel: false
      }
    );
  } else {
    const roleItems = buildPeriodRoleBarItems(selected.periodIndex);
    drawHorizontalBarChart(
      roleItems,
      {}
    );
    renderDistributionLegend(
      roleItems.map((item) => ({ name: item.name, color: item.color })),
      {
        clickable: true,
        onClick: (name) => selectPeriodRole(name),
        roleLevel: true
      }
    );
  }
}

function buildPeriodFeatures(data) {
  const periodCharacters = getCharactersBySelection({ period: data.label });
  const leadSubroles = [...data.subroles]
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 6)
    .map((item) => item.name);
  const roleKeywords = [
    roleTaxonomy[data.dominantRole.name].features[0],
    roleTaxonomy[data.roles[1].name].features[0],
    roleTaxonomy[data.dominantRole.name].features[1],
    roleTaxonomy[data.roles[1].name].features[1]
  ].filter(Boolean);

  return {
    color: data.dominantRole.color,
    words: buildFeatureWordsFromCharacters(periodCharacters, [
      data.label,
      data.dominantRole.name,
      data.roles[1].name,
      ...leadSubroles,
      ...roleKeywords,
      "时期分布",
      "角色演变",
      "舞台重心",
      "结构迁移"
    ])
  };
}

function buildPeriodRoleFeatures(data, focusRole) {
  const roleData = roleTaxonomy[focusRole];
  const periodRoleCharacters = getCharactersBySelection({
    role: focusRole,
    period: data.label
  });
  const leadSubroles = data.subroles
    .filter((item) => item.role === focusRole)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 6)
    .map((item) => item.name);

  return {
    color: roleData.color,
    words: buildFeatureWordsFromCharacters(periodRoleCharacters, [
      data.label,
      focusRole,
      ...leadSubroles,
      ...roleData.features.slice(0, 6),
      "时期焦点",
      "内部结构",
      "角色聚类",
      "舞台语义"
    ])
  };
}

function renderFeatureCloud(features, color, focusLabel = selectedName.textContent.trim()) {
  featureCloud.replaceChildren();
  const mutedColor = desaturateColor(color, 0.12);
  const palette = [
    mutedColor,
    desaturateColor(mixColor(color, 0.12, "#6f4320"), 0.12),
    desaturateColor(mixColor(color, 0.24, "#8a5a2b"), 0.12),
    desaturateColor(mixColor(color, 0.18, "#b67a34"), 0.12),
    desaturateColor(mixColor(color, 0.1, "#4f2d12"), 0.12)
  ];
  const normalizedFeatures = [...features].filter(Boolean);
  const orderedFeatures = focusLabel
    ? [
        ...normalizedFeatures.filter((feature) => feature === focusLabel),
        ...normalizedFeatures.filter((feature) => feature !== focusLabel)
      ]
    : normalizedFeatures;
  const displayFeatures = orderedFeatures.slice(0, 72);
  const maxFontSize = displayFeatures.length > 52 ? 18 : displayFeatures.length > 40 ? 19 : displayFeatures.length > 32 ? 20 : displayFeatures.length > 22 ? 21 : 22;
  const minFontSize = displayFeatures.length > 52 ? 8.5 : 9;
  const sizeRange = Math.max(1, displayFeatures.length - 1);

  displayFeatures.forEach((feature, index) => {
    const word = document.createElement("span");
    word.className = "feature-word";
    word.textContent = feature;
    const progress = index / sizeRange;
    const fontSize = maxFontSize - (maxFontSize - minFontSize) * progress;
    word.style.fontSize = `${fontSize.toFixed(2)}px`;
    word.style.color = index < 12 ? palette[index % 3] : palette[index % palette.length];
    word.style.opacity = `${Math.max(0.56, 1 - index * 0.013)}`;
    word.style.setProperty("--rotate", `${index === 0 ? 0 : [-8, -3, 0, 4, 7][index % 5]}deg`);
    word.style.fontWeight = index < 2 ? "800" : index < 8 ? "700" : index < 18 ? "600" : "500";
    if (index < 4) {
      word.style.letterSpacing = "0.02em";
    }
    word.style.order = `${index}`;
    featureCloud.appendChild(word);
  });
}

function showChartTooltip(clientX, clientY, html) {
  if (!chartTooltip) return;
  const rowRect = chartLegendRow.getBoundingClientRect();
  chartTooltip.innerHTML = html;
  chartTooltip.classList.add("visible");
  const tooltipRect = chartTooltip.getBoundingClientRect();
  const left = Math.min(
    Math.max(8, clientX - rowRect.left + 10),
    rowRect.width - tooltipRect.width - 8
  );
  const top = Math.min(
    Math.max(8, clientY - rowRect.top - tooltipRect.height - 10),
    rowRect.height - tooltipRect.height - 8
  );
  chartTooltip.style.left = `${left}px`;
  chartTooltip.style.top = `${top}px`;
  chartTooltip.setAttribute("aria-hidden", "false");
}

function hideChartTooltip() {
  if (!chartTooltip) return;
  chartTooltip.classList.remove("visible");
  chartTooltip.setAttribute("aria-hidden", "true");
}

function drawTrend(values, rawColor, title) {
  const color = desaturateColor(rawColor, 0.12);
  const width = parseFloat(canvas.style.width) || canvas.clientWidth || canvas.width;
  const height = parseFloat(canvas.style.height) || canvas.clientHeight || canvas.height;
  const pad = { left: 42, right: 30, top: 34, bottom: 42 };
  currentTrendHoverTargets = [];
  currentPieHoverItems = [];
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(120, 73, 43, .14)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const y = pad.top + i * ((height - pad.top - pad.bottom) / 3);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
  }

  const xStep = (width - pad.left - pad.right) / (values.length - 1);
  const yMap = (value) => height - pad.bottom - (value / 100) * (height - pad.top - pad.bottom);
  const points = values.map((value, i) => ({
    x: pad.left + i * xStep,
    y: yMap(value)
  }));
  currentTrendHoverTargets = points.map((point, index) => ({
    period: periods[index],
    value: values[index],
    x: point.x,
    y: point.y,
    color,
    title
  }));

  const grad = ctx.createLinearGradient(0, pad.top, 0, height - pad.bottom);
  grad.addColorStop(0, `${hexToCanvas(color, 0.34)}`);
  grad.addColorStop(1, `${hexToCanvas(color, 0.03)}`);

  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.lineTo(points[points.length - 1].x, height - pad.bottom);
  ctx.lineTo(points[0].x, height - pad.bottom);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  points.forEach((point, index) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, index % 2 === 0 ? 4 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = "#fff7e8";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  });

  ctx.fillStyle = "rgba(32, 24, 19, .92)";
  ctx.font = "13px STKaiti, KaiTi, serif";
  ctx.textAlign = "center";
  periods.forEach((period, index) => {
    ctx.fillText(period, points[index].x, height - 14);
  });

  ctx.textAlign = "left";
  ctx.fillStyle = color;
  ctx.font = "bold 17px STKaiti, KaiTi, serif";
  ctx.fillText(`${title}行当占比变化`, pad.left, 20);
}

function drawDistributionPie(data, items, focusRole) {
  const width = parseFloat(canvas.style.width) || canvas.clientWidth || canvas.width;
  const height = parseFloat(canvas.style.height) || canvas.clientHeight || canvas.height;
  const centerX = width / 2 - 4;
  const centerY = focusRole ? 54 : height / 2 - 2;
  currentTrendHoverTargets = [];
  currentPieHoverItems = [];
  ctx.clearRect(0, 0, width, height);

  const displayItems = items.map((item, index) => ({
    ...item,
    color: focusRole
      ? desaturateColor(mixColor(item.color, 0.34 + index * 0.03, "#fff8ee"), 0.12)
      : desaturateColor(mixColor(item.color, 0.28, "#fff8ee"), 0.12)
  }));
  currentPieHoverItems = displayItems;

  if (focusRole) {
    drawDonutRing(displayItems, 20, 46, centerX, centerY, 0.012, true);

    ctx.beginPath();
    ctx.arc(centerX, centerY, 22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 252, 246, 0.98)";
    ctx.fill();
    ctx.strokeStyle = "rgba(214, 173, 102, 0.72)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    drawDonutRing(displayItems, 0, 58, centerX, centerY, 0.004, true);
  }

  if (focusRole) {
    ctx.fillStyle = "#3D2914";
    ctx.textAlign = "center";
    ctx.font = "bold 20px STKaiti, KaiTi, serif";
    ctx.fillText(focusRole, centerX, centerY + 2);
  }

  if (focusRole) {
    drawPieCompactLegend(displayItems, centerX, 108);
  } else {
    drawPieInnerLabels(displayItems, centerX, centerY, 38);
  }
}

function drawPieInnerLabels(items, centerX, centerY, radius) {
  ctx.textBaseline = "middle";
  items.forEach((item) => {
    const labelPoint = canvasPolar(radius, item.__midAngle, centerX, centerY);
    ctx.fillStyle = desaturateColor(mixColor(item.color, 0.46, "#6f4735"), 0.12);
    ctx.textAlign = "center";
    ctx.font = `${item.name.length >= 3 ? "11px" : "12.5px"} STKaiti, KaiTi, serif`;
    ctx.fillText(item.name, labelPoint.x, labelPoint.y);
  });
}

function drawPieCompactLegend(items, centerX, startY) {
  const columns = 2;
  const columnGap = 112;
  const rowGap = 15;
  const colX = [centerX - columnGap / 2, centerX + columnGap / 2];

  items.forEach((item, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = colX[col];
    const y = startY + row * rowGap;

    ctx.beginPath();
    ctx.arc(x - 14, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 248, 231, .92)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#5D3A1A";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "12px STKaiti, KaiTi, serif";
    ctx.fillText(item.name, x - 4, y);
  });
}

function buildRoleCountSeries() {
  return Object.keys(roleTaxonomy).map((role) => ({
    name: role,
    color: roleTaxonomy[role].color,
    values: eraDistributionCache.map((era) => {
      const target = era.roles.find((item) => item.name === role);
      return target ? target.value : 0;
    })
  }));
}

function buildFocusedSubroleCountSeries(role) {
  const names = Object.keys(roleTaxonomy[role].subroles);
  return names.map((name, index) => ({
    name,
    color: desaturateColor(mixColor(roleTaxonomy[role].color, 0.18 + index * 0.1, "#fff6e6"), 0.12),
    values: eraDistributionCache.map((era) => {
      const current = era.subroles.find((item) => item.role === role && item.name === name);
      return current ? current.value : 0;
    })
  }));
}

function buildPeriodRoleBarItems(periodIndex) {
  const era = getEraData(periodIndex);
  return [...era.roles]
    .sort((a, b) => b.value - a.value)
    .map((item) => ({
      name: item.name,
      color: item.color,
      value: item.value,
      share: item.percent
    }));
}

function buildPeriodSubroleBarItems(periodIndex, role) {
  const era = getEraData(periodIndex);
  return era.subroles
    .filter((item) => item.role === role)
    .sort((a, b) => b.value - a.value)
    .map((item) => ({
      name: item.name,
      color: item.color,
      value: item.value,
      share: item.percent,
      role
    }));
}

function drawChartBackground(width, height) {
  ctx.clearRect(0, 0, width, height);
}

function getNiceAxisMax(value) {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const raw = value / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const normalized = raw / magnitude;
  let nice = 1;
  if (normalized > 5) nice = 10;
  else if (normalized > 2) nice = 5;
  else if (normalized > 1) nice = 2;
  return nice * magnitude * 4;
}

function drawYAxisTicks(pad, plotHeight, maxValue, formatter = (value) => `${Math.round(value)}`) {
  ctx.strokeStyle = "rgba(120, 73, 43, .12)";
  ctx.fillStyle = "rgba(118, 73, 43, .7)";
  ctx.lineWidth = 1;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.font = "10.5px STKaiti, KaiTi, serif";
  for (let i = 0; i <= 4; i++) {
    const ratio = i / 4;
    const y = pad.top + plotHeight * ratio;
    const tickValue = maxValue * (1 - ratio);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo((parseFloat(canvas.style.width) || canvas.clientWidth || canvas.width) - pad.right, y);
    ctx.stroke();
    ctx.fillText(formatter(tickValue), pad.left - 8, y);
  }
}

function drawYAxisTitle(text, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "rgba(118, 73, 43, .66)";
  ctx.font = "11px STKaiti, KaiTi, serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function createSmoothAreaPath(topPoints, bottomPoints) {
  const path = new Path2D();
  topPoints.forEach((point, index) => {
    if (index === 0) path.moveTo(point.x, point.y);
    else path.lineTo(point.x, point.y);
  });
  for (let index = bottomPoints.length - 1; index >= 0; index--) {
    path.lineTo(bottomPoints[index].x, bottomPoints[index].y);
  }
  path.closePath();
  return path;
}

function buildEChartsBaseOption(titleText) {
  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(245, 230, 211, 0.98)',
      borderColor: '#CD853F',
      borderWidth: 1,
      textStyle: { color: '#3D2914', fontSize: 11, fontFamily: 'STKaiti, KaiTi, serif' },
      axisPointer: { type: 'line', lineStyle: { color: '#8B7355', width: 1 } },
      appendToBody: true,
      extraCssText: 'z-index: 1000;'
    },
    grid: { left: 44, right: 18, top: 28, bottom: 40 },
    animationDuration: 800,
    animationEasing: 'cubicOut'
  };
}

function drawRiverChart(series, options = {}) {
  if (!trendChart) return;
  const { highlightedName = null, title = "" } = options;
  const base = buildEChartsBaseOption(title);
  const isDimmed = (name) => highlightedName && name !== highlightedName;

  const echartSeries = series.map((item) => {
    const dimmed = isDimmed(item.name);
    return {
      name: item.name,
      type: 'line',
      smooth: true,
      lineStyle: { width: dimmed ? 1 : 2.5, color: item.color, opacity: dimmed ? 0.25 : 0.9 },
      itemStyle: { color: item.color },
      showSymbol: false,
      areaStyle: {
        opacity: dimmed ? 0.08 : 0.45,
        color: item.color
      },
      emphasis: { focus: 'series' },
      data: item.values
    };
  });

  trendChart.setOption({
    ...base,
    legend: { show: false },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: periods,
      axisLabel: { fontSize: 11, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, STKaiti, KaiTi, serif', interval: 0 },
      axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      axisTick: { show: false },
      splitLine: { show: false }
    },
    yAxis: {
      type: 'value',
      name: '角色个数',
      nameTextStyle: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 10, fontFamily: '华文楷体, STKaiti, KaiTi, serif' },
      axisLabel: { fontSize: 10, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, STKaiti, KaiTi, serif' },
      axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      axisTick: { show: false },
      splitLine: { lineStyle: { type: 'dashed', opacity: 0.15, color: '#CD853F' } }
    },
    series: echartSeries
  }, true);
  trendChart.resize();
}

function drawSubroleLineChart(series, options = {}) {
  if (!trendChart) return;
  const { highlightedName = null, title = "" } = options;
  const base = buildEChartsBaseOption(title);
  const isDimmed = (name) => highlightedName && name !== highlightedName;

  const echartSeries = series.map((item) => {
    const dimmed = isDimmed(item.name);
    return {
      name: item.name,
      type: 'line',
      smooth: true,
      lineStyle: { width: dimmed ? 1 : 2, color: item.color, opacity: dimmed ? 0.3 : 0.9 },
      itemStyle: { color: item.color },
      showSymbol: true,
      symbolSize: dimmed ? 3 : 5,
      areaStyle: {
        opacity: dimmed ? 0.08 : 0.35,
        color: item.color
      },
      emphasis: { focus: 'series' },
      data: item.values
    };
  });

  trendChart.setOption({
    ...base,
    legend: {show: false},
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: periods,
      axisLabel: { fontSize: 10, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, STKaiti, KaiTi, serif', interval: 0 },
      axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      axisTick: { show: false },
      splitLine: { show: false }
    },
    yAxis: {
      type: 'value',
      name: '角色个数',
      nameTextStyle: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 10, fontFamily: '华文楷体, STKaiti, KaiTi, serif' },
      axisLabel: { fontSize: 10, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, STKaiti, KaiTi, serif' },
      axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      axisTick: { show: false },
      splitLine: { lineStyle: { type: 'dashed', opacity: 0.15, color: '#CD853F' } }
    },
    series: echartSeries
  }, true);
  trendChart.resize();
}

function drawHorizontalBarChart(items, options = {}) {
  if (!trendChart) return;
  const { title = "" } = options;
  const base = buildEChartsBaseOption(title);
  const maxValue = items.reduce((max, item) => Math.max(max, Number(item.value) || 0), 0);
  const axisMax = maxValue > 0
    ? Math.max(getNiceAxisMax(maxValue), Number((maxValue + Math.max(0.5, maxValue * 0.12)).toFixed(1)))
    : 1;
  const longestLabelLength = items.reduce((max, item) => Math.max(max, String(item.name ?? "").length), 0);
  const gridLeft = longestLabelLength >= 4 ? 84 : longestLabelLength >= 3 ? 72 : 56;

  trendChart.setOption({
    ...base,
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(245, 230, 211, 0.98)',
      borderColor: '#CD853F',
      borderWidth: 1,
      textStyle: { color: '#3D2914', fontSize: 11, fontFamily: 'STKaiti, KaiTi, serif' },
      axisPointer: { type: 'shadow' },
      appendToBody: true,
      extraCssText: 'z-index: 1000;',
      formatter: (params: any) => {
        if (!params || params.length === 0) return '';
        const p = params[0];
        return `<strong>${p.name}</strong><br/>${p.value}人`;
      }
    },
    grid: { left: gridLeft, right: 20, top: 20, bottom: 45, containLabel: false },
    xAxis: {
      type: 'value',
      max: axisMax,
      axisLabel: { fontSize: 11, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, STKaiti, KaiTi, serif' },
      axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      axisTick: { show: false },
      splitLine: { lineStyle: { type: 'dashed', opacity: 0.2, color: '#CD853F' } }
    },
    yAxis: {
      type: 'category',
      data: items.map((item) => item.name),
      inverse: true,
      axisLabel: {
        fontSize: 13,
        color: '#5D3A1A',
        fontFamily: '华文楷体, STKaiti, KaiTi, serif',
        margin: 16
      },
      axisLine: { lineStyle: { color: '#8B7355' } },
      axisTick: { show: false },
      splitLine: { show: false }
    },
    series: [
      {
        type: 'bar',
        data: items.map((item) => ({
          value: item.value,
          itemStyle: { color: desaturateColor(item.color, 0.12), borderRadius: [0, 4, 4, 0] }
        })),
        barWidth: items.length >= 7 ? 8 : items.length >= 5 ? 10 : 14,
        emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(139,69,19,0.25)' } }
      }
    ]
  }, true);
  trendChart.resize();
}

function drawDonutRing(items, innerRadius, outerRadius, centerX, centerY, gapRatio, storeMidAngle = false) {
  let startAngle = -Math.PI / 2;
  items.forEach((item) => {
    const angle = ((item.share ?? item.percent) / 100) * Math.PI * 2;
    const gap = angle * gapRatio;
    const drawStart = startAngle + gap / 2;
    const drawEnd = startAngle + angle - gap / 2;
    const midAngle = (drawStart + drawEnd) / 2;
    if (storeMidAngle) item.__midAngle = midAngle;

    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius, drawStart, drawEnd);
    ctx.arc(centerX, centerY, innerRadius, drawEnd, drawStart, true);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 248, 231, .92)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    item.__path = {
      centerX,
      centerY,
      innerRadius,
      outerRadius,
      start: drawStart,
      end: drawEnd
    };

    startAngle += angle;
  });
}

function renderDistributionLegend(items, options = {}) {
  const {
    highlightedName = null,
    clickable = false,
    onClick = null,
    roleLevel = false
  } = options;
  distributionLegend.replaceChildren();
  items.forEach((item) => {
    const node = document.createElement(clickable ? "button" : "li");
    node.className = `legend-item ${roleLevel ? "role-item" : "subrole-item"}`;
    if (clickable) {
      (node as HTMLButtonElement).type = "button";
    }
    if (clickable && typeof onClick === "function") node.classList.add("is-clickable");
    if (highlightedName && item.name === highlightedName) {
      node.classList.add("is-highlighted");
    } else if (highlightedName) {
      node.classList.add("is-muted");
    }

    const swatch = document.createElement("span");
    swatch.className = "legend-swatch";
    swatch.style.background = item.color;

    const label = document.createElement("span");
    label.className = "legend-label";
    label.textContent = item.name;

    node.appendChild(swatch);
    node.appendChild(label);
    if (clickable && typeof onClick === "function") {
      node.addEventListener("click", () => onClick(item.name));
    }
    distributionLegend.appendChild(node);
  });
  distributionLegend.classList.add("visible");
}

function renderPieToolbar(data) {
  pieToolbar.replaceChildren();
  if (selected.mode !== "period") {
    pieToolbar.classList.remove("visible");
    return;
  }

  pieToolbar.classList.add("visible");
  const leftGroup = document.createElement("div");
  leftGroup.className = "pie-toolbar-group pie-toolbar-group-left";

  const rightGroup = document.createElement("div");
  rightGroup.className = "pie-toolbar-group pie-toolbar-group-right";

  const overview = document.createElement("button");
  overview.type = "button";
  overview.className = `toolbar-chip${selected.periodRoleFocus ? "" : " active"}`;
  overview.textContent = "四大行当";
  overview.addEventListener("click", () => clearPeriodRoleFocus());
  leftGroup.appendChild(overview);

  data.roles.forEach((roleItem, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `toolbar-chip${selected.periodRoleFocus === roleItem.name ? " active" : ""}`;
    button.textContent = roleItem.name;
    button.style.setProperty("--chip-color", roleItem.color);
    button.addEventListener("click", () => selectPeriodRole(roleItem.name));
    if (index < 2) {
      leftGroup.appendChild(button);
    } else {
      rightGroup.appendChild(button);
    }
  });

  pieToolbar.appendChild(leftGroup);
  pieToolbar.appendChild(rightGroup);
}

function canvasPolar(radius, angle, cx, cy) {
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius
  };
}

function hexToCanvas(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildTimelineDotGradient(roleItems) {
  let offset = 0;
  const stops = roleItems.map((item) => {
    const start = offset;
    offset += item.percent;
    return `${item.color} ${start.toFixed(2)}% ${offset.toFixed(2)}%`;
  });
  return `conic-gradient(from -90deg, ${stops.join(", ")})`;
}

function buildTimelineBarGradient(roleItems) {
  let offset = 0;
  const stops = roleItems.map((item) => {
    const start = offset;
    offset += item.percent;
    return `${item.color} ${start.toFixed(2)}% ${offset.toFixed(2)}%`;
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

function renderTimeline() {
  if (!timelineTrack) return;
  timelineTrack.replaceChildren();
  timelineTrack.style.display = "none";
  return;
  periods.forEach((period, index) => {
    const era = getEraData(index);
    const sortedRoles = [...era.roles].sort((a, b) => b.percent - a.percent);
    const dominantRole = sortedRoles[0];
    const secondRole = sortedRoles[1];
    const button = document.createElement("button");
    button.type = "button";
    button.className = `timeline-node${selected.periodIndex === index ? " active" : ""}`;
    button.setAttribute("aria-label", `查看${period}时期详情`);
    button.title = `${period}：${dominantRole.name}行主导 ${dominantRole.percent.toFixed(1)}%，${secondRole.name}行次之 ${secondRole.percent.toFixed(1)}%`;
    button.style.setProperty("--timeline-dominant", dominantRole.color);
    button.style.setProperty("--timeline-dominant-soft", hexToCanvas(dominantRole.color, 0.18));
    button.style.setProperty("--timeline-dot-gradient", buildTimelineDotGradient(era.roles));
    button.style.setProperty("--timeline-bar-gradient", buildTimelineBarGradient(era.roles));
    button.style.setProperty("--timeline-stem-height", `${10 + dominantRole.percent * 0.14}px`);
    button.innerHTML = `
      <span class="timeline-label">${period}</span>
      <span class="timeline-meta">
        <span class="timeline-stem"></span>
        <span class="timeline-dot"></span>
        <span class="timeline-bar"></span>
      </span>
    `;
    button.addEventListener("click", (event) => selectPeriod(index, event.currentTarget));
    timelineTrack.appendChild(button);
  });
}

function selectRole(role, target) {
  transitionScreen("detail", () => {
    selected.mode = "role";
    selected.role = role;
    selected.subrole = null;
  }, target, roleNarrative(role));
}

function selectSubrole(role, subrole, target) {
  transitionScreen("detail", () => {
    selected.mode = "role";
    selected.role = role;
    selected.subrole = subrole;
  }, target, subroleNarrative(role, subrole));
}

function selectPeriod(index, target) {
  transitionScreen("detail", () => {
    selected.mode = "period";
    selected.periodIndex = index;
    selected.periodRoleFocus = null;
  }, target, periodNarrativeCopy(index));
}

function selectPeriodRole(role, target) {
  selected.mode = "period";
  selected.role = role;
  selected.subrole = null;
  selected.periodRoleFocus = role;
  if (target) {
    const clearPressed = markPressed(target);
    window.setTimeout(() => clearPressed(), Math.min(180, SCREEN_FEEDBACK_MS));
  }
  renderAll();
}

function clearPeriodRoleFocus() {
  selected.periodRoleFocus = null;
  selected.mode = "period";
  selected.subrole = null;
  renderAll();
}

function showOverview(target) {
  transitionScreen("split", () => {
    selected.mode = "role";
    selected.role = "生";
    selected.subrole = null;
    selected.periodIndex = 6;
    selected.periodRoleFocus = null;
    selected.view = "ring";
    chartWrap.classList.remove("matrix-active");
    matrixView.replaceChildren();
    chartHint.textContent = "左侧点击任一行当、细分行当或时期节点，右侧同步更新分析详情。";
  }, target, overviewNarrative());
}



function renderAll() {
  hideChartTooltip();
  operaModule.classList.remove("is-overview", "is-detail", "is-preparing-detail", "is-preparing-overview", "is-screen-transitioning", "is-story-transitioning", "is-story-to-detail", "is-story-to-overview");
  chartPanel.inert = false;
  chartPanel.setAttribute("aria-hidden", "false");
  chartWrap.classList.remove("matrix-active");
  matrixView.replaceChildren();
  renderTimeline();
  renderChart();
  renderPanel();
}

export async function initializeScreen1(container: HTMLElement, signal: AbortSignal) {
  bindElements(container);

  try {
    const data = await loadModule1(signal);
    if (signal.aborted) return;
    hydrateDataFromJson(data);
  } catch (error) {
    if (signal.aborted) return;
    console.warn("Task1 module1_data load failed, fallback to embedded demo data.", error);
    eraDistributionCache = periods.map((_, index) => buildEraDistribution(index));
  }

  if (!eraDistributionCache.length) {
    eraDistributionCache = periods.map((_, index) => buildEraDistribution(index));
  }

  const playContext = pendingSelection ?? getPlayContextFromLocation();
  applyPlayLinkage(playContext.playId, playContext.playName);
  ready = true;
  renderAll();
}

let ready = false;
let pendingSelection = null;
function displayTitle(id, title) {
  return id && pendingSelection?.label ? pendingSelection.label(String(id), title) : title;
}

export function setTask1PlayLinkage(playId: string, playName: string, label: (id: string, name: string) => string) {
  pendingSelection = { playId, playName, label };
  if (!ready) return;
  applyPlayLinkage(playId, playName);
  renderAll();
}

export function disposeScreen1() {
  ready = false;
  pendingSelection = null;
  if (trendChart) {
    trendChart.dispose();
    trendChart = null;
  }
}
