# Wild UI

[shadcn/ui 能力对照与补齐顺序](docs/shadcn-coverage.md)

纸感底色、陶瓷般的按压反馈。一套面向 React 工具站、内容站和轻量后台的 UI 组件库。无需 Tailwind，支持浅色 / 暗色，以及「克制 / 标准 / 狂野」三档视觉强度。

![Wild UI 文档：狂野档的可交互 Select 示例](docs/select-preview.png)

> npm 包名为 `wild-ui`。本仓库使用 pnpm，使用方可用 npm 或 pnpm 安装。

## 先试用

需要 Node.js 20.19+（20.x）或 22.12+，以及 pnpm 10.30.1（见 package.json）。

```sh
git clone git@github.com:inkloom-im/wild-ui.git
cd wild-ui
corepack enable pnpm
pnpm install --frozen-lockfile
pnpm run dev
```

打开终端显示的地址。用 **Ctrl / ⌘ + K** 搜中文、英文组件名或参数；组件页可以直接操作、调参数、复制 TSX。想看组件怎么配合使用，试「预设工作台」的创建与删除流程，或在 Drawer 示例里切换导出格式、推进任务进度。文档默认使用「狂野」档。业务场景还包含可提交、筛选和重试的后台任务队列，详见 [业务场景路线图](docs/business-patterns.md)。

## 统一密度与语言

在文档首页的「业务场景」进入「设计系统」，或访问 `#/patterns/system`。先翻到第二页，再用方向键切换语言和密度。表格会保留页码和搜索条件，示例下方的代码会随设置更新。小屏下表格使用卡片。

```tsx
import { useState } from 'react';
import { LocaleProvider, Theme, Pagination, type Density, type Locale } from 'wild-ui';
import 'wild-ui/styles.css';

export function ModelPages({ locale, density }: { locale: Locale; density: Density }) {
  const [page, setPage] = useState(1);
  return (
    <LocaleProvider locale={locale}>
      <Theme density={density}>
        <Pagination page={page} total={120} pageSize={20} onPageChange={setPage} />
      </Theme>
    </LocaleProvider>
  );
}
```

### 从单组件配置迁移

1. 用 `LocaleProvider` 包住最外层 `Theme`，传入 `zh-CN` 或 `en-US`。`Theme` 将语言写入 `lang`。未使用 Provider 时，各组件保留原有默认语言。可用 `useLocale()` 获取当前语言，未配置时返回 `undefined`。
2. 保留业务字段、错误信息和特殊提示。显式传入的组件文案优先。可逐项移除与内置翻译重复的 `labels`。内置中英文案覆盖表单、日期、表格、筛选、分页、对话框关闭按钮、通知、命令面板和 AI 对话组件。业务数据、模型返回的消息和浏览器原生校验文案分别由业务方、模型及浏览器决定。
3. 为 `Theme` 选择 `comfortable` 或 `compact`。默认舒适，内层主题继承外层密度。按钮、表单控件、卡片和表格共享设置。需要局部调整时保留显式 `DataTable.density`、`Form.Field.density` 或 `Card.density`。卡片仍接受 `normal` 和 `flush`。自定义组件可读取 `useDensity()` 和 CSS 变量 `--rw-control-height`、`--rw-stack-gap`。
4. 虚拟表格请保持 `rows`、`getRowId` 和 `selection.isRowSelectable` 的引用稳定。更改数据、已选 ID 集合或展开行时创建新对象。这样勾选和调整列宽时可以复用行索引。

组件库提供 ESM 命名导出，样式需单独导入。`pnpm run test:pack` 会在 React 18 和 19 的使用方项目中验证安装及渲染，并检查只引用 Button 的产物是否排除了表格、图表、日历和 AI 对话模块。完整组合示例可参考 [界面设置](demo/system-demo.tsx) 和 [模型服务管理台](demo/model-admin.tsx)。

## 在 React 项目里用

在本仓库执行：

```sh
pnpm run build
pnpm pack
```

把生成的压缩包带到使用方项目根目录，按实际版本号安装。例如：

```sh
pnpm add ./wild-ui-0.2.0-rc.2.tgz
```

