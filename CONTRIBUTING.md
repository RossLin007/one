# Contributing to One API

感谢你有兴趣为 One API 做贡献！本文档将指导你如何参与项目开发。

## 📋 目录

- [行为准则](#行为准则)
- [如何贡献](#如何贡献)
- [开发环境设置](#开发环境设置)
- [代码规范](#代码规范)
- [提交规范](#提交规范)
- [Pull Request 流程](#pull-request-流程)

## 行为准则

请保持友善和尊重。我们希望这是一个欢迎所有人的包容性社区。

## 如何贡献

### 报告 Bug

1. 检查 [Issues](https://github.com/one-api/one/issues) 确认问题未被报告
2. 创建新 Issue，使用 Bug 报告模板
3. 提供详细的复现步骤

### 功能建议

1. 检查现有 Issues 避免重复
2. 创建新 Issue，使用功能请求模板
3. 详细描述使用场景

### 代码贡献

1. Fork 仓库
2. 创建功能分支: `git checkout -b feature/amazing-feature`
3. 提交更改: `git commit -m 'feat: add amazing feature'`
4. 推送分支: `git push origin feature/amazing-feature`
5. 创建 Pull Request

## 开发环境设置

### 前置要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0

### 安装

```bash
# 克隆仓库
git clone https://github.com/one-api/one.git
cd one

# 安装依赖
pnpm install

# 构建所有包
pnpm build

# 运行测试
pnpm test
```

### 项目结构

```
one/
├── packages/
│   ├── core/       # 核心库 - 类型定义和提供商适配器
│   ├── sdk/        # TypeScript SDK
│   └── server/     # API 服务器
└── docs/           # 文档
```

## 代码规范

### TypeScript

- 使用 TypeScript strict mode
- 为所有公共 API 添加 JSDoc 注释
- 使用有意义的变量和函数名

### 格式化

```bash
# 格式化代码
pnpm format

# 检查代码风格
pnpm lint
```

### 测试

- 为所有新功能添加测试
- 保持测试覆盖率 > 80%
- 测试文件放在 `__tests__` 目录

```bash
# 运行测试
pnpm test

# 运行测试并生成覆盖率报告
pnpm test:coverage
```

## 提交规范

我们使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

### Type

- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式（不影响代码运行）
- `refactor`: 重构
- `perf`: 性能优化
- `test`: 测试
- `chore`: 构建过程或辅助工具的变动

### 示例

```
feat(core): add GLM provider support

- Add GLMProvider class
- Add routing for glm-* models
- Update documentation

Closes #123
```

## Pull Request 流程

1. **确保通过所有检查**
   - 所有测试通过
   - 代码已格式化
   - 没有 lint 错误

2. **更新文档**
   - 更新 README 如果添加了新功能
   - 添加/更新 JSDoc 注释

3. **写清晰的 PR 描述**
   - 解释改动内容
   - 关联相关 Issue

4. **等待审核**
   - 维护者会审核你的 PR
   - 根据反馈进行修改

## 发布流程

发布由维护者负责：

1. 更新版本号
2. 更新 CHANGELOG.md
3. 创建 Git tag
4. GitHub Actions 自动发布到 npm

## 获取帮助

- 💬 [Discussions](https://github.com/one-api/one/discussions) - 提问和讨论
- 🐛 [Issues](https://github.com/one-api/one/issues) - 报告问题
- 📧 Email: one-api@example.com

再次感谢你的贡献！🙏
