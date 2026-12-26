# dsh-client-ui-skin-denia · 达妮娅 · 虚无之泡

> **v2.3.1 · 插件 id `ui-skin-denia-rewrite`**，是上游 v1.0.0 的重写分支：
> 图片改为外链资源、设置搬进 DSH 设置页、立绘移到文字之下、桌宠可拖动并锁定。
>
> 它可以和上游原版（`ui-skin-denia`）、「设置页版」变体（`ui-skin-denia-settings`）
> 并列安装，但**同一时间只能启用一个皮肤**——三者覆盖同一套 CSS/DOM，
> 而本包独占 `/api/dsh-denia-rewrite/*` 路由。

DeepSeek Harness Web GUI 的鸣潮达妮娅主题皮肤。上游：
[Ewnscat-ya/dsh-client-ui-skin-denia](https://github.com/Ewnscat-ya/dsh-client-ui-skin-denia)。

## 效果预览

| 布景之形（亮色） | 幻灭之形（暗色） |
|---|---|
| [![布景之形](preview/light.webp)](preview/light.webp) | [![幻灭之形](preview/dark.webp)](preview/dark.webp) |

## 特性

- **双形态切换**：布景之形（亮色）/ 幻灭之形（暗色），含形态切换动画
- **左右全身立绘** + Q版动态 GIF 桌宠
- **分层舞台**：壁纸 → 渐变遮罩 → 背面泡泡 → 左右立绘（都在应用内容之下），另有前景泡泡浮在内容之上
- **泡泡粒子场**：前后两层虹彩气泡，纯 CSS 动画
- **新会话欢迎文案**：达妮娅 / 虚质科学课 · 星炬学院 /「……你来了啊。要聊什么？」；跟随 hero 区域插入与移除，位置按 hero 元素实时计算
- **消息文本框**：开启后按 Turn 分组，一个回复一个框，思考过程单独成框
- **锁链边框**：跟随侧栏宽度与分隔条拖动
- **渐变文字**：工作区 / 会话标题
- **装饰条 + 四角星**：侧边栏彩虹装饰
- **深色 / 浅色按钮文字替换**：布景之形 / 幻灭之形

## 与上游 v1.0.0 的差异

### 1. 设置搬进 DSH 设置页

右下角的 🎨 调色板面板已移除，全部设置改为一个设置页：
**设置 → 达妮娅主题**（客户端注册在 `settings.section` 槽位）。
所有改动即时生效，并保存到当前 profile 的
`data/dsh-client-ui-skin-denia-rewrite/palette-settings.json`。

### 2. 桌宠可拖动 + 位置锁定

- 桌宠默认可直接拖动（指针捕获，5px 阈值，不会把点击误判成拖动）
- 位置以像素坐标持久化，窗口缩放时自动收进可视区
- 设置页新增「锁定位置」开关；配置文件也可以强制锁定（见下）
- 设置页「重置位置」回到默认锚点

在 `cordis.patch.yml` 中还可以用配置项强制锁定（优先级高于界面开关）：

```yaml
- insert:
    - id: ui-skin-denia-rewrite
      name: '@dsh-external/dsh-client-ui-skin-denia-rewrite'
      config:
        lockPet: true
```

### 3. 立绘改为「背景之上、文字之下」

上游把立绘放在 `position:fixed; z-index:0` 的独立图层里。因为定位元素的
绘制顺序晚于行内文字，立绘会压住正文。本 fork 改用负 z-index 分层：

| 层 | 内容 | z-index |
|---|---|---|
| 页面底色 | `body` 背景色 | — |
| 舞台 | 壁纸 + 渐变遮罩（stage-tint）+ 背面泡泡 + 左右立绘 | `-2` |
| 应用 | `#root` 及其全部内容 | 自动 |
| 前景泡泡 | 漂浮在应用内容之上，`pointer-events:none` | `4` |

壁纸的模糊由 CSS `filter` 直接做在图片上（0–12px 可调），立绘保持清晰。立绘与背面泡泡都在 `#root` 之下，因此不会压住正文或 `body` 下的弹层。

### 4. 性能与实现方式

| 上游做法 | 本 fork |
|---|---|
| 8 张图片以 base64 内联在 `client.js`（约 2.4 MB） | 图片作为 `assets/*.webp`、`*.gif` 由宿主路由提供（`/api/dsh-denia-rewrite/assets/…`，ETag + 304），`client.js` 约 75 KB |
| 每次 DOM 变动全文档扫描按钮、会话行、工作区树并打标记 | 会话行改用 `[role='treeitem'][aria-selected]` 等属性选择器；只有「消息文本框」开启时才扫描会话视图，且每个动画帧最多一次 |
| 500 ms 定时轮询判断 DevTools / 右侧栏 | 删除轮询。右侧栏用 `ResizeObserver` 观察列宽；DevTools 检测移除（纯调试便利功能） |
| 欢迎页文案 DOM 注入 + 定时重试 | 改为独立图层 `data-skin-chrome="hero-welcome"`：跟随 `[data-phase='hero']` 插入/移除，位置由 hero 元素的 rect 计算，无轮询 |
| 调色板面板每次重建全部控件 | 设置页由 React 管理，状态走一个订阅式 store |
| 泡泡数量变化时重建节点 | 固定 40 个节点，用 `hidden` 显示前 N 个 |

注：皮肤本质上是全局 CSS 覆盖，因此样式表与「必须在 `#root` 之下」的舞台层
仍以 DOM 方式安装；其余交互（设置页、桌宠）都走 React 槽位，随插件卸载自动清理。

## 安装

```sh
# 从本目录打包安装（构建产物已随包提供，无构建步骤）
npm pack
dsh plugin --profile <profile> add ./dsh-external-dsh-client-ui-skin-denia-rewrite-2.3.1.tgz
```

请用压缩包安装，不要用目录直接 `add`：pnpm 对目录使用 link 语义，
之后 `remove` 会连带清空被链接的目录。

安装或替换后需**重启 DSH**（宿主侧路由与设置字段白名单）；只改客户端样式时可以用 Ctrl+R 重载渲染进程。

## 设置项

| 分组 | 项 | 范围 / 默认 |
|---|---|---|
| 当前形态 | 左立绘 / 右立绘 / Q版桌宠 | 开 |
| 当前形态 | 背景图上传 / 清除 | PNG·JPEG·WebP·GIF（自动裁剪 + 压缩到 1920px，JPEG 0.85） |
| 布局 | 立绘高度 | 30–80vh（55） |
| 布局 | 立绘水平偏移 | −50–50px（0） |
| 布局 | 背景不透明度 | 20–100%（100） |
| 布局 | 背景模糊 | 0–12px（4） |
| 效果 | 泡泡粒子场 / 数量 / 速度 | 开；5–40（20）；30–200%（100） |
| 效果 | 锁链边框 / 装饰条 | 开 / 开 |
| 消息 | 消息文本框 / 文本框不透明度 / 文字配色 | 关；20–100%（68）；关 |
| 桌宠 | 显示 / 大小 / 锁定位置 / 重置位置 | 开；60–240px（110）；关 |

亮色与暗色的立绘、背景图分开记忆。

## 更新日志

### v2.3.1 — 2026-12-26

- **修复选中的会话标题在悬停时消失**：选中的树行标题会应用主题的渐变文字（`background-clip:text` + 透明文字色）；DSH 的 `MarqueeText` 在 hover 时把标题内部的文字 span 切成 `inline-block` 并做平移动画，导致父 span 的渐变裁剪不再覆盖被独立成层的文字，标题变成透明不可见。现在把渐变文字规则同时应用到内部 `travel` 文本 span，滚动时渐变跟随文字，标题不再消失。

### v2.3.0 — 2026-12-24

- **适配 DSH 0.4.0-alpha.1**：核对了 0.4.0-alpha.1 的升级项；主题使用的 DOM/CSS 契约（`_centerCol`、`_viewArea`、`_composerSeat`、`rightbarCol`、`data-phase`、`data-chat-flow-kind`、`data-turn-process-member`、`data-actions-reveal`，以及侧栏的 `data-sidebar-scrollport` / `data-sidebar-list-area` / `data-sidebar-workspace-header`）和 `shell.overlay`、`settings.section` 槽位在 0.4.0-alpha.1 中仍然存在。0.4 的升级项（workspace 环境模型与存储 v3、Cordis 变更、auxiliary-model、pi-ai 模型目录等）不涉及本主题使用的接口，DOM 逻辑无需修改。
- **放宽版本限制**：从 `package.json` 移除 `engines.dsh` 与不再需要的 `peerDependencies`，插件不再声明 DSH/Cordis 版本门槛，任何 DSH 版本都可以尝试加载（这是用户要求的宽松策略；未来 DSH 改动内部 DOM/类名时仍需复核）。

### v2.2.0 — 2026-12-14

- **适配 DSH 0.3.0-rc.1**：`package.json` 改用 `engines.dsh: ^0.3.0-rc.1` 声明兼容范围，移除已不参与校验的 `dsh.client.version`；槽位注册与 CSS/DOM 选择器在当前版本逐项核对。
- **修复侧边栏滚动条与滚动手感**：DSH 0.3.0 把侧栏滚轮拆分给「外层滚动区（隐藏滚动条、JS 逐次设 scrollTop，呈阶梯式）」与「工作区列表（原生滚动、到底后才显示滚动条）」。主题现在把剩余高度交给工作区列表并让它独占滚动，列表从顶部起就是原生平滑滚动并显示滚动条。
- **README 与现状同步**：删除已经不存在的「对话宽度」设置；补上欢迎文案现用实现、`背景模糊` 设置项、`engines.dsh` 与 0.3.0 路由/存储路径；移除已修复的 Ctrl+R 白屏警告与过时的「欢迎页注入已删除」说明。

### v2.1.5 — 2026-11-19

- **宽表格恢复可横向滚动**：v2.1.4 把溢出裁掉会让最后一列看不见。现在框内仍可左右滚动，但 `padding-bottom` 与 `overflow` 都被钉死，悬停不再改变盒子尺寸，所以既不会跳也不会被裁。

### v2.1.4 — 2026-11-19

- **修掉消息框内表格的悬停跳动**：DSH 自己会在 `@media (hover:hover)` 里把宽表格容器从 `overflow-x:hidden + padding-bottom:滚动条宽度` 切换成 `overflow-x:scroll + padding-bottom:0`，鼠标移进去盒子尺寸就变一次，于是表格上下跳、边界处还会来回抖。现在框内把这两个状态钉死（不滚动、不留条），行高不再变化。

### v2.1.3 — 2026-11-17

- **去掉宽表格的内层横向滚动**：v2.1.2 给框内表格加了 `overflow-x:auto`，它同时变成了纵向滚动容器，横向滚动条会随悬停改变高度、位置上下跳。现在改为表格占满框宽、单元格自动换行，不再有内层滚动条。

### v2.1.2 — 2026-11-17

- **修复消息文本框里的宽表格被裁切**：DSH 用负外边距把宽表格撑到内容列两侧的留白，进了框之后右侧会被框线切掉。现在框内的宽表格改为占满框宽并横向滚动。

### v2.1.1 — 2026-11-17

- **移除「对话宽度」设置**：这条 `max-width` 覆盖会和 DSH 自带的会话宽度调节打架，还会让右侧导航条随数值左移、低于 965px 直接消失。现在完全交给 DSH 自己的宽度调节，皮肤不再干预内容列宽度。

### v2.1.0 — 2026-11-10

- **新会话欢迎文案回来了**：`达妮娅 / 虚质科学课 · 星炬学院 /「……你来了啊。要聊什么？」`；按 hero 元素实时定位，拖侧栏后自动重新居中，发出第一条消息即消失
- **消息文本框按 Turn 分组**：一个回复一个框；思考过程（折叠卡片与展开后的命令、写入行）单独成框，卡片的标题行不再加框
- **打标不再影响布局**：内边距/外边距改挂到静态选择器，边框改用 `inset` 阴影，流式输出时不再上下跳
- **锁链边框跟随分隔条**：`ResizeObserver` 改为每次测量时重新挂到当前侧栏/中栏节点，拖分隔条、切会话后都能跟上
- **修复「锁定位置」开关无反应**：上一版误调用了已不存在的 `applyPetPosition()`，导致开关与坐标保存一起失效
- 背景模糊只作用于壁纸（0–12px 可调），立绘恢复清晰

### v2.0.0 — 2026-11-04

首个重写版：资源外链（`lib/client.js` 从 2.4 MB 降到约 62 KB）、设置页取代右下角调色板、立绘置于文字之下、桌宠可拖动并支持锁定、渲染与观察逻辑重构。

## 已知边界

- 桌面端右上角系统按钮区（最小化/关闭）的底色由官方启动参数写死，
  DOM、主进程 API、theme-color 三种方式都改不动；装饰条停靠在它左缘。
- 不声明 `engines.dsh`，因此任意 DSH 版本都会加载本插件；主题依赖的内部 DOM/类名
  仍可能随 DSH 更新变化（`_centerCol`、`_viewArea`、`_composerSeat`、`rightbarCol`、
  `data-chat-flow-kind`、`data-sidebar-list-area` 等），升级 DSH 后如需稳定使用仍应复核。
- 删除上游的「DevTools 打开时淡出立绘」；「欢迎页文案注入」已改为独立图层
  实现（见上表），不再往 React 管理的节点里写文字。
- 旧版 DSH 在桌面端用 Ctrl+R 重载渲染进程会丢掉启动载荷导致白屏；该问题已修复，
  现在可用 Ctrl+R 重载客户端。更换插件版本后若宿主代码也变了，仍请重启 DSH。

## 版权所有人

| 版权所有人 | 版权所有内容 |
|---|---|
| Kuro Games（库洛游戏） | 「鸣潮」游戏作品及达妮娅（Denia）角色形象原作 |
| Ewnscat | 皮肤覆盖层实现（CSS 配色、SVG 装饰、DOM 装饰逻辑） |
| 本 fork 维护者 | 宿主路由、设置页、桌宠拖动与锁定、分层与性能重构 |

\*背景 / 角色 / 画框素材及预览截图来自用户本地素材库。本皮肤为同人创作，与 Kuro Games 无关联。

## 许可

本仓库以上游相同的 **CC BY-NC-SA 4.0**（署名-非商业性使用-相同方式共享）发布，禁止商业性使用。署名链见 `NOTICE`。

Character "Denia" (达妮娅) and "Wuthering Waves" (鸣潮) are trademarks of Kuro Games. This skin is a fan work and is not affiliated with or endorsed by Kuro Games.
