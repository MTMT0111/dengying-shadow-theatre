# 灯影录 · 长亭递伞

这是设计书指定引擎中的第一场排练。玩家点灯穿幕，操纵主杆移步，用两只手杆起伞，躲过一阵风后贴幕交伞。舞台、双人影偶、铜扣、纸伞和三次提示音均在本地由代码生成。

## 打开工程

1. 在 Unity Hub 里添加当前的 `UnityProject` 文件夹。工程锁定 Unity 6.3 LTS 的 `6000.3.12f1` 和 URP `17.3.0`。
2. 等待首次包解析和脚本编译。打开 `Assets/Scenes/LongPavilion.unity`，按 **Play**，单击 **Game** 窗口使键盘生效。排练场已加入构建场景列表。
3. 点击「点灯」或按回车。灯亮后按 D 走到朱砂标记，A 可以回步。用 U/J 抬压前手，用 I/K 抬压后手。两根指针进入金色目标区后松键，保持 0.4 秒。墨风逼近时按住 Shift 离幕，听见风停、看到贴幕提示后松开。
4. 收场后按回车回到后台。M 控制声音。风来的时候失手，会从该次风声前重排，已走过的台步和已定住的身段都保留。

## 继续制作

| 文件 | 可调整内容 |
| --- | --- |
| `Assets/Scripts/UmbrellaRehearsal.cs` | 关卡推进、操杆阻尼、目标角度与松键判定。起伞采用相对静止姿态的前杆 70°、后杆 42°，各容许 ±12°。 |
| `Assets/Scripts/PaperStage.cs` | 后台与纸幕景片、镜头推进、胳膊关节与铜扣位置、挂伞点、三杆端点、离幕深度。运行时展开的场景节点可在 Play 中定位。 |
| `Assets/Scripts/ShadowTheatre.cs` | 键盘输入、纸幕字幕、目标角度刻度与程序音。 |
| `Assets/Resources/InkPaper.shader` | URP 纸纹、矿物色明暗。渲染配置引用官方包内的 Universal Renderer。 |

这一版 Unity 使用角度弹簧和分层网格，演一个结局。浏览器试玩里可体验的逐段动作纠偏、结局选择和戏匣收藏，仍待移植。当前手势参考值用于调手感，素材未经过皮影传承人审定。

## 验证记录

- 使用本机 Unity `6000.6.3f1` 所带的 UnityEngine、UnityEditor 程序集和 Roslyn 分别编译了运行时和编辑器脚本。两种输入编译分支都已通过。
- 在 PowerShell 中运行 `powershell -ExecutionPolicy Bypass -File Tests/CheckRehearsal.ps1` 可重跑纯 C# 流程检查。已在模拟的 30、60、120 帧/秒下通过点灯、进入与离开地标、两杆参与、松键定格、失误续演、离幕、交伞与重玩。
- 本机安装的是 `6000.6.3f1`。2026 年 12 月 3 日实测批处理启动时，授权服务报告缺少 `com.unity.editor.headless`，编辑器退出码为 198。Unity 6.3 内的场景导入、着色器编译、画面和播放器构建仍待在有编辑器授权的机器上验收。

工程版本可查阅 [Unity 6000.3.12f1 官方发布页](https://unity.com/releases/editor/whats-new/6000.3.12f1) 和 [Unity Graphics 6.3 分支的 URP 清单](https://github.com/Unity-Technologies/Graphics/blob/6000.3/staging/Packages/com.unity.render-pipelines.universal/package.json)。
