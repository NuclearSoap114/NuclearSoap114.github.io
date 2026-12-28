# NuclearSoap 的博客

[进入博客](https://nuclearsoap114.github.io/) · [首页全图](https://nuclearsoap114.github.io/?home) · [算法路线](https://nuclearsoap114.github.io/algorithm/) · [全部笔记](https://nuclearsoap114.github.io/notes/) · [Chirpy 阅读版](https://nuclearsoap114.github.io/chirpy/)

主站基于 Fuwari 和 Astro。欢迎页可以直接进入全图，也可以播放光标搭建动画。初始声音为开，播放和重播都沿用本次的选择。原版脚本为 `swarm-rebuild.js`，博客适配版为 `swarm-blog.js`，来源见 [版本记录](experiments/fuwari/public/vendor/swarm-rebuild-source.txt)。

## 从图里找一篇笔记

每个点对应一篇公开笔记。蓝线连接先修关系，橙色星号代表有动手演算的笔记。鼠标移近可以查看专题和篇名。手机上先点学科，再点专题或直接查标题。点击目录行尾的连线图标可看学习顺序。

- [算法与竞赛](https://nuclearsoap114.github.io/stars/?area=algo) 把数据结构和算法放在同一张图上。
- [迷宫 BFS](https://nuclearsoap114.github.io/stars/?star=maze&order=1) 展示如何从目标倒查先修。沿这条路线进入文章，文末的“接着读”会保留目标。
- [算法路线](https://nuclearsoap114.github.io/algorithm/) 按章节排列。每章有一道自测和两道外站练习。点序号或文末按钮标记已读。再次打开路线时，页首的“上次标记”会带你回到最近勾选的那篇。进度只保存在当前浏览器。

## 本地运行

用 Node.js 22、pnpm 9.14.4 和 Python 3。在仓库根目录执行以下命令。

```sh
pnpm --dir experiments/fuwari install --frozen-lockfile
npm ci --prefix experiments/chirpy --no-audit --no-fund
npm run build
npm run check
npm --prefix experiments/chirpy run check
npm run preview
```

访问 [本地首页](http://127.0.0.1:4173/?home)。构建会生成全文索引和两套站点，并执行 `npm run check:sky`。这个检查直接读取 `dist/`，核对笔记覆盖、先修顺序、专题布局、练习链接和文末导航。单独开发 Astro 页面可以运行 `pnpm --dir experiments/fuwari dev`。全文检索请用构建后的预览验证。

## 维护内容

以下路径相对于 `experiments/fuwari/src/`。

| 想改的内容 | 文件 |
| --- | --- |
| 站点信息、菜单、关于页 | `config.ts`、`content/spec/about.md` |
| 欢迎页与动画 | `components/WelcomeGate.astro`、`styles/welcome.css`、`../public/swarm-loader.js` |
| 首页排版与星点布局 | `pages/index.astro`、`components/BookAtlas.astro`、`scripts/star-layout.ts` |
| 学科、专题及标题别名 | `data/shelves.ts`、`data/sky/*.json`、`utils/atlas.ts`、`utils/lesson-terms.ts` |
| 章节、章末自测和练习 | `data/course.json`、`data/checkpoints.json`、`data/drills.json` |
| 文章内演算 | `data/activities.ts`、`labs/`、`components/StudyLab.astro` |
| 博客记录和其他文章 | `content/posts/`，格式见 `markdown-extended.md` |

新增笔记放在 `content/notes/`。保留已有文件和 slug 能让旧链接继续使用。填好 `title`、`series`、`subject`、`section` 和 `order`，核对可公开的内容后再设 `public: true`。站点会把每篇公开笔记放进所属学科。算法保留“算法、tricker、题解、学习”四种分类，算法路线另按学习顺序排章。

要接入先修图，在 `data/sky/` 里登记稳定的 ID、slug、短标题和查找别名。`needs` 的每个键是前置文章的 ID，值写明这一步会用到什么。能独立阅读的笔记不用加线。算法文章还需把 ID 放到 `data/course.json` 对应章节中，排在所有先修之后。正文中借用的概念、题目或资料请附直达来源。

这是公开仓库。即使使用 `draft: true` 或省略 `public`，提交的源文件仍可被查看。私有笔记、目标、日记、联系方式备份和未授权参考附件均留在仓库外。

## 发布

推送到 `main` 后由 GitHub Actions 构建并部署到 GitHub Pages。构建结果写入 `dist/`，无需提交。Chirpy 沿用自己的首页和阅读样式，文章正文取自同一次构建。`public/preview/fuwari/` 保留历史预览。仓库根目录的旧 `content/`、`site.json` 和静态页不参与主站内容生成。
