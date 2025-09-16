import { describe, it, expect, vi } from "vitest";

describe("🎯 crypto Mock 失败的真正原因", () => {
  describe("关键发现：属性描述符分析", () => {
    it("should reveal the real reason crypto mock fails", async () => {
      const crypto = await import("node:crypto");
      const descriptor = Object.getOwnPropertyDescriptor(crypto, "randomUUID");

      console.log("🔍 crypto.randomUUID 属性描述符:", descriptor);

      // 关键发现：
      // - configurable: false ❌ 这是问题所在！
      // - writable: true ✅ 但这个不是问题
      expect(descriptor?.configurable).toBe(false);
      expect(descriptor?.writable).toBe(true);
    });

    it("should compare with mockable properties", () => {
      const userObject = { randomUUID: () => "user" };
      const descriptor = Object.getOwnPropertyDescriptor(
        userObject,
        "randomUUID"
      );

      console.log("🔍 用户对象属性描述符:", descriptor);

      // 用户对象的属性是可配置的
      expect(descriptor?.configurable).toBe(true);
      expect(descriptor?.writable).toBe(true);
    });
  });

  describe("真正的问题：configurable: false", () => {
    it("should demonstrate why configurable:false prevents mocking", () => {
      // 创建一个不可配置的属性来模拟 crypto 的情况
      const testObj = {};

      Object.defineProperty(testObj, "method", {
        value: () => "original",
        configurable: false, // 这是关键！
        writable: true,
        enumerable: true,
      });

      // 尝试重新定义属性（这会失败）
      expect(() => {
        Object.defineProperty(testObj, "method", {
          value: vi.fn(),
          configurable: true,
          writable: true,
        });
      }).toThrow();

      console.log("❌ 无法重新定义 configurable: false 的属性");
    });

    it("should show what Vitest vi.mock tries to do internally", () => {
      // 这模拟了 vi.mock 内部的工作原理
      const mockCrypto = () => {
        try {
          const crypto = require("node:crypto");

          // vi.mock 尝试做的事情：替换模块的导出
          // 但是 crypto.randomUUID 的 configurable: false 阻止了这个操作

          // 检查是否可以重新定义
          const descriptor = Object.getOwnPropertyDescriptor(
            crypto,
            "randomUUID"
          );

          if (!descriptor?.configurable) {
            throw new Error("Cannot redefine non-configurable property");
          }

          // 如果可配置，就替换它
          Object.defineProperty(crypto, "randomUUID", {
            value: vi.fn(),
            configurable: true,
            writable: true,
          });

          return true;
        } catch (error) {
          console.log("🚫 Mock 失败:", error);
          return false;
        }
      };

      const success = mockCrypto();
      expect(success).toBe(false);
    });
  });

  describe("为什么我们的解决方案有效", () => {
    it("should explain wrapper function success", () => {
      // 包装函数方案
      const wrapper = {
        generateUUID: () => require("node:crypto").randomUUID(),
      };

      const descriptor = Object.getOwnPropertyDescriptor(
        wrapper,
        "generateUUID"
      );

      console.log("✅ 包装函数属性:", descriptor);

      // 我们的属性是可配置的！
      expect(descriptor?.configurable).toBe(true);

      // 所以可以被替换
      wrapper.generateUUID = vi.fn().mockReturnValue("mocked");
      expect(wrapper.generateUUID()).toBe("mocked");
    });

    it("should explain dependency injection success", () => {
      // 依赖注入：我们根本不 mock crypto，而是传入替代函数
      const createGenerator = (uuidFn = require("node:crypto").randomUUID) => {
        return () => uuidFn();
      };

      // 传入 mock 函数，完全绕过了 crypto
      const mockFn = vi.fn().mockReturnValue("injected");
      const generator = createGenerator(mockFn);

      expect(generator()).toBe("injected");
      expect(mockFn).toHaveBeenCalledTimes(1);

      console.log("✅ 依赖注入：完全绕过了 crypto 模块");
    });

    it("should explain class method spy success", () => {
      class Service {
        generateUUID() {
          return require("node:crypto").randomUUID();
        }
      }

      const service = new Service();

      // 检查实例方法的可配置性
      const descriptor = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(service),
        "generateUUID"
      );

      console.log("✅ 类方法属性:", descriptor);

      // 类方法是可配置的
      expect(descriptor?.configurable).toBe(true);

      // vi.spyOn 可以替换实例方法
      const spy = vi.spyOn(service, "generateUUID");
      spy.mockReturnValue("class-mocked");

      expect(service.generateUUID()).toBe("class-mocked");

      spy.mockRestore();
    });
  });

  describe("Node.js 内置模块的保护机制", () => {
    it("should show built-in modules are specially protected", async () => {
      // 检查多个内置模块
      const modules = ["node:crypto", "node:fs", "node:path", "node:os"];

      for (const moduleName of modules) {
        const mod = await import(moduleName);
        const keys = Object.getOwnPropertyNames(mod).slice(0, 3); // 只检查前3个

        for (const key of keys) {
          const descriptor = Object.getOwnPropertyDescriptor(mod, key);
          if (descriptor && typeof descriptor.value === "function") {
            console.log(
              `${moduleName}.${key} configurable:`,
              descriptor.configurable
            );

            // 大多数内置模块的函数都是不可配置的
            expect(descriptor.configurable).toBe(false);
          }
        }
      }
    });
  });

  describe("Vitest 环境的特殊性", () => {
    it("should show we are actually in CommonJS mode in Vitest", () => {
      // 实验发现：虽然我们使用 ESM 语法，但 Vitest 实际运行在 CommonJS 模式
      console.log(
        "模块系统:",
        typeof module !== "undefined" ? "CommonJS" : "ESM"
      );
      console.log("__dirname 可用:", typeof __dirname !== "undefined");

      // 这解释了为什么某些行为与预期不同
      expect(typeof module).toBe("object"); // Vitest 提供了 CommonJS 环境
      expect(typeof __dirname).toBe("string");
    });

    it("should demonstrate the real vi.mock limitation", () => {
      // 真正的限制不是 ESM vs CommonJS
      // 而是 Node.js 对内置模块的保护：configurable: false

      const testBuiltInProtection = () => {
        try {
          const crypto = require("node:crypto");

          // 尝试删除属性（这也会失败，因为 configurable: false）
          delete crypto.randomUUID;

          return crypto.randomUUID === undefined;
        } catch (error) {
          return false;
        }
      };

      const deleted = testBuiltInProtection();
      expect(deleted).toBe(false);

      console.log("🛡️ Node.js 保护内置模块不被修改");
    });
  });

  describe("总结：完整的失败链条", () => {
    it("should summarize the complete failure chain", () => {
      console.log(`
🔗 crypto Mock 失败的完整链条：

1. 📦 Node.js 内置模块 (crypto) 被特殊保护
2. 🔒 所有导出函数的 configurable 属性被设为 false  
3. 🚫 Object.defineProperty() 无法重新定义不可配置的属性
4. ⚙️ vi.mock() 内部依赖 Object.defineProperty() 来替换模块导出
5. 💥 因此 vi.mock("crypto") 失败

✅ 我们的解决方案为什么有效：

方案1 (包装函数): 我们 mock 自己的函数，不是内置模块
方案2 (依赖注入): 完全绕过内置模块，传入替代函数  
方案3 (类方法): 实例方法是可配置的，可以被 vi.spyOn
方案4 (配置化): 运行时选择不同的实现
方案5 (环境变量): 根据环境使用不同的逻辑
      `);

      // 这个测试总是通过，只是为了显示总结
      expect(true).toBe(true);
    });
  });
});