支持 React / React DOM 18.2+（18.x）或 19.x。包提供 ESM、TypeScript 类型和独立样式入口。

```tsx
import { Button, Theme, ThemedSelect } from 'wild-ui';
import 'wild-ui/styles.css';

const periods = [
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
];

export function ReportSettings() {
  return (
    <Theme scheme="light" wildness="wild">
      <ThemedSelect label="统计周期" name="period" options={periods} defaultValue="weekly" />
      <Button>保存设置</Button>
    </Theme>
  );
}
```

## 按业务场景选组件

| 场景 | 组件 |
| --- | --- |
| 操作、录入与校验 | `Button`、`TextField`、`TextArea`、`Field` |
| 短列表单选 | `ThemedSelect`：触发框与菜单共享主题，支持键盘选择 |
| 长列表、搜索和多选 | `Combobox`：支持搜索单选和带标签的多选。跨页选择与远程加载由应用管理 |
| 勾选、开关和数值调节 | `Checkbox`、`Switch`、`Segmented`、`Slider` |
| 列表导航 | `Pagination`：支持应用控制页码、请求中禁用、窄屏模式和本地化。 |
| 键值详情 | `DescriptionList` 支持响应式分栏、长文本折叠、敏感值遮蔽和复制原文。 |
| 信息和加载状态 | `Card`、`Badge`、`Skeleton`、`Progress` |
| 确认、侧栏和操作反馈 | `Dialog`、`Drawer`、`DropdownMenu`、`Toast` |

文档示例采用主题下拉。已有代码的 `Select` 原生 API 暂保留兼容，新页面优先选 `ThemedSelect`。

## 主题与动效

`Theme` 在当前子树内生效，不修改全局 `body`。可通过 `style` 覆盖 `--rw-accent` 等变量；浮层会继承最近的主题。非 React 页面也能单独使用 `wild-ui/tokens.css`，在容器设置 `data-rw-theme` 和 `data-rw-wildness` 即可读取变量，但不会获得 React 组件。

按钮有短行程按压，主题下拉轻移淡入、快速收起；尊重系统的「减弱动态效果」。详情见 [设计原则](DESIGN.md)、[动效规范](MOTION.md) 和 [跨项目接入](docs/adoption.md)。

## 构建与验证

```sh
pnpm run check                   # 类型、单测、组件库与静态文档构建
pnpm exec playwright install chromium
pnpm run test:browser            # 键盘、窄屏、主题和交互回归
pnpm run test:pack               # React 18 / 19 独立消费者的包验证，不发布
```

Cloudflare Workers 的 Build command 使用 `pnpm run build:demo`；pnpm 版本取自 `packageManager`，现有 Wrangler 部署命令与静态产物目录不变。

文档产物在 `site-dist/`，可用 `pnpm run preview` 预览。页面用哈希路由，不需要服务器重写；文档站不打入 npm 包。

## AI 对话工作台

在 `#/patterns/ai-workbench` 与 `#/patterns/ai-workbench/code` 之间切换，可分别试用文档审阅和代码助手。切换模式会保留当前页面中的草稿。代码助手使用本地示例回复，可用 `@` 引用画布内容，或粘贴至少 500 个字符作为附件。示例只取第一份附件或第一条引用，不执行代码，也不会把代码发给审阅服务。

点击回复中的「打开画布」，编辑后逐段采纳或驳回差异，再确认保存。保存会生成检查点，可通过「回退到此点」恢复旧版本。草稿和版本只保留在当前工作台内，刷新或离开工作台前请复制所需内容。接入应用时，给 `AIChat` 或 `CodeBlock` 传入 `onOpenCode={({ code, language }) => …}` 即可连接自有编辑器。

在代码助手的「会话历史」中可新建会话、搜索消息或标题、重命名和删除。切换时保留输入草稿和回答版本，停止当前生成。会话、草稿和附件原文写入当前标签页的 sessionStorage，刷新会恢复，写入失败会提示。代码画布只在当前页面共享，不写入存储。业务接入可用 `ConversationHistory` 管理列表，按会话 ID 设置 `AIChat` 的 `key`，用 `initialSession` 和 `onSessionChange` 读写各自的 `ChatSession`。会话包含输入和附件原文，请按业务权限和保留策略管理。

