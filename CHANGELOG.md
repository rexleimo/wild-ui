# 更新记录

## 0.2.0-rc.2 · 2026-12-13

- 新增 ServerDataTable、SchemaForm、Tree、Cascader、Transfer、Steps、Timeline、Dashboard 和 AgentPanel。
- LocaleProvider 覆盖 AI、命令面板、通知和常用弹窗的内置文案。显式标签继续优先，未指定语言时沿用原组件默认值。
- 新增主题编辑与变量文件交换、业务组件示例、模型对比和受限 JSX / JSON Playground。
- 代码助手在同一标签页内恢复消息、回答版本、草稿和文本附件。共享画布和操作确认不写入存储。
- 提供按需生成入口的 CLI、候选版本准备、包大小检查和截图回归。

### 迁移

原有包根导入和样式入口保持兼容。使用历史私有路径的项目，可在安装新版后先运行
`pnpm exec wild-ui migrate Button Card --dry-run` 检查 src/ui 下的同名 .ts 文件。
移除 --dry-run 后只会更新精确匹配的单行导出，例如
`export { Button } from 'wild-ui/dist/button.js';`。其他自定义封装保持原样并提示冲突。

## 0.2.0-rc.1 候选

密度、语言、设计系统页面、按需加载和包消费验证。候选版本是否已经发布以 npm 仓库为准。
