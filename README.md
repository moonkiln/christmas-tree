# 圣诞树

点亮一棵会随颂歌闪烁的三维圣诞树：https://moonkiln.github.io/christmas-tree/

- 音乐由 Web Audio 实时合成，五首曲子都是公版圣诞颂歌
- 旋律的音高对应树上的高度，每响一个音，那一圈灯会亮起来
- 拖动旋转，滚轮或双指缩放，点击夜空放烟花

## 本地开发

```sh
npm install
npm run build            # src/ 打包成 app.js
python3 -m http.server   # 打开 http://localhost:8000
```

GitHub Pages 直接从 `main` 分支根目录发布，`app.js` 需要一起提交。

## 第三方

Three.js（MIT）；Pinyon Script、Noto Serif SC 字体子集（SIL OFL 1.1）。
