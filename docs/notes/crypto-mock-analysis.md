# 为什么直接 Mock crypto.randomUUID 不成功？

## 🔍 问题分析

### 1. **ESM 模块系统的限制**

Node.js 内置模块（如 `crypto`）在 ESM 环境下有特殊的保护机制：

```typescript
// ❌ 这样不工作
vi.mock("crypto", () => ({
  randomUUID: vi.fn()
}));
```

**原因：**

- ESM 模块的命名空间对象是**不可配置的**（non-configurable）
- Node.js 内置模块被特殊保护，防止运行时修改
- Vitest 无法重写这些模块的导出

### 2. **Vitest 的 Mock 机制**

Vitest 的 `vi.mock()` 工作原理：

1. 拦截模块导入
2. 替换模块的导出对象
3. 但对于内置模块，这个过程会失败

### 3. **错误信息解读**

```
[vitest] No "default" export is defined on the "crypto" mock.
```

这个错误表明：

- Vitest 期望 mock 对象有 `default` 导出
- 但 Node.js 内置模块的结构比较特殊
- 即使添加 `default` 导出也无法解决根本问题

## 🛠️ 技术深度分析

### ESM vs CommonJS 的差异

```typescript
// CommonJS - 可以被 mock
const crypto = require('crypto');
// 这个对象可以被修改

// ESM - 不可以被直接 mock  
import { randomUUID } from 'crypto';
// 这个绑定是只读的，不可重新分配
```

### Node.js 内置模块的特殊性

1. **模块解析优先级**：内置模块优先级最高
2. **命名空间保护**：防止恶意代码修改核心功能
3. **性能优化**：内置模块经过特殊优化

## ✅ 为什么我们的解决方案有效？

### 方案1: 包装函数

```typescript
const cryptoUtils = {
  generateUUID: () => require("node:crypto").randomUUID()
};
// ✅ 我们 mock 的是自己的函数，不是内置模块
```

### 方案2: 依赖注入

```typescript
const createGenerator = (uuidFn = crypto.randomUUID) => {
  return () => uuidFn();
};
// ✅ 通过参数传递，避开了直接 mock 内置模块
```

### 方案3: 类方法 Mock

```typescript
class Service {
  generateUUID() { return crypto.randomUUID(); }
}
// ✅ vi.spyOn 可以替换实例方法
```

## 🔬 实验验证

### 实验1: 属性描述符分析

```typescript
const crypto = await import("node:crypto");
const descriptor = Object.getOwnPropertyDescriptor(crypto, "randomUUID");

console.log(descriptor);
// 输出：
// {
//   value: [Function: randomUUID],
//   writable: true,
//   enumerable: true,
//   configurable: false  // ❌ 这是关键问题！
// }
```

**关键发现：`configurable: false` 是 mock 失败的根本原因**

### 实验2: 对比用户对象

```typescript
const userObject = { randomUUID: () => "user" };
const userDescriptor = Object.getOwnPropertyDescriptor(userObject, "randomUUID");

console.log(userDescriptor);
// 输出：
// {
//   value: [Function: randomUUID],
//   writable: true,
//   enumerable: true,
//   configurable: true  // ✅ 用户对象是可配置的
// }
```

### 实验3: 验证不可配置属性无法重新定义

```typescript
// 创建不可配置属性
const testObj = {};
Object.defineProperty(testObj, "method", {
  value: () => "original",
  configurable: false,  // 关键设置
  writable: true
});

// 尝试重新定义（会失败）
try {
  Object.defineProperty(testObj, "method", {
    value: vi.fn(),
    configurable: true
  });
} catch (error) {
  console.log("❌ 无法重新定义:", error.message);
  // TypeError: Cannot redefine property: method
}
```

### 实验4: vi.mock 内部机制模拟

```typescript
const mockCrypto = () => {
  try {
    const crypto = require("node:crypto");
    
    // 检查是否可配置
    const descriptor = Object.getOwnPropertyDescriptor(crypto, "randomUUID");
    if (!descriptor?.configurable) {
      throw new Error("Cannot redefine non-configurable property");
    }
    
    // vi.mock 尝试做的事情
    Object.defineProperty(crypto, "randomUUID", {
      value: vi.fn(),
      configurable: true
    });
    
    return true;
  } catch (error) {
    console.log("🚫 Mock 失败:", error.message);
    return false;
  }
};

// 结果：false - 证实了我们的理论
```

### 实验5: 内置模块保护范围

```typescript
// 检查多个内置模块
const modules = ["node:crypto", "node:fs", "node:path", "node:os"];

for (const moduleName of modules) {
  const mod = await import(moduleName);
  const keys = Object.getOwnPropertyNames(mod).slice(0, 3);
  
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(mod, key);
    if (descriptor && typeof descriptor.value === "function") {
      console.log(`${moduleName}.${key} configurable:`, descriptor.configurable);
      // 结果：所有内置模块函数都是 configurable: false
    }
  }
}
```

## 🎯 核心结论

### 真正的失败原因

1. **不是 ESM vs CommonJS 问题** - 实验显示 Vitest 实际运行在 CommonJS 模式
2. **不是模块解析问题** - 模块可以正常导入
3. **核心问题：`configurable: false`** - Node.js 内置模块的保护机制

### 失败链条

