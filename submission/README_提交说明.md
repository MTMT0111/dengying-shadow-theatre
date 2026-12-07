# 2026 WKU Game Lab Game Jam 提交材料

**截止：2026-12-10 17:00**（Game Jam 说明写的是 5pm；WKU 在温州，按北京时间理解，务必提前）
**收件：xukediebian@gmail.com**

## 文件清单

| 文件 | 用途 |
| --- | --- |
| `Dengying_GameJam_Submission_Packet.pdf` | **合并版 4 页**：封面 + 2 页游戏说明 + 1 页 AI 声明。按“one file”要求，优先附这个。 |
| `Dengying_GameJam_Submission.pdf` | 正文 3 页（封面 + 2 页），单独提交/备份用。 |
| `Dengying_AI_Use_Statement.pdf` | AI 使用声明 1 页，单独提交/备份用。 |
| `email_draft.txt` | 邮件正文草稿，直接复制到邮件客户端。 |
| `src/` | HTML/CSS 源文件，改完运行 `python build.py` 重新生成。 |
| `assets/` | 封面与游戏截图。 |

## 发送前必须确认

1. **签名**：AI 声明最后一页已按你提供的四张签名图填入：李永志、李笑涵、黄子婧、李沐彤，日期统一为 2026.12.8。发送前请核对签名与本人一致；如需重签，替换 `assets/signatures/` 下对应 PNG 后运行 `python build.py`。
2. **AI 类别勾选**：声明第 4 页目前勾选的是 **Main competition**（生成式 AI 作为辅助工具，团队主导）。如果团队认为“大部分或全部游戏由生成式 AI 完成”，请改勾 **AI-Assisted Game category**；按规则该类别不能参加主竞赛评审，但会进入单独的 AI 类别。请团队务必确认后再发。
3. **团队名与联系人**：封面为 `灯影录制作组 (Lantern Repertoire Studio)`，联系人 `李永志 1337958@wku.edu.cn`。如需改动，编辑 `src/submission.html`，再运行 `python build.py`。
4. **Demo 链接**：提交材料使用已更新的 GitHub Pages 链接（`https://mtmt0111.github.io/dengying-shadow-theatre/`）。Vercel 镜像这次没有自动更新，可能仍停在旧构建，以 GitHub Pages 为准。发送前打开链接，确认山水戏图左上角出现「主题 · 光 LIGHT」牌，并且能进入七折戏。
5. **主题要求**：封面团队名下方已写 `Theme: Light (光)`；游戏内地图左上角有「光」主题牌与主题句。Game Jam 要求主题在封面和游戏中都出现，这两处都已覆盖。
6. **one file**：如果邮件系统不接受 4 页合并版，可把两个 PDF 打成一个 zip 作为唯一附件；不要只发图片或链接。

## 重新生成

```bash
cd submission
python build.py
```

需要本机安装 Google Chrome（脚本使用 headless Chrome 打印 PDF）与 PyMuPDF。

## 与文脉新生黑客松报名表的关系

文脉新生报名表里的团队名是「串飞了」，在线试玩与仓库在 `MTMT0111` 名下。本次 Game Jam 封面按你的要求使用「灯影录制作组」；两者不冲突，但请确保 Game Jam 的报名/队伍信息与实际一致。
