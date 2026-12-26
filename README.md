# 京剧剧本可视分析系统

一个基于 React + TypeScript + ECharts 前端和 Python Flask 后端的京剧剧本可视化分析系统。

## 项目结构

```
ChinaVis/
├── backend/                 # Flask 后端
│   ├── app.py              # Flask 应用主文件
│   ├── requirements.txt    # Python 依赖
│   └── data/               # 数据文件（模拟数据）
│       ├── sankey_data.json
│       ├── character_network.json
│       ├── theme_network.json
│       ├── narrative_curve.json
│       ├── role_theme_stage.json
│       ├── theme_river.json
│       └── plays.json
├── frontend/               # React + TypeScript 前端
│   ├── src/
│   │   ├── components/     # React 组件
│   │   │   ├── Common/    # 通用组件
│   │   │   │   ├── ChartWrapper.tsx
│   │   │   │   ├── Loading.tsx
│   │   │   │   ├── PlaySelector.tsx
│   │   │   │   └── index.ts
│   │   │   ├── ModuleA/   # 模块A：桑基图
│   │   │   │   ├── ModuleA.tsx
│   │   │   │   └── index.ts
│   │   │   ├── ModuleB/   # 模块B：网络图
│   │   │   │   ├── ModuleB.tsx
│   │   │   │   └── index.ts
│   │   │   ├── ModuleC/   # 模块C：叙事曲线+热力图
│   │   │   │   ├── ModuleC.tsx
│   │   │   │   ├── ModuleCUpper.tsx
│   │   │   │   ├── ModuleCLower.tsx
│   │   │   │   └── index.ts
│   │   │   └── ModuleD/   # 模块D：主题河流图
│   │   │       ├── ModuleD.tsx
│   │   │       └── index.ts
│   │   ├── hooks/         # React Hooks
│   │   │   ├── useApi.ts
│   │   │   └── useGlobalState.tsx
│   │   ├── types/         # TypeScript 类型定义
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── App.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── README.md
```

## 功能模块

### 模块A - 桑基图（左上角）
展示从角色特征（年龄、性别、身份、核心动作类型等）到行当归属（生旦净丑细分）的流向

### 模块B - 网络图（中上部）
可切换的角色关系网络图和主题共现网络图
- 角色网络：节点为角色，边为共现/对话强度
- 主题网络：节点为主题词，边为跨剧本共现频次

### 模块C - 叙事曲线与热力图（右上角）
- 上图：叙事节奏曲线图，展示剧情进度与叙事张力指数
- 下图：角色-主题承载关系热力图

### 模块D - 主题河流图（底部通栏）
展示多部剧本在规范化进度上的主题强度变化

## 技术栈

### 后端
- Python 3.x
- Flask
- Flask-CORS

### 前端
- React 18
- TypeScript
- Vite
- ECharts 5

## 安装与运行

### 后端安装

```bash
cd backend
pip install -r requirements.txt
```

### 前端安装

```bash
cd frontend
npm install
```

### 运行后端

```bash
cd backend
python app.py
```

后端将运行在 http://localhost:5000

### 运行前端

```bash
cd frontend
npm run dev
```

前端将运行在 http://localhost:3000

### 构建前端

```bash
cd frontend
npm run build
```

## API 接口

- `GET /api/plays` - 获取剧本列表
- `GET /api/sankey_data` - 获取桑基图数据
- `GET /api/character_network` - 获取角色网络图数据
- `GET /api/theme_network` - 获取主题网络图数据
- `GET /api/narrative_curve?play_id=xxx` - 获取叙事曲线数据
- `GET /api/role_theme_stage?play_id=xxx` - 获取角色-主题阶段数据
- `GET /api/theme_river?play_id=xxx` - 获取主题河流图数据
- `GET /docs` - API 文档

## 交互功能

1. 全局剧本选择器：切换剧本时所有图表自动更新
2. 桑基图交互：点击行当节点可高亮网络图中相关角色
3. 网络图交互：支持拖拽、缩放、节点悬停显示详细信息
4. 叙事曲线交互：点击剧情阶段可高亮热力图对应列
5. 主题河流图交互：点击主题流可高亮其他视图中相关数据

## 响应式设计

系统采用 CSS Grid 布局，支持多种屏幕尺寸：
- 桌面端：3列布局
- 平板端：2列布局
- 移动端：单列布局