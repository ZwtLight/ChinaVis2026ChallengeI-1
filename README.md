# ChinaVis2026 · 京剧剧本可视分析系统

从一个角色的行当，到一部戏里的人物关系，再到多部剧目的主题与叙事变化，系统提供五个可以切换的分析视角。用户可以从顶部选择剧目，结合不同页面的图表，观察人物、主题和剧情进程之间的联系。

## 五个分析视角

| 页面 | 适合回答的问题 | 主要视图 |
| --- | --- | --- |
| 行当观像 | 哪些角色特征支持某种行当判断？ | 角色卡片、特征词云、候选细分行当与特征支持度 |
| 人际谱系 | 谁处于人物关系网络的中心？不同类型的剧目有哪些结构差异？ | 剧目分类网络、剧目画像、中心人物与互动关系 |
| 意脉汇流 | 哪些主题经常相互关联？它们在不同体裁、年代中如何分布？ | 主题关联、联结强度与证据详情 |
| 戏脉流韵 | 两部戏的剧情发展有何异同？它们在剧目集合中处于什么位置？ | 剧目对比曲线、聚类散点图与群体趋势 |
| 综观汇析 | 角色关系如何随剧情推进而变化？ | 桑基图、关系网络、热力图与变化曲线 |

系统默认打开 **综观汇析**。初次使用时，可以先选一部熟悉的戏，在 **人际谱系** 找到中心人物，再切换到 **行当观像** 查看角色特征。若想比较剧目之间的差异，可进入 **戏脉流韵** 选择对照剧目。

## 系统架构

前端使用 React 18、TypeScript、Vite 和 ECharts，后端使用 Python Flask 与 Flask-CORS。分析结果随项目以 JSON 和前端静态资源提供，本地运行无需配置数据库。

```mermaid
flowchart TD
    A[剧目选择与页面切换] --> B[React 全局状态]
    B --> C[五个 React 页面]
    C -->|请求 /api| D[Flask 数据接口]
    D --> E[读取各模块分析数据]
```

- **页面与状态**　`App.tsx` 负责切换页面，`useGlobalState.tsx` 共享当前剧目、对照剧目、阶段和高亮对象。各页面按需使用这些状态。
- **数据请求**　`useApi.ts` 封装常用请求。开发时，Vite 将 `/api` 请求转发至 Flask。后端提供 16 个业务接口，按需读取相应模块的数据。
- **人物关系网络**　第二屏通过 `/api/module2_network` 获取关系数据。React 管理挂载、剧目选择和销毁，Shadow DOM 隔离样式，SVG 和 Canvas 负责绘图。选择具体剧目会同步顶部选择器，下钻时自动展示的代表剧目仅在第二屏生效。
- **同名剧目**　名称后括号内为 ID 后四位。联动使用完整 ID，后四位也可能重复，不作为唯一标识。

### 目录导航

| 路径 | 用途 |
| --- | --- |
| `start.py` | 统一启动和停止本地开发服务 |
| `backend/app.py` | Flask 入口、路由与 JSON 读取逻辑 |
| `backend/requirements.txt` | Python 依赖 |
| `data/Module1/`、`data/Module3/` | 行当特征与主题分析数据 |
| `data/Module4/`、`data/Module5/` | 剧目聚类、发展趋势、剧目列表及角色关系数据 |
| `frontend/src/components/Screen1/` 至 `Screen5/` | 五个页面及各自的可视化组件 |
| `frontend/src/components/Common/` | 剧目选择器等公共组件 |
| `frontend/src/hooks/` | 全局状态与 API 请求 |
| `data/Module2/data.js` | 关系网络原始数据。Flask 仅提取并校验其中的 JSON，不执行脚本 |
| `frontend/vite.config.ts` | 开发端口与代理配置 |

## 本地运行

建议使用 Python 3.11、Node.js 22 LTS 和 npm。首次运行前请确认保留完整的 `data/` 和 `frontend/public/` 目录。

### 1. 获取代码

```bash
git clone https://github.com/ZwtLight/ChinaVis2026ChallengeI-1.git
cd ChinaVis2026ChallengeI-1
```

已有该公开仓库的本地副本时，可在仓库根目录执行 `git switch main` 和 `git pull --ff-only origin main`。以下命令均在仓库根目录执行。

### 2. 首次安装依赖

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm ci --prefix frontend
```

**macOS / Linux**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm ci --prefix frontend
```

依赖已安装时可直接启动。脚本优先使用根目录的 `.venv`，不存在时使用运行脚本的 Python 环境，无需手动激活虚拟环境。

### 3. 一键启动与停止

Windows 使用 `python start.py`，macOS / Linux 使用 `python3 start.py`。保留这个终端即可同时查看前后端日志。

- 等 Flask 和 Vite 都启动后，打开 [系统首页](http://127.0.0.1:3000/)。
- 在同一终端按一次 **Ctrl+C**，同时停止前后端并释放端口。
- 前端支持热更新。统一启动时关闭 Flask 自动重载和交互式调试器，修改 Python 代码后请停止并重新启动。
- 服务仅监听本机。端口被占用或任一服务退出时，脚本会停止本次启动的另一项服务，不会终止原来占用端口的进程。

需要单独调试时，仍可在两个终端分别运行后端和前端。后端使用 Windows 的 `.\.venv\Scripts\python.exe backend/app.py` 或 macOS / Linux 的 `.venv/bin/python backend/app.py`，前端使用 `npm run dev --prefix frontend`。单独启动时需分别停止。

### 4. 检查运行结果

打开 [剧目列表](http://127.0.0.1:5000/api/plays) 可查看后端 JSON 数据，[接口说明](http://127.0.0.1:5000/docs) 提供部分请求示例。

1. 确认首页显示“综观汇析”，顶部剧目选择器能列出剧目。
2. 选择另一部戏，切换到“人际谱系”，核对剧目画像与所选剧目是否一致。
3. 查看“意脉汇流”的主题详情，再到“戏脉流韵”选择对照剧目，确认图表更新。

## 前端构建与预览

在 `frontend/` 目录执行：

```bash
npm run build
npm run preview
```

构建脚本先执行 TypeScript 编译检查，再由 Vite 生成 `frontend/dist/`。预览地址以终端输出为准。需要数据的页面仍依赖 Flask 服务。

正式部署时，使用静态服务器托管 `dist/`，将同源的 `/api/` 请求转发到后端。直接运行 `backend/app.py` 时启用了调试模式，仅供开发使用，部署前应关闭调试并使用生产级 WSGI 服务。

## 常见问题

| 现象 | 排查方法 |
| --- | --- |
| 页面打开后剧目列表为空 | 先访问 `http://127.0.0.1:5000/api/plays`，再通过前端地址访问 `/api/plays`，分别检查后端和代理。 |
| 只有人际谱系为空白 | 检查 `/api/module2_network` 响应及 `data/Module2/data.js`，确认返回的 plays 数组非空。 |
| 剧目发展接口返回错误 | 核对 `data/Module4/play_cluster_debelop.json` 是否存在。当前文件名使用 `debelop`，接口路径使用 `/api/play_cluster_develop`。 |
| 提示端口已被占用 | 检查 3000 和 5000 端口，先停止自己之前启动的服务，再运行统一启动脚本。 |