```
Node.js 内置模块保护
    ↓
所有导出函数 configurable: false
    ↓
Object.defineProperty() 无法重新定义
    ↓
vi.mock() 内部依赖 Object.defineProperty()
    ↓
vi.mock("crypto") 失败 💥
```

## 🛡️ Node.js 保护机制

### 为什么要保护内置模块？

1. **安全性** - 防止恶意代码修改核心功能
2. **稳定性** - 确保核心 API 行为一致
3. **性能** - 内置模块经过特殊优化

### 保护范围

所有 Node.js 内置模块都受保护：

- `crypto.randomUUID`
- `fs.readFile`
- `path.join`
- `os.platform`
- 等等...

## 💡 深入理解

### configurable 属性的作用

```typescript
// configurable: true (默认)
const obj1 = { prop: "value" };
delete obj1.prop;  // ✅ 可以删除
Object.defineProperty(obj1, "prop", { value: "new" });  // ✅ 可以重新定义

// configurable: false
const obj2 = {};
Object.defineProperty(obj2, "prop", { 
  value: "value", 
  configurable: false 
});
delete obj2.prop;  // ❌ 无法删除
Object.defineProperty(obj2, "prop", { value: "new" });  // ❌ 无法重新定义
```

### Vitest 环境特殊性

实验发现：

- 虽然使用 ESM 语法，但 Vitest 实际运行在 CommonJS 环境
- `typeof module !== "undefined"` 返回 `true`
- `__dirname` 和 `__filename` 可用
- 这解释了某些行为与预期不同的原因

## 🚀 实用建议

### 选择合适的方案

| 场景 | 推荐方案 | 理由 |
|------|----------|------|
| 新项目 | 依赖注入 | 设计时就考虑可测试性 |
| 现有项目 | 包装函数 | 最小改动，最大效果 |
| 复杂场景 | 配置化 | 支持多种环境和需求 |
| 简单测试 | 环境变量 | 快速实现，适合原型 |
| 类/对象 | vi.spyOn | 利用现有结构 |

### 最佳实践

1. **设计阶段考虑可测试性**

   ```typescript
   // ✅ 好的设计
   class UserService {
     constructor(private uuidGenerator = crypto.randomUUID) {}
     
     createUser(name: string) {
       return { id: this.uuidGenerator(), name };
     }
   }
   
   // ❌ 难以测试的设计
   class UserService {
     createUser(name: string) {
       return { id: crypto.randomUUID(), name };  // 硬编码依赖
     }
   }
   ```

2. **创建抽象层**

   ```typescript
   // utils/crypto.ts
   export const cryptoUtils = {
     generateUUID: () => crypto.randomUUID(),
     generateSecureRandom: (size: number) => crypto.randomBytes(size)
   };
   
   // 在测试中轻松 mock
   cryptoUtils.generateUUID = vi.fn().mockReturnValue("test-uuid");
   ```

3. **使用工厂模式**

   ```typescript
   export const createUUIDGenerator = (options?: { test?: boolean }) => {
     if (options?.test) {
       let counter = 0;
       return () => `test-uuid-${++counter}`;
     }
     return crypto.randomUUID;
   };
   ```

## 🔍 调试技巧

### 检查属性是否可 mock

```typescript
const checkMockable = (obj: any, prop: string) => {
  const descriptor = Object.getOwnPropertyDescriptor(obj, prop);
  console.log(`${prop} 可 mock:`, descriptor?.configurable);
  return descriptor?.configurable;
};

// 使用
checkMockable(crypto, "randomUUID");  // false - 不可 mock
checkMockable(myObject, "method");    // true - 可 mock
```

### Mock 失败时的诊断

```typescript
const diagnoseMockFailure = (moduleName: string, functionName: string) => {
  try {
    const mod = require(moduleName);
    const descriptor = Object.getOwnPropertyDescriptor(mod, functionName);
    
    console.log(`模块: ${moduleName}`);
    console.log(`函数: ${functionName}`);
    console.log(`可配置: ${descriptor?.configurable}`);
    console.log(`可写: ${descriptor?.writable}`);
    console.log(`可枚举: ${descriptor?.enumerable}`);
    
    if (!descriptor?.configurable) {
      console.log("❌ 无法 mock: configurable: false");
      console.log("💡 建议使用包装函数或依赖注入");
    } else {
      console.log("✅ 可以 mock");
    }
  } catch (error) {
    console.log("❌ 模块加载失败:", error.message);
  }
};

// 使用
diagnoseMockFailure("crypto", "randomUUID");
```

## 📚 相关资源

### 官方文档

- [Vitest Mocking Guide](https://vitest.dev/guide/mocking.html)
- [Node.js Crypto Module](https://nodejs.org/api/crypto.html)
- [Object.defineProperty MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty)

### 社区讨论

- [Vitest GitHub Issues: ESM Mocking](https://github.com/vitest-dev/vitest/issues?q=esm+mock)
- [Node.js Built-in Module Protection](https://nodejs.org/api/modules.html#modules_module_builtin_modules)

## 🎓 总结

通过深入分析和实验，我们发现：

1. **根本原因**：`configurable: false` 是 crypto mock 失败的核心
2. **保护机制**：Node.js 有意保护内置模块不被修改
3. **解决方案**：绕过而非对抗，创建可 mock 的抽象层
4. **最佳实践**：在设计阶段就考虑可测试性

记住：**不要试图直接 mock 内置模块，而是创建可控的抽象层**。这不仅解决了测试问题，还提高了代码的可维护性和灵活性。
