---
title: '博客搭建笔记'
published: 2026-11-06
description: '主题、部署和光标动画的实现记录。'
image: ''
tags: [博客搭建, 交互设计]
category: '博客记录'
draft: false
---

## 主题与部署

博客使用 [Astro](https://astro.build/) 和 [Fuwari](https://github.com/saicaca/fuwari)，通过 GitHub Pages 发布。主站用了纸白和陶土橙。欢迎页和横幅是 Patrick Myers 在[大沙丘国家公园](https://www.nps.gov/grsa/planyourvisit/photography.htm)拍的同一张照片，切到深色模式时，正文底色会变成炭灰。

首页放几篇精选笔记，完整目录按知识主题分类。正文使用 Markdown，支持公式和代码高亮，也可以通过站内搜索查找内容。

## 光标搭建动画

动画基于 [Swarm Rebuild](https://github.com/DhvanilPatel/swarm-cursors) 原版代码，移植到网页中运行，不需要安装浏览器扩展。它的视觉来源是 [Joel Califa 的 Swarm](https://califa.github.io/swarm-site/)。

光标会绘制卡片轮廓、放入图片，再逐步呈现文字。初始有 18 个光标，繁忙时会增加，最多 48 个。这些都是动画元素，不代表在线访客。

移植到博客后，主要调整了这些地方：

- 增加欢迎页。点击进入后才开始播放，音效默认开启，也可以先选择静音。
- 等动画准备好再淡出欢迎页，避免中间闪出完整页面。
- 调整手机端控制栏，让按钮能完整显示。
- 动画结束后，光标散开并淡出，不再跟随鼠标。
- 右下角保留重播按钮，沿用上一次的声音选择。

## 播放控制

播放时可以切换 1×、2×、3× 速度，也可以开启自动导览，让页面随动画向下滚动。

想直接阅读，点击控制栏的关闭按钮，或者按 Esc。站内跳转不会重新弹出欢迎页；需要再看时，点击“重播动画”即可。

正文预先生成，动画只负责呈现效果。关闭 JavaScript 也能阅读文章。