通过快捷指令 `/json`、`/md`、`/code` 生成 `Artifact`。展开后可查看格式化结果或原文，下载始终使用原文。点「预计 Token」可查看历史、当前输入、引用和附件的占用，取消「携带历史」后只发送当前问题。代码助手的示例容量为 4096，管理台模型对话为 8192。默认按每四个 ASCII 字符或一个非 ASCII 字符约一个 Token 估算。可传入 `countTokens`，服务端仍需按实际模型校验请求和输出预算。

### 文档审阅

运行 `pnpm dev` 或构建后运行 `pnpm run preview --host 127.0.0.1`。未配置云端密钥时，审阅默认使用 `127.0.0.1:18089` 的 Qwen4 服务。也可在 `.env.local` 或服务进程设置 `WORKBENCH_REVIEW_PROVIDER=qwen4` 显式使用本地模型，模型 ID 通过 `WORKBENCH_REVIEW_QWEN_MODEL` 覆盖。

要使用 OpenAI，请设置 `WORKBENCH_REVIEW_PROVIDER=openai` 和 `OPENAI_API_KEY`。默认模型为 `gpt-5.4-mini`，可用 `OPENAI_REVIEW_MODEL` 更换。工作台在发送前显示当前使用的服务。

工作台读取 64 KiB 以内的 UTF-8 Markdown 或 TXT。选中文件并引用后，点击发送会将这份稿件和指令交给当前模型。本地 Qwen4 仍受启动时配置的上下文限制。右栏采纳后可下载更新的稿件，下载保留文件扩展名和原有 BOM。

本地 Vite 的 `POST /api/workbench/review` 只接受来自本机的同源请求。纯静态部署可运行示例。要在部署站点启用真实审阅，需要提供有认证保护的同源服务端入口，密钥由服务端持有。

[MIT License](LICENSE)

### DataTable & BulkActions

在 `#/patterns/model-admin/pagination` 试用万条分页示例。表格容器宽度不超过 640 像素时自动切换为卡片，勾选、排序和分页由管理台保留。普通分页可手动开启「窄屏卡片」。虚拟滚动使用原生表格测量行高，小屏仍可横向滚动。组件接入示例见 [生产接入指南](docs/production-foundations.md)。

高级筛选支持枚举和数值范围，范围包含边界。组内可选全部满足或任一满足，结果与搜索、状态和部署时间取交集。点击「应用条件」后可在「保存视图」中命名保存。刷新后点「应用」可恢复筛选、排序、密度、列宽、顺序和显隐。日期按保存时的实际起止时间恢复。视图保存在当前浏览器，接入时请按账号和数据集区分 `storageKey`。

「导出 CSV」提供当前页、跨页选中行和全部筛选结果。虚拟滚动没有分页，只提供后两种。导出遵循可见数据列和列顺序，排除操作列。接入时为 `tableCsv(rows, columns, tableProps)` 提供明确的列取值函数，再调用 `downloadCsv(csv, filename)`。服务端分页时需先请求授权范围内的完整结果。

在管理台点击「模拟空数据」「模拟加载失败」「模拟无权限」，或搜索不存在的名称，可检查四种状态及恢复动作。无权限仅演示界面，真实访问控制由服务端负责。

「新增模型」和「编辑模型」支持动态增删参数、重复名称校验和按运行状态显示重试次数。`useFormList` 返回稳定的行 ID，适合用于字段名和 React key。`Upload` 支持单文件拖放、预览、取消、进度和重试。演示只在本页模拟上传，勾选「模拟下次上传失败」后添加文件即可体验重试。实际上传需自行实现 `upload(file, { signal, report })`，使用 `report(0…100)` 上报进度并响应中止信号，在服务端校验文件。

Use `DataTable` with typed columns, `getRowId`, and the current page of rows. Sorting and selection are controlled; page-level selection preserves IDs from other pages. Use `BulkActions` for localized selection counts, an optional clear callback, and app-owned mutations. See the model service admin demo in the local docs and [business patterns](docs/business-patterns.md) for the behavior contract.


