# 小梅的超超超～极可爱的小宠物

> （我不许任何人说它丑）

一个纯前端的像素风宠物养成小游戏。开局可以选**大熊猫**或**小浣熊**，
喂它、给它洗澡、哄它睡觉、陪它玩三个小游戏、赚竹币买装扮，看它从幼年长成成年。

**没有任何图片和音频资源**——所有像素画和 8-bit 音效都是代码实时生成的，
界面上一个 emoji 都没有，图标全是手绘像素图。
整个游戏就是几个静态文件，扔到 GitHub Pages 上就能玩。

## 玩法

| | |
|---|---|
| **五项状态** | 饱食、心情、精力、清洁会随真实时间下降；亲密度只涨不跌 |
| **喂食** | 5 种食物，每种宠物有自己的最爱（喂对了心情和亲密度加成） |
| **洗澡** | 清洁拉满。大熊猫喜欢洗澡，小浣熊……不太喜欢 |
| **睡觉** | 快速回复精力，睡觉时房间会暗下来 |
| **摸摸头** | 直接点画面里的宠物；点别的地方它会走过去看看 |
| **小游戏** | 接竹笋（反应）、熊猫快跑（跳跃）、记忆竹灯（记忆），赢竹币 |
| **商店 / 衣橱** | 6 件装扮：斗笠、围巾、蝴蝶结、墨镜、花环、小金冠，会真的画在身上 |
| **成长** | 亲密度升级，幼年 → 少年 → 成年，体型跟着变大 |
| **成就** | 14 个成就 |
| **其它** | 每日签到、昼夜变化（跟着你的系统时间）、生病与吃药、离线时间结算（最多 10 小时） |

进度存在浏览器的 localStorage 里，换设备不会同步。

**快捷键**：`F` 喂食 · `B` 洗澡 · `P` 玩耍 · `S` 睡觉 · `Esc` 关闭 ·
小游戏里 `← →` 移动、`空格` 跳、`1~4` 选灯笼。手机上直接拖动 / 点击。

## 本地试玩

直接双击 `index.html` 就能玩（不需要服务器、不需要构建）。
想用本地服务器的话：

```bash
python3 -m http.server 8000    # 然后打开 http://localhost:8000
```

## 部署到 GitHub Pages

1. 把这个目录推到一个 GitHub 仓库：

   ```bash
   git init
   git add .
   git commit -m "小梅的小宠物"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```

2. 仓库页面 → **Settings** → 左侧 **Pages** →
   Source 选 **Deploy from a branch**，Branch 选 `main` / `(root)` → Save。

3. 等一两分钟，打开 `https://<你的用户名>.github.io/<仓库名>/` 即可。

所有路径都是相对路径，放在子目录下也能正常工作。

## 文件结构

```
index.html          页面结构
style.css           界面样式（像素风 UI）
js/pixel.js         低分辨率像素画布工具（椭圆、三角、弧线、迷你字体…）
js/audio.js         WebAudio 合成的 8-bit 音效
js/sprites.js       所有像素画：两种熊猫、房间、道具、装扮、粒子
js/state.js         数值 / 经济 / 等级 / 成就 / 存档
js/minigames.js     三个小游戏
js/main.js          主循环、渲染、界面、输入
tools/              开发用工具（部署时可以删掉，不影响游戏）
```

游戏画面是 160×120 的逻辑像素，按整数倍放大，所以在任何屏幕上都是硬边像素。

## 开发工具

`tools/` 里的三个脚本用 Node 跑（不需要装任何依赖）：

```bash
node tools/smoketest.js              # 数值逻辑 + 三个小游戏的无头测试
node tools/domtest.js                # 用迷你 DOM 把主流程整个跑一遍
node tools/render.js out.png sheet   # 把精灵图渲染成 PNG，直接看画得对不对
node tools/render.js out.png room 21 # 渲染房间（21 = 晚上 9 点）
node tools/preview.js giant          # 在终端里用字符画看精灵
node tools/bundle.js 单文件版.html    # 把所有文件打包成一个 html，双击即玩
```

改了 `sprites.js` 之后用 `render.js` 看一眼，改了逻辑之后跑一下两个测试，很方便。
