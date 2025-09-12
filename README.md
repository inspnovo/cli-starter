# CLI Starter Template

A template for creating CLI applications with React and Ink, using TypeScript and Vitest for testing.

## 模板概述

这个模板为你提供了一个完整的 CLI 应用程序开发起点，包含：

- React 和 Ink 用于构建 CLI 界面
- TypeScript 用于类型检查
- Vitest 用于单元测试
- 预配置的构建和测试脚本

## 使用模板

### 1. 创建新项目

```bash
# 复制模板到新项目目录
cp -r cli_starter my-new-cli-project
cd my-new-cli-project

# 替换项目名称占位符
# 在 package.json 中将 {{projectName}} 替换为你的项目名称
```

### 2. 安装依赖

```bash
npm install
```

### 3. 开发

```bash
# 开发模式运行
npm run dev

# 运行测试
npm test

# 编译项目
npm run build

# 运行编译后的应用
npm start
```

## 项目结构

```
my-new-cli-project/
├── src/
│   ├── components/
│   │   ├── App.tsx          # 主应用组件
│   │   └── App.test.tsx     # 组件测试
│   ├── test/
│   │   └── setup.ts         # 测试设置
│   └── index.tsx            # CLI 入口文件
├── package.json             # 项目配置
├── tsconfig.json            # TypeScript 配置
└── vitest.config.ts         # Vitest 配置
```

## 核心文件说明

### `src/index.tsx`
CLI 应用的入口点，使用 Ink 渲染主组件。

### `src/components/App.tsx`
主应用组件，包含：
- 欢迎信息显示
- 计数器功能
- 自动退出机制

### `src/components/App.test.tsx`
使用 Vitest 编写的测试文件。

### `src/test/setup.ts`
Vitest 测试环境设置。

## 自定义项目

### 1. 修改项目名称

在 `package.json` 中：
1. 将 `{{projectName}}` 替换为你的项目名称
2. 更新 `description` 字段
3. 更新 `author` 字段

### 2. 修改主组件

编辑 `src/components/App.tsx` 来构建你的 CLI 应用界面。

### 3. 添加新组件

在 `src/components/` 目录中添加新的 React 组件。

### 4. 添加测试

为新组件创建对应的 `.test.tsx` 文件。

## 可用脚本

- `npm run dev`: 开发模式运行应用
- `npm run build`: 编译 TypeScript 代码
- `npm start`: 运行编译后的应用
- `npm test`: 运行测试（监视模式）
- `npm run test:run`: 运行测试（单次运行）
- `npm run test:ui`: 在浏览器中打开 Vitest UI

## 依赖说明

### 核心依赖
- `react`: React 库
- `ink`: 用 React 构建 CLI 应用的库

### 开发依赖
- `typescript`: TypeScript 编译器
- `@types/node`: Node.js 类型定义
- `@types/react`: React 类型定义
- `ts-node`: 直接运行 TypeScript 文件
- `vitest`: 测试框架
- `@vitest/ui`: Vitest UI
- `jsdom`: DOM 环境模拟
- `@types/jsdom`: JSDOM 类型定义
- `@testing-library/react`: React 测试工具

## 构建和发布

要构建项目并使其可作为 CLI 工具使用：

1. 编译项目：`npm run build`
2. 全局安装（开发）：`npm link`
3. 或者发布到 npm：`npm publish`

## 许可证

ISC