# AAA-Lab 网站开发约定

本约定适用于整个仓库。每次修改网站时，默认完成本地开发、验证和预览，随后等待用户审阅。

## 修改前确认分支

- 先运行 `git branch --show-current` 和 `git status --short --branch`，确认当前分支和已有改动。
- **所有网页修改只能在 `feature/website-update` 分支进行。** `main` 是生产分支，禁止直接在其上编辑网站。
- 若当前分支不符，确认可以安全切换后执行 `git switch feature/website-update`，再次核对分支后再编辑。若目标分支不存在或无法安全切换，先说明情况并请用户确认处理方式。
- 保留用户已有的未提交改动和未跟踪文件。不要为切换分支而强制覆盖、重置或清理工作区。

## 本地预览与验证

1. 先检查 [本地预览](http://localhost:5173/) 是否正在提供当前工作区的文件。已有服务可用时直接复用。若端口空闲，在仓库根目录运行 `python -m http.server 5173 --bind 127.0.0.1`。若端口被其他服务占用，使用空闲端口并更新预览链接，不要终止其他服务。
2. 在浏览器中刷新并检查所改面板的中英文版本，核对文字、排版、图片、动画和前后翻页。检查桌面 Deck 和窄屏 Flow 布局。涉及动画时额外检查反向切步、离开后返回及 `?rm=1` 减少动效模式。
3. 按需使用 `dev/harness.html` 和 `dev/` 下的审查脚本。单图调试完成后，在完整网站上复验。修改中文文案时按 `tools/build-cjk-subset.py` 的说明重建并检查中文标题字体。

## 每次修改后的交付

- 概述修改内容、涉及的文件、实际检查结果和未验证项。
- **提供可点击的中英文本地预览链接**，使用实际运行的端口和对应面板的锚点。验证链接可访问，并在用户审阅期间保持预览服务运行。若无法启动或验证，说明具体原因。
- 同时提供对应的线上页面供对比。以第 08 屏系统架构为例，提供[本地英文](http://localhost:5173/?lang=en#system)、[本地中文](http://localhost:5173/?lang=zh#system)、[线上英文](https://aaalab-uk.github.io/AAA-Lab/?lang=en#system)和[线上中文](https://aaalab-uk.github.io/AAA-Lab/?lang=zh#system)。其他面板使用 `index.html` 中实际的 `section` ID。

## 提交与发布权限

- **未经用户明确确认，不得执行任何分支的提交（`git commit`）、推送（`git push`）或合并（`git merge`），包括通过 GitHub 合并 PR 到 `main`。**
- 远端 `main` 更新会触发 `.github/workflows/pages.yml` 自动部署。未经用户明确确认，不得更新 `main`、手动触发 GitHub Pages 部署或通过其他途径发布网站。
- 只执行用户明确授权的操作。确认视觉效果不等于授权提交，允许提交也不自动授权推送、合并或发布。
