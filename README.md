# 圣诞树

点亮一棵会随颂歌闪烁的三维圣诞树：https://moonkiln.github.io/christmas-tree/

- 五首曲子都是公版圣诞颂歌，由 `src/synth.js` 合成后渲染成 `music/` 下的音频文件
- 旋律的音高对应树上的高度，每响一个音，那一圈灯会亮起来
- 树下有九个礼物盒，点一下在画面中间拆开；收下后，每件礼物会放出一种不同的魔法，九件全部收下还有大结局
- 圣诞老人偶尔会驾着雪橇飞过夜空
- 拖动旋转，滚轮或双指缩放，点击夜空放烟花

## 本地开发

```sh
npm install
npm run build            # src/ 打包成 app.js
npm run render-music     # 改了乐谱或音色后重新渲染 music/（macOS + Chrome）
python3 -m http.server   # 打开 http://localhost:8000
```

GitHub Pages 直接从 `main` 分支根目录发布，`app.js` 需要一起提交。

## 第三方

Three.js（MIT）；Pinyon Script、Noto Serif SC 字体子集（SIL OFL 1.1）。

## 跨年页（2027/）

https://moonkiln.github.io/christmas-tree/2027/

按访客设备的本地时间倒数到 2027 年零点：数字炸开成 2027、烟花、天灯，最后是新年的第一次日出。零点前可以彩排，零点后可以重温。
源码在 `src/newyear/`，用 `npm run build:2027` 打包，`npm run render-music:2027` 重新渲染音乐（《友谊地久天长》）。
