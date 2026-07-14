# AoE2 战术参谋 · 帝国时代文明速查

写给低分段群友的「选民族 + 选地图 → 秒查打法」工具。纯前端静态站，可直接双击 `index.html` 打开，也可部署到 gh-pages。

## 功能
- **三地图筛选**：阿拉伯 / 竞技场 / 黑森林（顶部标签）。
- **选 53 个文明**（带徽章、支持中文/英文/拼音首字母搜索）。
- 选完输出：
  - **🛡️ 对面玩这个文明会怎么打你**（+ 标志兵种）——快速知道对面能玩什么。
  - **⚔️ 我方推荐打法**（按当前地图）——每个推荐可展开成**开局攻略**（含村民调配、关键步骤）。
  - **📊 精简科技树·军事概览**——每条兵种线能升到的最高级（★满级 / ◐不满级一眼看出短板）。
  - **🔑 关键科技**（血统/弹道/化学/攻城工程…有无）。
  - **⚖️ 强点/短板** 与 **📜 官方中文文明加成原文**。
- 默认资源布局：**8 羊 + 2 猪 +（3 鹿 或 6 鸡）**，开局按最穷的 6 鸡情况来配。

## 目录
```
index.html            入口
css/style.css         深色 UI 样式
js/app.js             交互与渲染
data/civdata.js(.json) 由仓库数据生成（文明加成/军事概览/关键科技）
data/buildorders.js   开局 build order 模板库（手写）
data/strategy.js      53 文明 × 三地图 策略与攻略（手写）
build/generate.js     数据生成脚本
img/civs/             文明徽章
```

## 数据来源与再生成
文明加成/科技树数据来自 [SiegeEngineers/aoe2techtree](https://github.com/SiegeEngineers/aoe2techtree)。
文明加成文本为游戏内**官方中文**；策略/开局为社区经验，仅供低分段参考。

更新游戏数据时：
```bash
# 在本项目上级目录克隆（或更新）官方仓库
git clone --depth 1 https://github.com/SiegeEngineers/aoe2techtree.git ../_aoe2techtree_src
node build/generate.js   # 重新生成 data/civdata.js / .json 和 img/civs
```
策略/开局内容是手写的，改 `data/strategy.js` 和 `data/buildorders.js` 即可，无需重新生成。

## 本地预览
```bash
npx http-server . -p 8123 -c-1
# 打开 http://localhost:8123
```
（或直接双击 `index.html`，因为数据也输出了 `civdata.js` 全局版。）
