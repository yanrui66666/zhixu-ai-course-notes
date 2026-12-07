(() => {
  "use strict";

  const STORAGE_KEY = "zhixu-ai-notes-v1";
  const DB_NAME = "zhixu-ai-notes";
  const DB_STORE = "files";
  const MAX_FILE_SIZE = 20 * 1024 * 1024;
  const SUPPORTED_EXTENSIONS = ["doc", "docx", "pdf", "xls", "xlsx", "csv", "txt", "md", "ppt", "pptx"];
  const CATEGORIES = ["人工智能理论", "工具实践", "开发协作", "工作流与自动化", "提示词工程", "项目复盘", "其他"];
  const CATEGORY_STYLES = {
    人工智能理论: { tone: "", accent: "green", wash: "#e3efe7" },
    工具实践: { tone: "amber", accent: "amber", wash: "#faeddc" },
    开发协作: { tone: "blue", accent: "blue", wash: "#e7f0f6" },
    工作流与自动化: { tone: "rose", accent: "rose", wash: "#faeae7" },
    提示词工程: { tone: "blue", accent: "blue", wash: "#e7f0f6" },
    项目复盘: { tone: "rose", accent: "rose", wash: "#faeae7" },
    其他: { tone: "", accent: "green", wash: "#e3efe7" },
  };
  const VIEW_META = {
    dashboard: { title: "学习总览", eyebrow: "MY LEARNING SPACE" },
    notes: { title: "课程笔记", eyebrow: "COURSE NOTES" },
    materials: { title: "课件资料", eyebrow: "STUDY MATERIALS" },
    map: { title: "知识地图", eyebrow: "KNOWLEDGE MAP" },
  };

  let activeView = "dashboard";
  let noteFilter = "全部";
  let materialFilter = "全部";
  let noteLayout = "grid";
  let searchQuery = "";
  let pendingFiles = [];
  let lastFocusedElement = null;
  let state = loadState();

  const contentRoot = document.querySelector("#app-content");
  const modalRoot = document.querySelector("#modal-root");
  const toastRoot = document.querySelector("#toast-region");
  const sidebar = document.querySelector("#sidebar");
  const sidebarScrim = document.querySelector(".sidebar-scrim");
  const searchInput = document.querySelector("#global-search");

  function icon(name) {
    return `<svg aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function uid(prefix = "id") {
    if (window.crypto?.randomUUID) {
      return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function escapeHtml(value = "") {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function buildSupplementalNotes(now = Date.now()) {
    const githubNote = {
      id: "note-github-tutorial",
      title: "GitHub 使用教程：从仓库到 Pull Request",
      category: "开发协作",
      tags: ["GitHub", "Git", "版本控制", "Pull Request"],
      content:
        "一、先分清 Git 与 GitHub\n" +
        "Git 是本地版本控制工具，负责记录文件的每次变化；GitHub 是托管 Git 仓库的在线协作平台。可以理解为：Git 管版本，GitHub 管协作与共享。\n\n" +
        "二、五个核心概念\n" +
        "1. 仓库 Repository：一个项目的文件、历史记录与协作空间。\n" +
        "2. 提交 Commit：一次被记录下来的修改，应搭配清晰的提交说明。\n" +
        "3. 分支 Branch：从 main 等现有分支创建的独立工作线，用来隔离新功能或实验。\n" +
        "4. 拉取请求 Pull Request（PR）：提议把某个分支的修改合并到目标分支，并邀请他人审查。\n" +
        "5. Fork：把别人的仓库复制到自己的账号下，适合参与没有写权限的开源项目。\n\n" +
        "三、网页版入门流程\n" +
        "第 1 步：创建仓库。登录 GitHub，新建 Repository，填写名称和说明，选择 Public 或 Private，并初始化 README。\n" +
        "第 2 步：创建分支。在仓库的代码页面切换分支，创建 readme-edits 或 feature/update-notes。\n" +
        "第 3 步：修改并提交。编辑文件，写清本次修改是什么、为什么修改，然后提交到新分支。\n" +
        "第 4 步：发起 Pull Request。选择来源分支和目标分支，查看差异，填写标题与变更说明。\n" +
        "第 5 步：审查与合并。检查文件和提交记录，与协作者讨论反馈；确认无误后合并到 main，并安全删除已合并分支。\n\n" +
        "四、本地 Git 常用流程\n" +
        "git clone <仓库地址>\n" +
        "git status\n" +
        "git switch -c feature/update-notes\n" +
        "git add .\n" +
        'git commit -m "feat: 更新课程笔记"\n' +
        "git push -u origin feature/update-notes\n" +
        "随后回到 GitHub 创建 Pull Request，完成审查和合并。\n\n" +
        "回到主干并同步：\n" +
        "git switch main\n" +
        "git pull --ff-only\n" +
        "git switch -c feature/next-task\n\n" +
        "五、必须养成的安全习惯\n" +
        "- 永远不要把 API Key、密码、令牌或 .env 文件提交到公开仓库。\n" +
        "- 使用 .gitignore 排除依赖目录、构建产物、密钥和本地配置。\n" +
        "- 提交前运行 git status 和 git diff，确认没有误加文件。\n" +
        "- 不要对共享分支随意 force push；遇到冲突先理解双方修改，再手工解决。\n" +
        "- 提交信息写清目的，PR 说明应包含背景、变更内容和验证方式。\n\n" +
        "六、建议练习\n" +
        "创建一个 hello-world 仓库，依次完成：新建分支 → 修改 README → 提交 → 发起 PR → 合并 → 删除分支。第二天再从本地命令行重复一次完整流程。\n\n" +
        "参考：GitHub Docs · Hello World（docs.github.com）",
      summary: [
        "Git 负责本地版本记录，GitHub 负责远程托管、协作和代码审查。",
        "标准协作流程是：创建仓库 → 新建分支 → 提交修改 → 发起 Pull Request → 审查并合并。",
        "本地开发常用 clone、status、switch、add、commit、push 和 pull，每次修改最好在独立分支完成。",
        "Pull Request 是合并前的讨论与审查入口，提交信息和 PR 描述应说明背景、变更与验证方式。",
        "绝不能提交密钥、密码或 .env 文件，提交前要用 git status 和 git diff 检查内容。",
      ],
      favorite: false,
      createdAt: new Date(now - 20 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 13 * 60 * 1000).toISOString(),
    };

    const skillsNote = {
      id: "note-codex-skills-tutorial",
      title: "Codex Skills 使用教程：把重复工作变成技能",
      category: "工作流与自动化",
      tags: ["Codex", "Skills", "SKILL.md", "工作流"],
      content:
        "一、什么是 Skill\n" +
        "Codex Skill 是把某类任务的流程、知识和可复用资源打包在一起的工作说明。最小的 Skill 是一个包含 SKILL.md 的目录；目录中还可以按需放置 scripts/、references/ 和 assets/。\n\n" +
        "二、Skill 的基本结构\n" +
        "my-skill/\n" +
        "├── SKILL.md\n" +
        "├── scripts/      可选：可执行脚本\n" +
        "├── references/   可选：详细参考资料\n" +
        "└── assets/       可选：模板、图片等素材\n\n" +
        "SKILL.md 开头包含 YAML 元数据：\n" +
        "---\n" +
        "name: note-organizer\n" +
        "description: 将课程原始笔记整理为结构化、可检索的课程笔记\n" +
        "---\n\n" +
        "其中 name 和 description 是 Codex 判断是否调用 Skill 的关键信息。描述应具体说明“能做什么”和“什么时候应该使用”，避免过宽或含糊。\n\n" +
        "三、一个清晰的技能正文\n" +
        "# 课程笔记整理\n" +
        "## 输入\n" +
        "- 原始课程笔记；可选：课程名称、章节、目标读者。\n\n" +
        "## 工作流\n" +
        "1. 识别章节、概念、步骤、示例和待办事项。\n" +
        "2. 保留原意，删除重复表达。\n" +
        "3. 按“概念 → 方法 → 示例 → 检查清单”重组。\n" +
        "4. 生成一句话摘要和 3–5 个重点。\n\n" +
        "## 输出\n" +
        "- 使用 Markdown；术语前后保持一致；不编造原始资料中没有的事实。\n\n" +
        "## 质量检查\n" +
        "- 是否覆盖所有关键概念。\n" +
        "- 是否区分事实、步骤和个人观点。\n" +
        "- 是否明确资料不足的地方。\n\n" +
        "四、如何安装与使用\n" +
        "1. 用户级 Skill：放入 Codex 的技能目录，通常位于 ~/.codex/skills。\n" +
        "2. 项目级 Skill：放入代码仓库的 .agents/skills/<skill-name>/SKILL.md，随项目一起版本管理。\n" +
        "3. 新建或安装后，重新加载 Codex，让可用技能列表刷新。\n" +
        "4. 在任务中直接描述目标；也可显式写出技能名称，减少误触发。\n" +
        "5. 测试时使用真实但脱敏的样例，检查触发条件、执行步骤和最终产物。\n\n" +
        "五、适合制作成 Skill 的任务\n" +
        "- 固定格式的课程笔记、周报或会议纪要。\n" +
        "- 代码审查清单、发布前检查和回归测试。\n" +
        "- 从指定数据源生成报告或图表。\n" +
        "- 企业或项目特有的规范、模板与工具流程。\n\n" +
        "六、设计原则\n" +
        "- 一个 Skill 解决一类稳定任务，不要在描述中塞入所有场景。\n" +
        "- 主文件只保留必要步骤，详细资料放到 references/，需要时再读取。\n" +
        "- 脚本只在能提高确定性时使用，并说明输入、输出和失败处理方式。\n" +
        "- 不要在 Skill 中硬编码 API Key、密码或个人信息。\n" +
        "- 给 Skill 写测试样例，把成功标准变成可检查的条件。\n\n" +
        "七、技能没有触发时怎么排查\n" +
        "1. 检查目录层级、文件名和 YAML 元数据是否正确。\n" +
        "2. 让 description 更具体，加入触发场景和关键词。\n" +
        "3. 重新加载 Codex，确认技能出现在可用列表中。\n" +
        "4. 用“使用某个技能完成某任务”的方式显式触发。\n" +
        "5. 阅读执行记录，确认技能是否被选中以及读取了哪些资源。\n\n" +
        "参考：OpenAI Developers · Codex Skills（developers.openai.com/codex/skills）",
      summary: [
        "Codex Skill 是一个包含 SKILL.md 的目录，用于封装某类重复任务的流程、知识和可选资源。",
        "SKILL.md 的 name 与 description 决定技能是否容易被正确识别和触发，描述应具体写出使用场景。",
        "技能正文应明确输入、执行步骤、输出格式和质量检查；详细资料可放入 references/、scripts/ 与 assets/。",
        "用户级技能可放在 ~/.codex/skills，项目级技能可放在 .agents/skills，并随仓库进行版本管理。",
        "应使用脱敏真实样例测试触发与输出，避免硬编码密钥，并把复杂流程拆成职责单一的技能。",
      ],
      favorite: true,
      createdAt: new Date(now - 31 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 24 * 60 * 1000).toISOString(),
    };

    return [githubNote, skillsNote];
  }

  function buildSeedData() {
    const now = Date.now();
    const supplementalNotes = buildSupplementalNotes(now);
    const aiNote = {
      id: "note-ai-foundations",
      title: "人工智能及应用：核心概念",
      category: "人工智能理论",
      tags: ["AI 基础", "机器学习", "生成式 AI"],
      content:
        "一、什么是人工智能\n" +
        "人工智能是让机器表现出感知、学习、推理、决策与生成等智能行为的技术体系。它不仅包含“理解信息”，还包含根据目标采取行动。\n\n" +
        "二、三条关键技术脉络\n" +
        "1. 机器学习：从数据中学习规律，用模型完成分类、预测等任务。\n" +
        "2. 深度学习：利用多层神经网络处理文本、图像、语音等复杂数据。\n" +
        "3. 生成式 AI：根据提示生成文字、图片、代码等内容，大模型是当前应用的重要底座。\n\n" +
        "三、AI 应用的完整链路\n" +
        "明确任务目标 → 准备数据与上下文 → 选择合适模型 → 设计提示词 → 调用模型 → 人工复核 → 沉淀为标准流程。\n\n" +
        "四、使用原则\n" +
        "AI 输出需要事实核验；处理个人与业务数据时要注意隐私和权限；引用生成内容时尊重版权；同时留意模型偏见与幻觉风险。",
      summary: [
        "人工智能是让机器完成感知、学习、推理、决策与生成任务的技术体系。",
        "机器学习、深度学习与生成式 AI 层层递进，大模型是当前 AI 应用的重要基础。",
        "一个完整的 AI 应用链路包括任务定义、上下文准备、模型选择、提示词设计、调用和人工复核。",
        "实际应用必须关注事实准确性、隐私、版权以及模型偏见。",
      ],
      favorite: true,
      createdAt: new Date(now - 2.4 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 1.7 * 60 * 60 * 1000).toISOString(),
    };

    const codexNote = {
      id: "note-deepseek-codex",
      title: "把 DeepSeek 模型连接到 Codex",
      category: "工具实践",
      tags: ["DeepSeek", "Codex", "API 配置"],
      content:
        "实践目标\n" +
        "把 DeepSeek 作为模型能力接入 Codex，让代码理解、生成和修改统一在一个工作流中完成。\n\n" +
        "连接思路\n" +
        "1. 准备 DeepSeek API Key，并确认账号具备调用权限。\n" +
        "2. 查看当前 Codex 版本支持的模型提供商与自定义接口配置方式。\n" +
        "3. 在模型配置中填入接口地址、认证信息与模型名称。\n" +
        "4. 重新加载配置，用一个最小请求测试连接是否成功。\n\n" +
        "检查清单\n" +
        "- 接口地址与模型名称是否匹配。\n" +
        "- 密钥是否通过环境变量或安全配置保存。\n" +
        "- 请求是否受到网络、额度或上下文长度限制。\n" +
        "- 生成结果是否经过运行测试和人工复核。\n\n" +
        "个人理解\n" +
        "“连接模型”只是开始，真正有价值的是把模型放进可重复的工作流。模型负责辅助分析和生成，最终结果仍需要开发者验证。",
      summary: [
        "DeepSeek 接入 Codex 的关键是正确配置接口地址、认证信息和模型名称。",
        "连接前需要准备 API Key，并确认当前 Codex 版本支持的模型接入方式。",
        "连接后先发送最小测试请求，再逐步检查网络、额度、上下文长度与响应速度。",
        "模型接入工作流后，代码与结论仍必须经过运行测试和人工复核。",
      ],
      favorite: false,
      createdAt: new Date(now - 70 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 34 * 60 * 1000).toISOString(),
    };

    return {
      notes: [...supplementalNotes, codexNote, aiNote],
      materials: [],
      weeklyGoal: 4,
      version: 2,
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return buildSeedData();
      const parsed = JSON.parse(saved);
      const savedVersion = Number(parsed.version) || 1;
      let notes = Array.isArray(parsed.notes) ? parsed.notes : [];
      if (savedVersion < 2) {
        const supplementalNotes = buildSupplementalNotes();
        const existingIds = new Set(notes.map((note) => note.id));
        notes = [
          ...supplementalNotes.filter((note) => !existingIds.has(note.id)),
          ...notes,
        ];
      }
      const loadedState = {
        notes,
        materials: Array.isArray(parsed.materials) ? parsed.materials : [],
        weeklyGoal: Number(parsed.weeklyGoal) || 4,
        version: 2,
      };
      if (savedVersion < 2) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loadedState));
      }
      return loadedState;
    } catch (error) {
      console.warn("无法读取本地笔记，已载入初始内容。", error);
      return buildSeedData();
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn("本地存储空间不足，正在压缩课件文本。", error);
      try {
        const compactState = {
          ...state,
          materials: state.materials.map((item) => ({
            ...item,
            extractedText: String(item.extractedText || "").slice(0, 12000),
          })),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(compactState));
        toast("本地空间有限，已自动压缩课件文本。", "info");
        return true;
      } catch {
        toast("保存失败，请清理部分旧资料后重试。", "error");
        return false;
      }
    }
  }

  function formatDate(value, withTime = false) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "刚刚";
    const options = withTime
      ? { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
      : { year: "numeric", month: "short", day: "numeric" };
    return new Intl.DateTimeFormat("zh-CN", options).format(date);
  }

  function relativeTime(value) {
    const date = new Date(value);
    const distance = Date.now() - date.getTime();
    if (Number.isNaN(distance)) return "刚刚";
    if (distance < 60 * 1000) return "刚刚";
    if (distance < 60 * 60 * 1000) return `${Math.max(1, Math.floor(distance / 60000))} 分钟前`;
    if (distance < 24 * 60 * 60 * 1000) return `${Math.floor(distance / 3600000)} 小时前`;
    if (distance < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(distance / 86400000)} 天前`;
    return formatDate(value);
  }

  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  function stripExtension(name) {
    return String(name || "").replace(/\.[^.]+$/, "");
  }

  function fileExtension(name) {
    return String(name || "").split(".").pop().toLowerCase();
  }

  function getFileKind(ext) {
    if (["xls", "xlsx", "csv"].includes(ext)) return "表格";
    if (ext === "pdf") return "PDF";
    if (["ppt", "pptx"].includes(ext)) return "演示";
    return "文档";
  }

  function getFileVisual(ext) {
    const kinds = {
      doc: { icon: "doc", tone: "blue" },
      docx: { icon: "doc", tone: "blue" },
      txt: { icon: "doc", tone: "" },
      md: { icon: "doc", tone: "" },
      xls: { icon: "sheet", tone: "" },
      xlsx: { icon: "sheet", tone: "" },
      csv: { icon: "sheet", tone: "" },
      pdf: { icon: "pdf", tone: "rose" },
      ppt: { icon: "slide", tone: "amber" },
      pptx: { icon: "slide", tone: "amber" },
    };
    return kinds[ext] || { icon: "file", tone: "" };
  }

  function truncateText(value, length = 140) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > length ? `${text.slice(0, length).trim()}…` : text;
  }

  function toast(message, type = "success") {
    const node = document.createElement("div");
    node.className = `toast${type === "error" ? " is-error" : ""}`;
    node.innerHTML = `${icon(type === "error" ? "info" : "check")}<span>${escapeHtml(message)}</span>`;
    toastRoot.appendChild(node);
    window.setTimeout(() => {
      node.style.opacity = "0";
      node.style.transform = "translateY(6px)";
      window.setTimeout(() => node.remove(), 220);
    }, 3200);
  }

  function summarizeText(rawText, limit = 5) {
    const text = String(rawText || "")
      .replace(/\u0000/g, " ")
      .replace(/\r/g, "")
      .replace(/[ \t]+/g, " ")
      .trim();

    if (!text) return [];

    const candidates = text
      .split(/(?<=[。！？!?；;])|\n+/u)
      .map((item) => item.trim())
      .filter((item) => item.length >= 12 && item.length <= 500)
      .map((item, index) => ({ text: item.replace(/^[-*•\d.\s、]+/, ""), index }))
      .filter((item) => item.text.length >= 10);

    if (!candidates.length) {
      return [truncateText(text, 180)];
    }

    const stopWords = new Set([
      "我们", "你们", "他们", "这个", "那个", "一个", "一种", "以及", "通过", "进行",
      "可以", "需要", "能够", "其中", "因为", "所以", "但是", "如果", "就是", "对于",
      "相关", "内容", "主要", "不同", "这些", "然后", "已经", "没有", "支持", "使用",
    ]);

    const terms = text.match(/[\u4e00-\u9fff]{2,6}|[A-Za-z][A-Za-z0-9+#._-]{1,}/g) || [];
    const frequencies = new Map();
    terms.forEach((term) => {
      if (stopWords.has(term) || term.length < 2) return;
      frequencies.set(term, (frequencies.get(term) || 0) + 1);
    });

    const scored = candidates.map((candidate) => {
      let score = candidate.index === 0 ? 2.2 : 0;
      for (const [term, count] of frequencies) {
        if (candidate.text.includes(term)) {
          score += Math.min(4, count) * (term.length > 3 ? 1.25 : 0.9);
        }
      }
      if (/\d+[%年月日个项种]/.test(candidate.text)) score += 1.4;
      if (/包括|关键|核心|首先|其次|因此|步骤|原则|方法|注意|总结|目标/.test(candidate.text)) score += 1.2;
      score /= Math.max(1, Math.sqrt(candidate.text.length / 35));
      return { ...candidate, score };
    });

    const selected = [];
    const seen = new Set();
    scored
      .sort((a, b) => b.score - a.score)
      .forEach((candidate) => {
        const fingerprint = candidate.text.slice(0, 24);
        if (selected.length >= limit || seen.has(fingerprint)) return;
        seen.add(fingerprint);
        selected.push(candidate);
      });

    return selected
      .sort((a, b) => a.index - b.index)
      .map((item) => truncateText(item.text, 165));
  }

  function openModal(html, options = {}) {
    lastFocusedElement = document.activeElement;
    const sizeClass = options.size ? ` modal-${options.size}` : "";
    modalRoot.innerHTML = `<div class="modal${sizeClass}" role="dialog" aria-modal="true" aria-labelledby="modal-title">${html}</div>`;
    modalRoot.classList.add("is-open");
    document.body.style.overflow = "hidden";
    window.setTimeout(() => {
      const focusTarget = modalRoot.querySelector("[autofocus], input, textarea, button");
      focusTarget?.focus({ preventScroll: true });
    }, 30);
  }

  function closeModal() {
    modalRoot.classList.remove("is-open");
    modalRoot.innerHTML = "";
    document.body.style.overflow = "";
    lastFocusedElement?.focus?.({ preventScroll: true });
  }

  function render() {
    if (searchQuery.trim()) {
      contentRoot.innerHTML = renderSearchResults(searchQuery.trim());
    } else if (activeView === "dashboard") {
      contentRoot.innerHTML = renderDashboard();
    } else if (activeView === "notes") {
      contentRoot.innerHTML = renderNotes();
    } else if (activeView === "materials") {
      contentRoot.innerHTML = renderMaterials();
    } else {
      contentRoot.innerHTML = renderKnowledgeMap();
    }

    updateChrome();
  }

  function setView(view) {
    if (!VIEW_META[view]) return;
    activeView = view;
    searchQuery = "";
    searchInput.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
    closeSidebar();
  }

  function updateChrome() {
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.view === activeView);
    });
    document.querySelector("#nav-note-count").textContent = state.notes.length;
    document.querySelector("#nav-file-count").textContent = state.materials.length;

    const meta = searchQuery.trim()
      ? { title: "搜索结果", eyebrow: "SEARCH ALL" }
      : VIEW_META[activeView];
    document.querySelector("#page-title").textContent = meta.title;
    document.querySelector("#page-eyebrow").textContent = meta.eyebrow;

    const progress = Math.min(state.weeklyGoal, state.notes.length + state.materials.length);
    const percentage = state.weeklyGoal ? Math.round((progress / state.weeklyGoal) * 100) : 0;
    document.querySelector("#weekly-progress-text").textContent = `${progress} / ${state.weeklyGoal}`;
    document.querySelector("#weekly-progress-bar").style.width = `${Math.min(100, percentage)}%`;
  }

  function renderDashboard() {
    const recentNotes = [...state.notes]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 3);
    const summarizedCount = state.notes.filter((note) => note.summary?.length).length +
      state.materials.filter((file) => file.summary?.length).length;
    const categories = new Set(state.notes.map((note) => note.category));
    const currentDate = new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long",
    }).format(new Date());
    const hour = new Date().getHours();
    const greeting = hour < 6 ? "夜深了" : hour < 12 ? "早上好" : hour < 18 ? "下午好" : "晚上好";
    const totalItems = state.notes.length + state.materials.length;
    const progress = state.weeklyGoal ? Math.min(100, Math.round((totalItems / state.weeklyGoal) * 100)) : 0;

    return `
      <section class="page-enter">
        <div class="hero">
          <div class="hero-copy">
            <p class="hero-date">${escapeHtml(currentDate)} · ${greeting}</p>
            <h2>把零散知识，<br />变成你的 <em>AI 能力</em>。</h2>
            <p class="hero-desc">记录课堂思考，整理论文与课件，让每一次学习都有迹可循。</p>
            <div class="hero-actions">
              <button class="button button-primary" type="button" data-action="add-note">${icon("plus")}新建笔记</button>
              <button class="button button-secondary" type="button" data-action="upload-file">${icon("upload")}上传课件</button>
            </div>
          </div>
          <div class="hero-visual" aria-hidden="true">
            <div class="orbit"></div>
            <span class="node node-a"></span>
            <span class="node node-b"></span>
            <span class="node node-c"></span>
            <span class="node node-d"></span>
            <div class="ai-tile"></div>
            <div class="float-chip top"><span></span>AI 应用课程</div>
            <div class="float-chip bottom">${icon("sparkles")}持续构建知识</div>
          </div>
        </div>

        <div class="stats-grid">
          ${renderStat("note", "课程笔记", state.notes.length, "")}
          ${renderStat("folder", "课件资料", state.materials.length, "amber")}
          ${renderStat("sparkles", "已提炼重点", summarizedCount, "blue")}
          ${renderStat("network", "学习主题", categories.size, "lime")}
        </div>

        <div class="dashboard-grid">
          <section class="panel panel-pad">
            <div class="panel-header">
              <div>
                <h3>最近笔记</h3>
                <p>继续整理刚刚学到的内容</p>
              </div>
              <button class="button button-ghost" type="button" data-view="notes">查看全部 ${icon("arrow")}</button>
            </div>
            ${recentNotes.length ? `<div class="note-list">${recentNotes.map(renderNoteRow).join("")}</div>` : renderMiniEmpty()}
          </section>

          <div class="side-stack">
            <section class="panel progress-card">
              <div class="panel-header">
                <div>
                  <h3>本周学习</h3>
                  <p>让知识持续积累</p>
                </div>
                <span style="color:#9fb3a8;font-size:9px">${Math.min(state.weeklyGoal, totalItems)} / ${state.weeklyGoal}</span>
              </div>
              <div class="progress-ring-wrap">
                <div class="progress-ring" style="--progress:${progress}">
                  <strong>${progress}<small>%</small></strong>
                </div>
                <div class="progress-detail">
                  <strong>${progress >= 100 ? "本周目标已完成" : "保持学习节奏"}</strong>
                  <p>${state.notes.length} 篇笔记、${state.materials.length} 份课件已沉淀。</p>
                </div>
              </div>
              <div class="topic-list">
                <div class="topic-item"><span><i></i>人工智能理论</span><em>${state.notes.filter((n) => n.category === "人工智能理论").length} 篇</em></div>
                <div class="topic-item"><span><i></i>工具与协作</span><em>${state.notes.filter((n) => n.category !== "人工智能理论").length} 篇</em></div>
              </div>
            </section>

            <section class="panel activity-card">
              <div class="panel-header">
                <div>
                  <h3>学习动态</h3>
                </div>
              </div>
              <div class="activity-list">${renderActivityList()}</div>
            </section>
          </div>
        </div>
      </section>
    `;
  }

  function renderStat(iconName, label, value, tone) {
    return `
      <article class="stat-card">
        <div class="stat-icon ${tone}">${icon(iconName)}</div>
        <div><strong>${value}</strong><p>${label}</p></div>
      </article>
    `;
  }

  function renderNoteRow(note) {
    const style = CATEGORY_STYLES[note.category] || CATEGORY_STYLES["其他"];
    return `
      <article class="note-row" data-action="open-note" data-id="${escapeHtml(note.id)}" tabindex="0">
        <div class="note-accent ${style.accent}"></div>
        <div class="note-row-copy">
          <div class="note-row-meta"><i class="category-dot"></i>${escapeHtml(note.category)}</div>
          <h4>${escapeHtml(note.title)}</h4>
          <p>${escapeHtml(truncateText(note.content, 90))}</p>
        </div>
        <time class="note-row-time">${relativeTime(note.updatedAt)}</time>
      </article>
    `;
  }

  function renderActivityList() {
    const activities = [
      ...state.notes.map((note) => ({
        at: note.updatedAt,
        text: `整理了「${note.title}」`,
      })),
      ...state.materials.map((file) => ({
        at: file.createdAt,
        text: `上传课件「${file.name}」`,
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 3);

    if (!activities.length) {
      return `<p style="margin:0;color:var(--muted);font-size:10px">开始记录后，学习动态会显示在这里。</p>`;
    }

    return activities
      .map(
        (item) => `
          <div class="activity-item">
            <div class="activity-line"><i></i></div>
            <div><p>${escapeHtml(item.text)}</p><time>${relativeTime(item.at)}</time></div>
          </div>
        `,
      )
      .join("");
  }

  function renderNotes() {
    const categories = [...new Set(state.notes.map((note) => note.category))];
    let notes = [...state.notes];
    if (noteFilter === "收藏") notes = notes.filter((note) => note.favorite);
    else if (noteFilter !== "全部") notes = notes.filter((note) => note.category === noteFilter);
    notes.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    const filters = ["全部", "收藏", ...categories];
    return `
      <section class="page-enter">
        <div class="page-heading">
          <div>
            <p class="eyebrow">KNOWLEDGE LIBRARY</p>
            <h2>课程笔记</h2>
            <p>把课堂内容、工具实践与个人思考整理成自己的知识体系。</p>
          </div>
          <div class="page-heading-actions">
            <button class="button button-secondary" type="button" data-action="upload-file">${icon("upload")}上传课件</button>
            <button class="button button-primary" type="button" data-action="add-note">${icon("plus")}新建笔记</button>
          </div>
        </div>

        <div class="notes-toolbar">
          <div class="filter-pills">
            ${filters
              .map(
                (filter) =>
                  `<button class="filter-pill${noteFilter === filter ? " is-active" : ""}" type="button" data-note-filter="${escapeHtml(filter)}">${escapeHtml(filter)}</button>`,
              )
              .join("")}
          </div>
          <div class="view-switch" aria-label="切换笔记布局">
            <button type="button" class="${noteLayout === "grid" ? "is-active" : ""}" data-note-layout="grid" aria-label="卡片视图">${icon("grid")}</button>
            <button type="button" class="${noteLayout === "list" ? "is-active" : ""}" data-note-layout="list" aria-label="列表视图">
              <svg aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"></path></svg>
            </button>
          </div>
        </div>

        ${
          notes.length
            ? `<div class="notes-grid${noteLayout === "list" ? " list-mode" : ""}">${notes.map(renderNoteCard).join("")}</div>`
            : renderEmptyState(
                "note",
                noteFilter === "全部" ? "还没有课程笔记" : "这个分类还没有内容",
                "从一节课、一个工具或一次实践开始记录。重点不在篇幅，而在持续整理。",
                "创建第一篇笔记",
                "add-note",
              )
        }
      </section>
    `;
  }

  function renderNoteCard(note) {
    const style = CATEGORY_STYLES[note.category] || CATEGORY_STYLES["其他"];
    return `
      <article class="note-card" data-action="open-note" data-id="${escapeHtml(note.id)}" tabindex="0" style="--card-wash:${style.wash}">
        <div class="note-card-top">
          <span class="category-tag ${style.tone}">${escapeHtml(note.category)}</span>
          <button class="favorite-button${note.favorite ? " is-active" : ""}" type="button" data-action="toggle-favorite" data-id="${escapeHtml(note.id)}" aria-label="${note.favorite ? "取消收藏" : "收藏笔记"}">
            ${icon("star")}
          </button>
        </div>
        <h3>${escapeHtml(note.title)}</h3>
        <p>${escapeHtml(note.content)}</p>
        <div class="card-tags">${(note.tags || []).slice(0, 4).map((tag) => `<span># ${escapeHtml(tag)}</span>`).join("")}</div>
        <div class="note-card-footer">
          <span>${icon("clock")}${relativeTime(note.updatedAt)}</span>
          <span>${icon("sparkles")}${note.summary?.length || 0} 个重点</span>
        </div>
      </article>
    `;
  }

  function renderMaterials() {
    let materials = [...state.materials];
    if (materialFilter !== "全部") {
      materials = materials.filter((item) => getFileKind(item.ext) === materialFilter);
    }
    materials.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const filters = ["全部", "文档", "表格", "PDF", "演示"];

    return `
      <section class="page-enter">
        <div class="page-heading">
          <div>
            <p class="eyebrow">MATERIAL ARCHIVE</p>
            <h2>课件资料</h2>
            <p>上传 Word、Excel、PDF、PPT 等文件，在浏览器内提取文字并自动整理重点。</p>
          </div>
          <div class="page-heading-actions">
            <button class="button button-primary" type="button" data-action="upload-file">${icon("upload")}上传文件</button>
          </div>
        </div>

        <section class="upload-banner">
          <div class="upload-banner-copy">
            <div class="upload-banner-icon">${icon("sparkles")}</div>
            <div>
              <h3>让课件变成可检索的知识</h3>
              <p>文件在本机解析，不会上传到第三方服务器；支持 Word / Excel / PDF / PPT / TXT / Markdown。</p>
            </div>
          </div>
          <button class="button button-lime" type="button" data-action="upload-file">${icon("upload")}选择文件</button>
        </section>

        <div class="materials-toolbar">
          <div class="filter-pills">
            ${filters
              .map(
                (filter) =>
                  `<button class="filter-pill${materialFilter === filter ? " is-active" : ""}" type="button" data-material-filter="${filter}">${filter}</button>`,
              )
              .join("")}
          </div>
          <span style="color:var(--muted);font-size:9px">${materials.length} 份资料</span>
        </div>

        ${
          materials.length
            ? `<div class="file-grid">${materials.map(renderFileCard).join("")}</div>`
            : renderEmptyState(
                "folder",
                materialFilter === "全部" ? "还没有上传课件" : "这个分类下没有资料",
                "上传课堂讲义、论文或数据表，系统会自动提取文字并生成重点摘要。",
                "上传第一份资料",
                "upload-file",
              )
        }
      </section>
    `;
  }

  function renderFileCard(file) {
    const visual = getFileVisual(file.ext);
    return `
      <article class="file-card" data-action="open-material" data-id="${escapeHtml(file.id)}" tabindex="0">
        <div class="file-type-icon ${visual.tone}">${icon(visual.icon)}</div>
        <div class="file-copy">
          <h3 title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</h3>
          <div class="file-meta"><span>${getFileKind(file.ext)}</span><span>${formatFileSize(file.size)}</span><span>${relativeTime(file.createdAt)}</span></div>
          ${
            file.summary?.length
              ? `<span class="summary-status">${icon("sparkles")}已提炼 ${file.summary.length} 个重点</span>`
              : `<span class="summary-status pending">${icon("info")}${file.parseError ? "正文提取受限" : "等待提炼"}</span>`
          }
        </div>
        <div class="file-actions">
          <button class="icon-button" type="button" data-action="download-material" data-id="${escapeHtml(file.id)}" aria-label="下载原文件">${icon("download")}</button>
          <button class="icon-button" type="button" data-action="delete-material" data-id="${escapeHtml(file.id)}" aria-label="删除资料">${icon("trash")}</button>
        </div>
      </article>
    `;
  }

  function renderKnowledgeMap() {
    const aiCount = state.notes.filter((note) => note.category === "人工智能理论").length;
    const toolCount = state.notes.filter((note) => note.category === "工具实践").length;
    const githubCount = state.notes.filter((note) => note.category === "开发协作").length;
    const skillCount = state.notes.filter((note) => note.category === "工作流与自动化").length;
    return `
      <section class="page-enter">
        <div class="page-heading">
          <div>
            <p class="eyebrow">CONNECT THE DOTS</p>
            <h2>知识地图</h2>
            <p>从理论概念到模型接入，再延伸到版本协作与技能自动化，逐步搭建完整的 AI 应用能力。</p>
          </div>
        </div>

        <section class="map-overview">
          <div class="map-overview-copy">
            <p class="eyebrow" style="color:#c8f06b">YOUR AI JOURNEY</p>
            <h2>理论打底，<br />工具串联。</h2>
            <p>你已从 AI 理论基础走到模型接入，并开始使用 GitHub 管理版本、用 Codex Skills 封装重复流程。下一步可以把这些能力组合成可复用的项目工作流。</p>
          </div>
          <div class="map-canvas" aria-hidden="true">
            <div class="map-core">AI 应用</div>
            <span class="map-node n1">机器学习</span>
            <span class="map-node n2">DeepSeek</span>
            <span class="map-node n3">Codex</span>
            <span class="map-node n4">生成式 AI</span>
            <span class="map-node n5">GitHub</span>
            <span class="map-node n6">Skills</span>
          </div>
        </section>

        <div class="topic-cards">
          <article class="topic-card">
            <div class="topic-card-head">
              <div class="topic-card-icon">${icon("book")}</div>
              <span class="topic-count">${aiCount} 篇笔记</span>
            </div>
            <h3>人工智能理论基础</h3>
            <p>理解 AI 能做什么、如何学习，以及一项生成式应用从任务到结果的基本链路。</p>
            <div class="concept-list">
              <span>人工智能</span><span>机器学习</span><span>深度学习</span><span>生成式 AI</span><span>大模型</span><span>AI 伦理</span>
            </div>
          </article>

          <article class="topic-card">
            <div class="topic-card-head">
              <div class="topic-card-icon">${icon("network")}</div>
              <span class="topic-count">${toolCount} 篇笔记</span>
            </div>
            <h3>模型接入与工具实践</h3>
            <p>把模型连接到真实开发环境，通过最小请求验证链路，并将能力嵌入日常工作流。</p>
            <div class="concept-list">
              <span>DeepSeek</span><span>Codex</span><span>API Key</span><span>模型接口</span><span>工作流</span><span>结果复核</span>
            </div>
          </article>

          <article class="topic-card">
            <div class="topic-card-head">
              <div class="topic-card-icon">${icon("folder")}</div>
              <span class="topic-count">${githubCount} 篇笔记</span>
            </div>
            <h3>GitHub 与版本协作</h3>
            <p>用分支隔离修改，用提交记录演进过程，通过 Pull Request 完成审查、讨论与合并。</p>
            <div class="concept-list">
              <span>Git</span><span>GitHub</span><span>Repository</span><span>Branch</span><span>Commit</span><span>Pull Request</span>
            </div>
          </article>

          <article class="topic-card">
            <div class="topic-card-head">
              <div class="topic-card-icon">${icon("sparkles")}</div>
              <span class="topic-count">${skillCount} 篇笔记</span>
            </div>
            <h3>Skills 与工作流自动化</h3>
            <p>把稳定重复的任务写成 SKILL.md，按需附带脚本与资料，让 Codex 按统一流程执行。</p>
            <div class="concept-list">
              <span>Codex</span><span>SKILL.md</span><span>触发描述</span><span>渐进披露</span><span>质量检查</span><span>复用</span>
            </div>
          </article>
        </div>
      </section>
    `;
  }

  function renderSearchResults(query) {
    const normalized = query.toLowerCase();
    const notes = state.notes.filter((note) =>
      [note.title, note.content, note.category, ...(note.tags || [])]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
    const materials = state.materials.filter((file) =>
      [file.name, file.extractedText].join(" ").toLowerCase().includes(normalized),
    );
    const total = notes.length + materials.length;

    return `
      <section class="page-enter">
        <div class="page-heading">
          <div>
            <p class="eyebrow">SEARCH RESULTS</p>
            <h2>“${escapeHtml(query)}”</h2>
            <p>找到 ${total} 条相关结果，搜索范围包含标题、正文、标签与课件文字。</p>
          </div>
        </div>
        ${
          total
            ? `
              ${notes.length ? `<h3 style="font-family:var(--serif);font-size:17px;margin:0 0 14px">笔记 · ${notes.length}</h3><div class="notes-grid">${notes.map(renderNoteCard).join("")}</div>` : ""}
              ${materials.length ? `<h3 style="font-family:var(--serif);font-size:17px;margin:28px 0 14px">课件 · ${materials.length}</h3><div class="file-grid">${materials.map(renderFileCard).join("")}</div>` : ""}
            `
            : renderEmptyState("search", "没有找到相关内容", "换一个关键词，或从新建一篇笔记开始记录这部分知识。", "新建笔记", "add-note")
        }
      </section>
    `;
  }

  function renderMiniEmpty() {
    return `
      <div style="padding:29px;border:1px dashed var(--line-strong);border-radius:15px;text-align:center;color:var(--muted);font-size:10px">
        还没有笔记，点击「新建笔记」开始记录。
      </div>
    `;
  }

  function renderEmptyState(iconName, title, description, buttonText, action) {
    return `
      <div class="empty-state">
        <div class="empty-icon">${icon(iconName)}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(description)}</p>
        <button class="button button-primary" type="button" data-action="${action}">${icon("plus")}${escapeHtml(buttonText)}</button>
      </div>
    `;
  }

  function openNoteEditor(note = null, prefill = null) {
    const source = note || prefill || {};
    const tags = Array.isArray(source.tags) ? source.tags.join("，") : source.tags || "";
    const category = source.category || "人工智能理论";
    openModal(
      `
        <form id="note-form" data-id="${escapeHtml(note?.id || "")}">
          <div class="modal-header">
            <div>
              <h2 id="modal-title">${note ? "编辑笔记" : "新建课程笔记"}</h2>
              <p>${note ? "更新你的理解与实践记录" : "记录一个知识点、课堂思考或实践问题"}</p>
            </div>
            <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
          </div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-field">
                <label for="note-title">笔记标题</label>
                <input id="note-title" name="title" type="text" maxlength="80" placeholder="例如：机器学习的基本流程" value="${escapeHtml(source.title || "")}" required autofocus />
              </div>
              <div class="form-field">
                <label for="note-category">所属主题</label>
                <select id="note-category" name="category">
                  ${CATEGORIES.map((item) => `<option value="${item}"${category === item ? " selected" : ""}>${item}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="form-field">
              <label for="note-tags">标签 <span>用逗号分隔</span></label>
              <input id="note-tags" name="tags" type="text" maxlength="120" placeholder="例如：大模型，提示词，课堂笔记" value="${escapeHtml(tags)}" />
            </div>
            <div class="form-field">
              <label for="note-content">笔记正文</label>
              <textarea id="note-content" name="content" maxlength="50000" placeholder="写下概念、例子、自己的理解或待解决的问题……" required autofocus>${escapeHtml(source.content || "")}</textarea>
              <div class="field-counter"><span>保存后会自动提炼重点</span><span id="note-char-count">${String(source.content || "").length} / 50000</span></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="button button-secondary" type="button" data-action="close-modal">取消</button>
            <button class="button button-primary" type="submit">${icon("check")}${note ? "保存修改" : "保存笔记"}</button>
          </div>
        </form>
      `,
      { size: "note" },
    );

    const textarea = modalRoot.querySelector("#note-content");
    const counter = modalRoot.querySelector("#note-char-count");
    textarea?.addEventListener("input", () => {
      counter.textContent = `${textarea.value.length} / 50000`;
    });
    if (!note) window.setTimeout(() => modalRoot.querySelector("#note-title")?.focus(), 40);
  }

  function saveNote(form) {
    const data = new FormData(form);
    const id = form.dataset.id;
    const title = String(data.get("title") || "").trim();
    const content = String(data.get("content") || "").trim();
    const category = String(data.get("category") || "其他");
    const tags = String(data.get("tags") || "")
      .split(/[,，]/)
      .map((tag) => tag.trim().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 8);

    if (!title || !content) {
      toast("请填写笔记标题和正文。", "error");
      return;
    }

    const existing = state.notes.find((note) => note.id === id);
    if (existing) {
      existing.title = title;
      existing.content = content;
      existing.category = category;
      existing.tags = tags;
      existing.summary = summarizeText(content, 5);
      existing.updatedAt = new Date().toISOString();
    } else {
      state.notes.unshift({
        id: uid("note"),
        title,
        content,
        category,
        tags,
        summary: summarizeText(content, 5),
        favorite: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    persist();
    closeModal();
    render();
    toast(existing ? "笔记已更新，重点已重新提炼。" : "笔记已保存，并自动提炼了重点。");
  }

  function openNoteReader(id) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) return;
    const style = CATEGORY_STYLES[note.category] || CATEGORY_STYLES["其他"];
    const summary = note.summary?.length ? note.summary : summarizeText(note.content, 5);

    openModal(
      `
        <div class="modal-header">
          <div>
            <span class="category-tag ${style.tone}">${escapeHtml(note.category)}</span>
            <h2 id="modal-title" style="margin-top:11px">${escapeHtml(note.title)}</h2>
            <p>最后更新于 ${formatDate(note.updatedAt, true)}</p>
          </div>
          <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
        </div>
        <div class="modal-body">
          <div class="note-reader-meta">
            <span>${icon("clock")}${relativeTime(note.updatedAt)}</span>
            <span>${icon("sparkles")}${summary.length} 个重点</span>
            ${(note.tags || []).map((tag) => `<span># ${escapeHtml(tag)}</span>`).join("")}
          </div>
          <div class="note-content">${escapeHtml(note.content)}</div>
          <section class="summary-box">
            <div class="summary-box-head">
              <h3>${icon("sparkles")}重点提炼</h3>
              <span>本地智能摘要</span>
            </div>
            <div class="summary-points">
              ${
                summary.length
                  ? summary.map((point, index) => `<div class="summary-point"><i>${String(index + 1).padStart(2, "0")}</i><span>${escapeHtml(point)}</span></div>`).join("")
                  : `<p style="margin:0;color:var(--muted);font-size:10px">正文内容较短，暂时没有可提炼的要点。</p>`
              }
            </div>
          </section>
          <div class="reader-actions">
            <div>
              <button class="button button-secondary" type="button" data-action="copy-note" data-id="${escapeHtml(note.id)}">${icon("copy")}复制全文</button>
              <button class="button button-secondary" type="button" data-action="resummarize-note" data-id="${escapeHtml(note.id)}">${icon("sparkles")}重新提炼</button>
            </div>
            <div>
              <button class="button button-danger" type="button" data-action="delete-note" data-id="${escapeHtml(note.id)}">${icon("trash")}删除</button>
              <button class="button button-primary" type="button" data-action="edit-note" data-id="${escapeHtml(note.id)}">${icon("edit")}编辑</button>
            </div>
          </div>
        </div>
      `,
      { size: "wide" },
    );
  }

  function openUploadDialog() {
    pendingFiles = [];
    openModal(
      `
        <div class="modal-header">
          <div>
            <h2 id="modal-title">上传课件</h2>
            <p>自动提取文字、生成重点摘要，并将原文件保存在本机浏览器中</p>
          </div>
          <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
        </div>
        <div class="modal-body">
          <label class="dropzone" id="dropzone">
            <input id="file-input" type="file" multiple accept=".doc,.docx,.pdf,.xls,.xlsx,.csv,.txt,.md,.ppt,.pptx" />
            <span class="dropzone-icon">${icon("upload")}</span>
            <h3>拖放文件到这里</h3>
            <p>或点击选择本地文件</p>
            <small>Word · Excel · PDF · PPT · TXT · Markdown　单文件不超过 20 MB</small>
          </label>
          <div class="upload-file-list" id="pending-file-list"></div>
        </div>
        <div class="modal-footer">
          <button class="button button-secondary" type="button" data-action="close-modal">取消</button>
          <button class="button button-primary" id="start-upload" type="button" data-action="start-upload" disabled>${icon("sparkles")}开始解析</button>
        </div>
      `,
      { size: "wide" },
    );

    const input = modalRoot.querySelector("#file-input");
    const dropzone = modalRoot.querySelector("#dropzone");
    input.addEventListener("change", () => addPendingFiles(input.files));
    dropzone.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragging"));
    dropzone.addEventListener("drop", (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
      addPendingFiles(event.dataTransfer.files);
    });
    updatePendingFileList();
  }

  function addPendingFiles(fileList) {
    const accepted = [];
    Array.from(fileList || []).forEach((file) => {
      const ext = fileExtension(file.name);
      if (!SUPPORTED_EXTENSIONS.includes(ext)) {
        toast(`暂不支持 ${ext ? `.${ext}` : "该"} 格式。`, "error");
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast(`${file.name} 超过 20 MB，无法上传。`, "error");
        return;
      }
      const duplicate = pendingFiles.some(
        (item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified,
      );
      if (!duplicate) accepted.push(file);
    });
    pendingFiles.push(...accepted);
    updatePendingFileList();
  }

  function updatePendingFileList() {
    const list = modalRoot.querySelector("#pending-file-list");
    const button = modalRoot.querySelector("#start-upload");
    if (!list || !button) return;
    button.disabled = pendingFiles.length === 0;
    list.innerHTML = pendingFiles
      .map((file, index) => {
        const ext = fileExtension(file.name);
        const visual = getFileVisual(ext);
        return `
          <div class="upload-file">
            <div class="upload-file-icon ${visual.tone}">${icon(visual.icon)}</div>
            <div><strong>${escapeHtml(file.name)}</strong><span>${getFileKind(ext)} · ${formatFileSize(file.size)}</span></div>
            <button class="icon-button" type="button" data-action="remove-pending" data-index="${index}" aria-label="移除文件">${icon("close")}</button>
          </div>
        `;
      })
      .join("");
  }

  async function startUpload() {
    if (!pendingFiles.length) return;
    const files = [...pendingFiles];
    pendingFiles = [];
    closeModal();
    let successCount = 0;

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      toast(`正在解析 ${index + 1}/${files.length}：${file.name}`, "info");
      try {
        const record = await createMaterialRecord(file);
        state.materials.unshift(record);
        persist();
        successCount += 1;
      } catch (error) {
        console.error("课件处理失败", error);
        toast(`${file.name} 处理失败：${error.message || "未知错误"}`, "error");
      }
    }

    render();
    if (successCount) {
      toast(`已上传并解析 ${successCount} 份课件。`);
    }
  }

  async function createMaterialRecord(file) {
    const ext = fileExtension(file.name);
    const id = uid("file");
    let extractedText = "";
    let parseError = "";
    let pageCount = 0;

    try {
      const result = await extractFileText(file);
      extractedText = result.text || "";
      pageCount = result.pageCount || 0;
    } catch (error) {
      parseError = error.message || "无法提取该文件正文。";
    }

    const summary = summarizeText(extractedText, 5);
    const record = {
      id,
      name: file.name,
      ext,
      size: file.size,
      createdAt: new Date().toISOString(),
      extractedText: extractedText.slice(0, 120000),
      summary,
      pageCount,
      parseError,
    };

    // Keep extraction and summaries usable even when a browser blocks IndexedDB.
    // The original file is saved asynchronously while the searchable text is persisted immediately.
    saveFileBlob(id, file);
    return record;
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("读取文本文件失败。"));
      reader.readAsText(file);
    });
  }

  function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("读取文件失败。"));
      reader.readAsArrayBuffer(file);
    });
  }

  async function extractFileText(file) {
    const ext = fileExtension(file.name);

    if (["txt", "md", "csv"].includes(ext)) {
      const text = await readFileAsText(file);
      return { text };
    }

    if (ext === "docx") {
      if (!window.mammoth) throw new Error("Word 解析组件未加载，请检查网络后刷新页面。");
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const result = await window.mammoth.extractRawText({ arrayBuffer });
      return { text: result.value || "" };
    }

    if (["xls", "xlsx"].includes(ext)) {
      if (!window.XLSX) throw new Error("Excel 解析组件未加载，请检查网络后刷新页面。");
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const workbook = window.XLSX.read(arrayBuffer, { type: "array" });
      const sections = workbook.SheetNames.map((name) => {
        const csv = window.XLSX.utils.sheet_to_csv(workbook.Sheets[name]);
        return `工作表：${name}\n${csv}`;
      });
      return { text: sections.join("\n\n"), pageCount: workbook.SheetNames.length };
    }

    if (ext === "pdf") {
      if (!window.pdfjsLib) throw new Error("PDF 解析组件未加载，请检查网络后刷新页面。");
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
      const pages = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        pages.push(textContent.items.map((item) => item.str).join(" "));
      }
      return { text: pages.join("\n\n"), pageCount: pdf.numPages };
    }

    if (ext === "pptx") {
      if (!window.JSZip) throw new Error("PPT 解析组件未加载，请检查网络后刷新页面。");
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const zip = await window.JSZip.loadAsync(arrayBuffer);
      const slidePaths = Object.keys(zip.files)
        .filter((path) => /^ppt\/slides\/slide\d+\.xml$/.test(path))
        .sort((a, b) => Number(a.match(/\d+/)?.[0] || 0) - Number(b.match(/\d+/)?.[0] || 0));
      const slides = [];
      for (const path of slidePaths) {
        const xml = await zip.file(path).async("text");
        const documentNode = new DOMParser().parseFromString(xml, "application/xml");
        const texts = Array.from(documentNode.getElementsByTagName("a:t")).map((node) => node.textContent || "");
        slides.push(`第 ${slides.length + 1} 页\n${texts.join(" ")}`);
      }
      return { text: slides.join("\n\n"), pageCount: slides.length };
    }

    if (["doc", "ppt"].includes(ext)) {
      throw new Error(`旧版 .${ext} 格式无法直接在浏览器中解析，请另存为 .${ext}x 格式后重新上传。`);
    }

    throw new Error("暂不支持解析该文件格式。");
  }

  function openMaterialPreview(id) {
    const file = state.materials.find((item) => item.id === id);
    if (!file) return;
    const visual = getFileVisual(file.ext);
    const preview = file.extractedText
      ? truncateText(file.extractedText, 2600)
      : file.parseError || "没有可预览的文字内容。";

    openModal(
      `
        <div class="modal-header">
          <div>
            <h2 id="modal-title">课件详情</h2>
            <p>${formatDate(file.createdAt, true)} · 文件仅保存在当前浏览器</p>
          </div>
          <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
        </div>
        <div class="modal-body">
          <div class="material-preview">
            <div class="material-preview-head">
              <div class="file-type-icon ${visual.tone}">${icon(visual.icon)}</div>
              <div>
                <h3>${escapeHtml(file.name)}</h3>
                <p>${getFileKind(file.ext)} · ${formatFileSize(file.size)}${file.pageCount ? ` · ${file.pageCount} ${getFileKind(file.ext) === "表格" ? "个工作表" : "页"}` : ""}</p>
              </div>
            </div>
            <div class="preview-text">${escapeHtml(preview)}</div>
          </div>

          <section class="summary-box">
            <div class="summary-box-head">
              <h3>${icon("sparkles")}重点提炼</h3>
              <span>${file.summary?.length ? `已生成 ${file.summary.length} 个要点` : "等待正文"}</span>
            </div>
            <div class="summary-points">
              ${
                file.summary?.length
                  ? file.summary.map((point, index) => `<div class="summary-point"><i>${String(index + 1).padStart(2, "0")}</i><span>${escapeHtml(point)}</span></div>`).join("")
                  : `<p style="margin:0;color:var(--muted);font-size:10px;line-height:1.8">${escapeHtml(file.parseError || "请先上传包含可提取文字的课件。")}</p>`
              }
            </div>
          </section>

          <div class="reader-actions">
            <div>
              <button class="button button-secondary" type="button" data-action="download-material" data-id="${escapeHtml(file.id)}">${icon("download")}下载原文件</button>
              <button class="button button-secondary" type="button" data-action="resummarize-material" data-id="${escapeHtml(file.id)}">${icon("sparkles")}重新提炼</button>
            </div>
            <div>
              <button class="button button-danger" type="button" data-action="delete-material" data-id="${escapeHtml(file.id)}">${icon("trash")}删除</button>
              <button class="button button-primary" type="button" data-action="material-to-note" data-id="${escapeHtml(file.id)}">${icon("edit")}转为笔记</button>
            </div>
          </div>
        </div>
      `,
      { size: "wide" },
    );
  }

  function resummarizeNote(id) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) return;
    note.summary = summarizeText(note.content, 5);
    note.updatedAt = new Date().toISOString();
    persist();
    openNoteReader(id);
    toast("已重新提炼笔记重点。");
  }

  function resummarizeMaterial(id) {
    const file = state.materials.find((item) => item.id === id);
    if (!file) return;
    if (!file.extractedText) {
      toast(file.parseError || "没有可提炼的正文。", "error");
      return;
    }
    file.summary = summarizeText(file.extractedText, 5);
    persist();
    openMaterialPreview(id);
    render();
    toast("已重新提炼课件重点。");
  }

  function materialToNote(id) {
    const file = state.materials.find((item) => item.id === id);
    if (!file) return;
    closeModal();
    openNoteEditor(null, {
      title: `${stripExtension(file.name)} · 重点整理`,
      category: "其他",
      tags: [getFileKind(file.ext), file.ext],
      content: file.extractedText
        ? `资料来源：${file.name}\n\n${file.extractedText.slice(0, 48000)}`
        : `资料来源：${file.name}\n\n${file.parseError || "请补充课件中的重点内容。"}`,
    });
  }

  function deleteNote(id) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) return;
    openModal(
      `
        <div class="modal-header">
          <div><h2 id="modal-title">删除这篇笔记？</h2><p>此操作无法撤销</p></div>
          <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
        </div>
        <div class="modal-body">
          <p class="confirm-copy">「${escapeHtml(note.title)}」将从本地笔记中永久删除。</p>
        </div>
        <div class="modal-footer">
          <button class="button button-secondary" type="button" data-action="close-modal">取消</button>
          <button class="button button-danger" type="button" data-action="confirm-delete-note" data-id="${escapeHtml(id)}">${icon("trash")}确认删除</button>
        </div>
      `,
    );
  }

  function deleteMaterial(id) {
    const file = state.materials.find((item) => item.id === id);
    if (!file) return;
    openModal(
      `
        <div class="modal-header">
          <div><h2 id="modal-title">删除这份课件？</h2><p>原文件也会从浏览器中移除</p></div>
          <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
        </div>
        <div class="modal-body">
          <p class="confirm-copy">「${escapeHtml(file.name)}」及提取出的重点将被永久删除。</p>
        </div>
        <div class="modal-footer">
          <button class="button button-secondary" type="button" data-action="close-modal">取消</button>
          <button class="button button-danger" type="button" data-action="confirm-delete-material" data-id="${escapeHtml(id)}">${icon("trash")}确认删除</button>
        </div>
      `,
    );
  }

  function toggleFavorite(id) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) return;
    note.favorite = !note.favorite;
    persist();
    render();
    toast(note.favorite ? "已加入收藏。" : "已取消收藏。");
  }

  async function copyNote(id) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) return;
    const summary = (note.summary || []).map((point, index) => `${index + 1}. ${point}`).join("\n");
    const text = `${note.title}\n\n${note.content}${summary ? `\n\n重点提炼\n${summary}` : ""}`;
    try {
      await navigator.clipboard.writeText(text);
      toast("笔记全文已复制。");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
      toast("笔记全文已复制。");
    }
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("当前浏览器不支持本地文件存储。"));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(DB_STORE)) {
          request.result.createObjectStore(DB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("无法打开本地文件存储。"));
    });
  }

  async function saveFileBlob(id, file) {
    try {
      const database = await openDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).put(file, id);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
      database.close();
    } catch (error) {
      console.warn("原文件未能保存，仅保留提取文本。", error);
    }
  }

  async function getFileBlob(id) {
    const database = await openDatabase();
    const result = await new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readonly");
      const request = transaction.objectStore(DB_STORE).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return result;
  }

  async function deleteFileBlob(id) {
    try {
      const database = await openDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).delete(id);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
      database.close();
    } catch (error) {
      console.warn("删除本地原文件失败。", error);
    }
  }

  async function downloadMaterial(id) {
    const file = state.materials.find((item) => item.id === id);
    if (!file) return;
    try {
      const blob = await getFileBlob(id);
      if (!blob) {
        toast("原文件未能保存在当前浏览器，请重新上传。", "error");
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast("无法读取原文件。", "error");
    }
  }

  function showStorageInfo() {
    const noteChars = state.notes.reduce((sum, note) => sum + note.title.length + note.content.length, 0);
    const fileChars = state.materials.reduce((sum, file) => sum + file.extractedText.length, 0);
    const approximateBytes = new Blob([JSON.stringify(state)]).size;
    const percentage = Math.min(100, Math.round((approximateBytes / (5 * 1024 * 1024)) * 100));

    openModal(`
      <div class="modal-header">
        <div><h2 id="modal-title">本地存储</h2><p>所有笔记与解析结果都保存在当前浏览器中</p></div>
        <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
      </div>
      <div class="modal-body">
        <div class="storage-details">
          <strong style="color:var(--ink)">约 ${formatFileSize(approximateBytes)}</strong>
          <div class="storage-meter"><span style="width:${Math.max(2, percentage)}%"></span></div>
          <p style="margin:0">${state.notes.length} 篇笔记 · ${state.materials.length} 份课件 · ${noteChars + fileChars} 个文字字符</p>
          <p>笔记与摘要存于 localStorage，原课件存于浏览器 IndexedDB。清理浏览器站点数据会删除这些内容。</p>
        </div>
        <div style="display:flex;gap:9px;margin-top:20px">
          <button class="button button-secondary" type="button" data-action="export-data">${icon("download")}导出文字备份</button>
          <button class="button button-danger" type="button" data-action="reset-data">${icon("trash")}清空所有数据</button>
        </div>
      </div>
    `);
  }

  function exportData() {
    const exportState = {
      exportedAt: new Date().toISOString(),
      notes: state.notes,
      materials: state.materials,
      note: "此备份包含笔记和课件提取文字，不包含原课件文件。",
    };
    const blob = new Blob([JSON.stringify(exportState, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `知序笔记备份-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("文字备份已导出。");
  }

  function confirmResetData() {
    openModal(`
      <div class="modal-header">
        <div><h2 id="modal-title">清空所有学习数据？</h2><p>此操作无法撤销</p></div>
        <button class="icon-button modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
      </div>
      <div class="modal-body">
        <p class="confirm-copy">所有课程笔记、课件记录与保存在浏览器中的原文件都会被删除。建议先导出文字备份。</p>
      </div>
      <div class="modal-footer">
        <button class="button button-secondary" type="button" data-action="close-modal">取消</button>
        <button class="button button-danger" type="button" data-action="confirm-reset-data">${icon("trash")}确认清空</button>
      </div>
    `);
  }

  async function resetData() {
    localStorage.removeItem(STORAGE_KEY);
    try {
      const database = await openDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).clear();
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
      database.close();
    } catch (error) {
      console.warn("本地原文件清理失败。", error);
    }
    state = {
      notes: [],
      materials: [],
      weeklyGoal: 4,
      version: 2,
    };
    persist();
    closeModal();
    render();
    toast("学习数据已清空。");
  }

  function openSidebar() {
    sidebar.classList.add("is-open");
    sidebarScrim.classList.add("is-open");
  }

  function closeSidebar() {
    sidebar.classList.remove("is-open");
    sidebarScrim.classList.remove("is-open");
  }

  function handleAction(action, element) {
    const id = element.dataset.id;
    switch (action) {
      case "add-note":
        openNoteEditor();
        break;
      case "upload-file":
        openUploadDialog();
        break;
      case "close-modal":
        closeModal();
        break;
      case "open-note":
        openNoteReader(id);
        break;
      case "edit-note": {
        const note = state.notes.find((item) => item.id === id);
        if (note) openNoteEditor(note);
        break;
      }
      case "delete-note":
        deleteNote(id);
        break;
      case "confirm-delete-note":
        state.notes = state.notes.filter((note) => note.id !== id);
        persist();
        closeModal();
        render();
        toast("笔记已删除。");
        break;
      case "toggle-favorite":
        toggleFavorite(id);
        break;
      case "copy-note":
        copyNote(id);
        break;
      case "resummarize-note":
        resummarizeNote(id);
        break;
      case "open-material":
        openMaterialPreview(id);
        break;
      case "download-material":
        downloadMaterial(id);
        break;
      case "delete-material":
        deleteMaterial(id);
        break;
      case "confirm-delete-material":
        state.materials = state.materials.filter((file) => file.id !== id);
        persist();
        deleteFileBlob(id);
        closeModal();
        render();
        toast("课件已删除。");
        break;
      case "resummarize-material":
        resummarizeMaterial(id);
        break;
      case "material-to-note":
        materialToNote(id);
        break;
      case "remove-pending":
        pendingFiles.splice(Number(element.dataset.index), 1);
        updatePendingFileList();
        break;
      case "start-upload":
        startUpload();
        break;
      case "show-storage":
        showStorageInfo();
        break;
      case "export-data":
        exportData();
        break;
      case "reset-data":
        confirmResetData();
        break;
      case "confirm-reset-data":
        resetData();
        break;
      case "open-sidebar":
        openSidebar();
        break;
      case "close-sidebar":
        closeSidebar();
        break;
      default:
        break;
    }
  }

  document.addEventListener("click", (event) => {
    const actionTarget = event.target.closest("[data-action]");
    if (actionTarget) {
      const card = actionTarget.closest(".note-card, .file-card, .note-row");
      const isNestedInsideOpenCard =
        actionTarget.dataset.action === "open-note" ||
        actionTarget.dataset.action === "open-material";
      if (card && !isNestedInsideOpenCard && !actionTarget.matches("[data-action]")) return;
      event.preventDefault();
      event.stopPropagation();
      handleAction(actionTarget.dataset.action, actionTarget);
      return;
    }

    const viewTarget = event.target.closest("[data-view]");
    if (viewTarget) {
      setView(viewTarget.dataset.view);
      return;
    }

    const noteFilterTarget = event.target.closest("[data-note-filter]");
    if (noteFilterTarget) {
      noteFilter = noteFilterTarget.dataset.noteFilter;
      render();
      return;
    }

    const layoutTarget = event.target.closest("[data-note-layout]");
    if (layoutTarget) {
      noteLayout = layoutTarget.dataset.noteLayout;
      render();
      return;
    }

    const materialFilterTarget = event.target.closest("[data-material-filter]");
    if (materialFilterTarget) {
      materialFilter = materialFilterTarget.dataset.materialFilter;
      render();
      return;
    }

    if (event.target === modalRoot) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    const card = event.target.closest?.(".note-card, .file-card, .note-row");
    if (card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      card.click();
    }
    if (event.key === "Escape") {
      if (modalRoot.classList.contains("is-open")) closeModal();
      else closeSidebar();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (window.innerWidth <= 760) searchInput.closest(".search-box").classList.add("is-expanded");
      searchInput.focus();
    }
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "note-form") {
      event.preventDefault();
      saveNote(event.target);
    }
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    render();
  });

  searchInput.closest(".search-box").addEventListener("click", () => {
    if (window.innerWidth <= 760) {
      searchInput.closest(".search-box").classList.add("is-expanded");
      searchInput.focus();
    }
  });

  searchInput.addEventListener("blur", () => {
    window.setTimeout(() => {
      if (window.innerWidth <= 760 && !searchInput.value) {
        searchInput.closest(".search-box").classList.remove("is-expanded");
      }
    }, 180);
  });

  window.addEventListener("beforeunload", () => {
    document.body.style.overflow = "";
  });

  render();
})();