## 新场景与接入

| 路由 | 可体验的操作 |
| --- | --- |
| `#/patterns/system` | 展开「定制主题」，调整品牌色、圆角、阴影和字体。通过 JSON 交换四个变量，或复制下方的 Theme 配置。 |
| `#/patterns/business` | 查询一万条模拟数据、排序、分页、配置授权、模拟部署。拖动树节点和仪表盘标题排序，也可使用箭头按钮。 |
| `#/patterns/playground` | 编辑受限 JSX 或 SchemaForm JSON，即时查看组件和提交结果。 |
| `#/patterns/ai-workbench/code` | 切换会话，粘贴长文本，再刷新页面验证恢复。 |
| `#/patterns/ai-lab` | 选择或收藏模板，填入变量，附加一张图片、一份文本文件或一段录音，对比两个模型的流式结果。 |

### 数据组件

`ServerDataTable` 接收 `load({ page, pageSize, sort, filters, signal })`，返回 `Promise<{ rows, total }>`。页码从 1 开始，total 是筛选后的总数。把 signal 传给 fetch，就能取消旧请求。切换数据源时同步修改 refreshKey。Vite 开发和预览服务在 `/api/wild-directory` 提供模拟后端，静态站点没有此路由时使用本地数据。模拟部署仅写入示例的操作记录。

`SchemaForm` 的字段名必须唯一。visibleWhen 仅引用前面的字段，隐藏字段不提交。用 parseFields 检查外部 JSON，生产服务仍需执行自己的权限和数据校验。Tree 的节点 ID 在整棵树中唯一，搜索覆盖已加载节点，拖动排序由 onMove 更新同级静态节点。切换整棵树的数据源时用 key 重置懒加载缓存。

### 模型服务

模型对比默认离线。真实模式由宿主提供同源 `POST /api/chat/completions`，返回 `text/event-stream`。服务端负责认证、模型白名单、限额和上游密钥，前端只传模型标识、消息和附件。只有明确开启同源服务并点击发送，才会把内容发给两个模型。请确认模型支持相应的图片或 WAV 格式。录音需要浏览器授权，最长 30 秒。可直接将 `createChatStream({ model, endpoint })` 传给 AIChat 的 stream。

### 设计变量

执行 `pnpm run build:figma` 后，将 figma/dist 下的 code.js 和 ui.html 用于自己的 Figma 开发插件，保留该插件的 manifest 和 ID。入口分别指向这两个文件。插件不联网。把主题编辑器下载的 JSON 粘贴到插件内，点击写入变量。读取时将输出保存为 JSON 后导入主题编辑器。只读写 Wild UI 变量集合的默认模式。brand 使用不透明 RGB，radius 为 0 到 24 的整数像素，shadow 为 0 到 10 的整数像素，font 为 system、mono 或 serif。遇到别名和冲突类型会停止。

### 工程工具

- 安装包含这些改动的组件包后，用 `pnpm exec wild-ui list` 查看组件名，`pnpm exec wild-ui add Button SchemaForm` 在 src/ui 下生成按需导出入口。需在应用入口导入一次 wild-ui/styles.css。迁移范围见 [更新记录](CHANGELOG.md)。
- `pnpm run check` 包含库构建、测试、Figma 插件与站点构建。size 检查将 dist 中 JS 和 CSS 分别拼接后 gzip，预算分别为 96,000 和 36,000 字节。按需引入由 test:pack 独立验证。
- 在已构建站点后运行 `pnpm run test:visual`。当前两张基线在 Windows Chrome 下生成，可用 PLAYWRIGHT_CHROMIUM_EXECUTABLE 指定浏览器。新增系统或调整设计时，审阅差异后使用 `--update-snapshots` 生成对应平台基线。
- 新 RC 版本和代码提交后，运行 `pnpm run release:prepare` 预览。加 `--write` 更新发布工作流中的候选提交和版本。审阅差异合入 main 后，手动触发原有工作流，自动构建、校验、发布到 next 并核对 npm 产物。准备脚本不会发布包。
