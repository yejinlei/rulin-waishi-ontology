# 《儒林外史》深度本体论

一个**纯静态**的数字人文研究站，参考 [yejinlei 数字园林](https://yejinlei.github.io/)「一册一山河」的体例（三国演义/红楼梦等深度本体论站）重建：
**多页面 + 外置数据层 + 统一渲染内核**。页面本身不含任何数据，全部内容由 `assets/app.js` 在运行时按需 `fetch` `data/` 目录下的 JSON 后渲染——即"数据不写进网页"。

## 架构总纲

- **7 轴 × 7 层 × N 实例**（正交本体）
  - 轴（横向分类维度）：回目叙事轴 / 人物谱系轴 / 社会关系轴 / 地理空间轴 / 功名制度轴 / 主题义理轴 / **评点轴**
  - 层（纵向抽象阶梯）：L0 元模型 / L1 义理 / L2 论断 / L3 谱系 / L4 文献 / L5 叙事 / L6 外延
- 规范文件 `data/ontology.json` 为可执行规范，OWL 2 DL 兼容：类（classes）、对象属性（objectProperties）、数据属性（datatypeProperties）、受控词表（vocabularies）、三元组样例（triples）。

## 目录结构

```
.
├── index.html          导论·总览
├── ontology.html       本体架构（TBox）
├── graph.html          儒林图谱（人物关系网络）
├── people.html         人物志
├── chapters.html       回目结构
├── editions.html       版本谱系
├── commentary.html     评点研究（九家评点）
├── topics.html         主题分析
├── read.html           全文阅读
├── assets/
│   ├── style.css       主题样式（宣纸米色 + 朱砂/靛青）
│   ├── app.js          渲染内核（读取 JSON 后渲染各页）
│   └── echarts.min.js  ECharts 5.6.0（本地化，离线可用）
└── data/
    ├── site.json       站点元信息、统计、导航、六轴
    ├── ontology.json   本体规范（轴/层/类/属性/词表/三元组）
    ├── entities.json   实例：八类形象、58 位人物、6 类地点、6 组制度
    ├── relations.json  51 条关系边 + 四类关系维度
    ├── chapters.json   56 回目 + 12 叙事单元 + 8 名段
    ├── editions.json   13 个版本节点 + 5 份全文清单 + 九家评点 + 异文对照
    ├── commentary.json 评点本体：9 家评点家 + 3821 条评语（按回次/位置结构化）
    ├── topics.json     八大主题统计 + 主题×回目矩阵 + 高频语汇
    ├── stats.json      逐回字数、人物频次、地理频次
    ├── corpus.json     文本清单（阅读底本与下载项）
    └── text/           公版全文（TXT，按需读取）
        · 儒林外史_维基文库底本_56回.txt（阅读底本）
        · 儒林外史_5000言本_56回.txt
        · 儒林外史_会校会评本_56回.txt（新增·附评白文）
        · 儒林外史_汉典繁体本_56回.txt（新增·繁体）
        · 儒林外史_汇评辑录.txt（九家评语辑录）
        · 儒林外史_序跋_会校会评本.txt（序跋与例言）
        · 儒林外史_增补四回_六十回本.txt（增补齐省堂本增补四回·辨伪用）
        · 儒林外史_古登堡本_存46回.txt（残缺，仅参照）
```

## 本地预览

页面以 `fetch` 读取 JSON/TXT，**直接从 file:// 双击打开会被浏览器拦截**（跨域限制）。
请在项目根目录起一个本地服务器：

```bash
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000/
```

## 部署到 GitHub Pages

- 仓库根目录即站点根目录，直接开 Pages 即可：
  - Settings → Pages → Source 选 `Deploy from a branch` → 分支 `main`、目录 `/ (root)`。
- 或用 API 一键开启（把 `<TOKEN>` 换为你的 personal access token）：

```bash
curl -X POST -H "Authorization: token <TOKEN>" \
  https://api.github.com/repos/yejinlei/rulin-waishi-ontology/pages \
  -H "Accept: application/vnd.github+json" \
  -d '{"source":{"branch":"main","path":"/"}}'
```

- 站点地址形如：`https://yejinlei.github.io/rulin-waishi-ontology/`

## 数据来源与版本

- 底本：清代吴敬梓所著《儒林外史》，五十六回，公版文本。
- 可获完整数字全文者为 56 回本系统的三种：
  - `儒林外史_维基文库底本_56回.txt`（阅读底本）
  - `儒林外史_5000言本_56回.txt`
  - `儒林外史_古登堡本_存46回.txt`（缺第 2–11 回）
- 增补的六十回本因插入伪文（鲁迅评"事既不伦，语复猥陋"）在谱系中标出而不采其正文。

## 说明

本站为研究性整理，文本取自公共领域版本，仅供阅读与研究使用。
