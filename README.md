# C 练习室

**[打开在线练习室](https://whisper-creater.github.io/c-practice-lab/)**　·　[手机扫码](https://whisper-creater.github.io/c-practice-lab/online-qr.png)

手机和电脑都能直接刷题、看指针图解、写 C 程序和跑测试，无需安装或登录。网页版使用内置提示、解析和同类题。需要离线练习或 DeepSeek 加练，可以使用 Windows 版。

[下载 Windows x64 免安装包](https://github.com/Whisper-creater/c-practice-lab/releases/latest/download/C-Practice-Lab-Windows-x64.zip)　·　[查看发行说明](https://github.com/Whisper-creater/c-practice-lab/releases/latest)　·　[从源码运行](#从源码运行)

**14 个专题，724 道题。** 包含 324 道主练、324 道配套同类题和 76 道编程题。编程题提供 412 组测试用例。

主练包含 130 道学习通作业题、6 道教材原题整理、43 道例题与习题改编和 145 道专项练习。进入专题后，可以按来源、题型和难度筛选。学习通中有 10 道与教材重合，两种来源都能找到，题库只计一次。标为「作业校订」的题目可在解析中对照原文与平台答案。

![C 练习室的知识点列表、难度筛选和编程入口](docs/home.png)

## 开始练习

1. 在浏览器中打开 [724 题网页版](https://whisper-creater.github.io/c-practice-lab/)。建议固定使用同一个浏览器，进度保存在当前浏览器，不跨设备同步。
2. 选一个知识点。选错时先看「错在哪里」，再点「练同类题」验证自己的理解。易错题可以按难度筛选，错题本和今日复习会跟着答题记录更新。
3. 想动手写程序，点「写代码」。点「运行样例」或按 `Ctrl + Enter` 运行当前输入，点「提交自测」检查全部样例。网页版首次运行时才加载约 38 MB 的编译器，建议使用 Wi-Fi。自测按空白分隔并比较输出，算法、复杂度和内存释放仍需自己检查。

使用 Windows 版时，请完整解压 ZIP，双击 `启动刷题.cmd` 并保留启动窗口，浏览器会打开 [本机练习室](http://127.0.0.1:5191/)。网页版和 Windows 版分别保存进度。

## 用十道题复习

首页「推荐短练」每轮最多 10 题，沿用你选的难度和「易错题」筛选。先复习到期题，再练上次没答对或答对但标了「不确定」的题。还有空位时，从练得少的专题补新题。同一主练和它的变式每轮只选一道，交卷后可以再练同类题。

刷新页面或返回首页后可以继续本轮，题号、草稿和「不确定」标记都保存在当前浏览器。开始另一组练习会替换当前一轮，已经提交的记录仍保留。跳题后在末题点「补答漏题」即可回到第一道未答题。全部提交后点「完成练习」，可以只重练答错和答对但不确定的题。

直接打开 `C语言刷题.html` 也能刷题和编程。请保留相邻的 `03_代码` 目录，首次运行程序时会从中加载 Clang 和 WASI。浏览器推荐使用近期版本的 Chrome 或 Edge。

## 试试指针图解

在首页点「指针 → 看图解」，逐步执行 `*p++` 和 `(*p)++`，观察指针的位置和数组里的值分别在哪一步变化。单向链表图解可以逐步查看插入、删除首结点和连续删除。排序练习能逐趟查看数组变化。

![逐步执行指针自增，跟踪数组内容和指针的位置](docs/pointer.png)

## 可选的 DeepSeek 助教

从本机服务进入，点首页右上角「API Key」，填入自己的 [DeepSeek API Key](https://platform.deepseek.com/api_keys)，选择「本页使用」。填写时不会调用模型。页面输入的 Key 只保存在内存中，刷新或关闭页面后清除。

| 操作 | 数据去向 |
| --- | --- |
| 答题、看解析、练内置同类题、运行 C 程序 | 在本机完成，无需 Key |
| 交卷后点「DeepSeek 再出一题」 | 发送主练题、解析、内置变式和最多三道近期生成题的题干与代码，生成一道同考点单选题 |
| 向助教发送追问 | 发送本题、作答和最近 15 条消息。编程追问还会附上当前代码和运行反馈 |

AI 调用由所填 Key 的账户[按用量计费](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)。模型给出的答案和解析可能有误。请勿在题目、对话或代码里粘贴密钥及个人信息。

进度、错题、收藏、生成题、草稿和对话保存在当前浏览器。直接打开的 HTML 与本机网址分别保存记录。清除网站数据会删除这些记录。

从 v1.0 升级时，关闭旧的启动窗口，解压到新目录后启动。请用原浏览器访问同一地址。相同题号的进度沿用。替换的 4 组主练与变式、8 道编程题使用新编号。旧版独有的「均分行程用时」和「读取电子钟」可在 [v1.0.0](https://github.com/Whisper-creater/c-practice-lab/releases/tag/v1.0.0) 中查看。

## 从源码运行

开发环境使用 Node.js 24 和 Python 3.13。以下命令适用于 Git Bash。请在独立 Python 环境中运行。

```sh
git clone https://github.com/Whisper-creater/c-practice-lab.git
cd c-practice-lab
python -m pip install -r requirements.txt
cd 03_代码/网页
npm ci --ignore-scripts
npm run build
python -B -X utf8 server.py --open
```

本机服务仅监听 `127.0.0.1`，默认端口为 `5191`。从源码启动时可以用环境变量 `DEEPSEEK_API_KEY` 设置默认 Key，页面输入优先。Windows 免安装包只使用页面填写的 Key。不要将密钥写进源码或提交到仓库。

### 检查与打包

在 `03_代码/网页` 中运行 `npm run pages` 可单独构建静态站点，输出到 `pages-dist/`。推送题库或网页代码到 `main` 后，[Pages 工作流](.github/workflows/pages.yml) 会检查题库、构建并发布站点。静态站点不依赖 Python 服务。

仍在 `03_代码/网页` 目录下执行。AI 测试模拟上游响应，不会调用付费接口。

```sh
npm run check
npm test
python -B -X utf8 check_bank.py
python -B -X utf8 check_ai.py
python -B -X utf8 package_share.py
```

`npm test` 会构建页面、检查离线判分，并用实际的 Clang Worker 编译参考程序、运行题库用例。打包脚本首次运行会从 python.org 下载嵌入版 Python，核对 SHA-256 后在仓库根目录生成 `C-Practice-Lab-Windows-x64.zip`。

### 添加练习

- [主练和同类题](02_题库/同类练习/公开练习.json) 按题号关联记录。每道主练的 `variant` 定义一道内置同类题，`mistakes` 可以按错误答案解释具体误区。
- [编程题](02_题库/编程练习/公开编程.json) 包含中英文题面、参考代码和测试用例。新增题目时请准备至少四组输入输出及提示。
- [专题配置](复习配置.json) 定义知识点、推荐程序和易错标记。题目的 `group` 对应专题 `id`。修改已有题面时请保留原题号。

## 许可与致谢

项目代码采用 [Apache License 2.0](LICENSE)。判分、复习调度和追问上下文复用了 [HKUDS/DeepTutor](https://github.com/HKUDS/DeepTutor/tree/37d9d984683e014a17c01751baf391dbe2933eec) 的部分模块。浏览器编译使用 [@live-codes/clang-wasm](https://www.npmjs.com/package/@live-codes/clang-wasm)，编辑器使用 [CodeMirror](https://codemirror.net/)。第三方组件保留各自的许可，详见 [NOTICE](NOTICE) 和发行包内的许可文件。

题库中的课程作业及教材内容保留来源标注，代码许可不代表对这些第三方材料的再授权。题库中的「蓝书」指吉根林、陈波主编的《C语言程序设计实践教程》，「橙书」指 Paul Kelly、苏小红著的《双语版 C 程序设计（第 3 版）》。仓库不含教材 PDF 或课程账号数据。
