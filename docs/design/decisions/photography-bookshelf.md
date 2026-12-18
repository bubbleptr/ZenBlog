# 摄影页（Photobook Bookshelf & Reader）：决策记录

- 日期：2026-12-16
- 参考：Elsewhere（`@z1hanhuang` 独立旅行摄影集网站设计语言）与 `DESIGN.md` v3「书桌」系统
- 实施：`src/features/photography/`、`src/pages/photography.astro`、`src/pages/photography/[slug].astro`（及 `/zh/` 镜像路由）

## 选定结构：书架 → 跨页翻阅 → 暗房 Lightbox

1. **内容模型从单图改为「画册（Book / Series）」**：一本游记或一组主题摄影对应 `src/content/photography/` 下一个 `.md` 文件（含 `issue`、中英双语 `title`/`theme`/`note`/`location`、`dateRange`、`cover` 与 `photos[]`）。既匹配「按组旅游拍照」的整理方式，也预留了 `theme`、`note` 与单张 `caption` 文字槽位，未来图文混排无需改表结构或先造批处理脚本。
2. **三层阅读体验**：
   - **书架与目录（`/photography`）**：保留站点顶栏，隐藏页脚。桌面端默认为斜向 3D 书架，静态热区与 3D 渲染节点解耦，并用帧率无关指数阻尼（`tau = 77ms`）驱动抽出与邻书让位；右上角可切换 `书架 / 目录`，移动端默认使用目录流。
   - **跨页翻阅（`/photography/[slug]`）**：隐藏顶栏与页脚，桌面端在暖灰/深墨台面上展开 `400:260` 纸质双页（`title` 扉页、`panoramic` 跨中缝全景、`bleed` + `inset` 非对称跨页、`inset-pair` 与单页），支持中轴 3D 翻页动画、键盘左右键、触摸滑动与 `选片索引` 抽屉；移动端自动切为单页浏览。
   - **暗房 Lightbox（`DarkroomLightbox`）**：点击跨页中的任意照片进入 `#191918` 暗房模式，可展开右侧 EXIF 信息抽屉（时间、地点、相机镜头、曝光参数、像素尺寸与附注）。

## 对 `DESIGN.md` v3 的显式破例

- **封面多段意象渐变**：`DESIGN.md` §6 禁止普通组件使用渐变装饰。本次为摄影画册封面（桌上的实体印刷物）显式放开 10 组自然意象多段渐变预设（`mist`、`morning`、`dusk`、`sea`、`moss`、`rain`、`coast`、`silver`、`sunset`、`snow`）及可选自定义 `gradient`，并据此自动/显式选择深浅文字墨色。该放开仅限摄影画册封面与目录缩略封皮，不进入文字层或站点其它模块。

## 技术选型：纯 CSS 3D 替代 WebGL / Three.js

- 书架使用 CSS `perspective` + `preserve-3d` + `requestAnimationFrame` 指数阻尼控制每本书的 `translate3d` / `rotateY` / `rotateX` / `scale`，零新增 3D 引擎包体积，封皮衬线标题与明暗主题切换保持矢量锐利与原生地位，4–20 本规模下性能与可维护性明显优于引入 Three.js。
- 暂不实现 `300PPI` 印刷版 PDF 导出与本地批量导入 CLI，待照片与文字内容形态稳定后再按需补充。
