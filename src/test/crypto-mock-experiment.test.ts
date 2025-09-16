import { describe, it, expect, vi } from "vitest";

describe("🔬 crypto Mock 失败原因实验", () => {
  describe("实验1: 验证 ESM 模块不可配置性", () => {
    it("should demonstrate that crypto module properties are non-configurable", async () => {
      const crypto = await import("node:crypto");

      // 检查 randomUUID 属性描述符
      const descriptor = Object.getOwnPropertyDescriptor(crypto, "randomUUID");

      console.log("randomUUID 属性描述符:", descriptor);

      // 验证属性是否可配置
      expect(descriptor?.configurable).toBe(false);
      expect(descriptor?.writable).toBe(false);
    });

    it("should show that we cannot reassign crypto.randomUUID", async () => {
      const crypto = await import("node:crypto");

      // 尝试重新赋值（这应该失败）
      expect(() => {
        // @ts-ignore - 故意违反 TypeScript 检查
        crypto.randomUUID = vi.fn();
      }).toThrow();
    });
  });

  describe("实验2: 对比不同模块类型", () => {
    it("should show difference between built-in and user modules", async () => {
      // 1. 内置模块 - 不可修改
      const crypto = await import("node:crypto");
      const cryptoDescriptor = Object.getOwnPropertyDescriptor(
        crypto,
        "randomUUID"
      );

      // 2. 用户模块 - 可修改
      const userModule = { randomUUID: () => "user-uuid" };
      const userDescriptor = Object.getOwnPropertyDescriptor(
        userModule,
        "randomUUID"
      );

      console.log("内置模块 crypto.randomUUID:", cryptoDescriptor);
      console.log("用户模块 randomUUID:", userDescriptor);

      // 验证差异
      expect(cryptoDescriptor?.configurable).toBe(false);
      expect(userDescriptor?.configurable).toBe(true);
    });
  });

  describe("实验3: vi.mock 的工作原理", () => {
    // 创建一个可以被 mock 的模块
    const mockableModule = {
      getValue: () => "original",
      asyncGetValue: async () => "async-original",
    };

    it("should successfully mock user-defined module", () => {
      // 这个可以成功 mock
      const spy = vi.spyOn(mockableModule, "getValue");
      spy.mockReturnValue("mocked");

      expect(mockableModule.getValue()).toBe("mocked");
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });

    it("should show vi.mock limitations with built-in modules", () => {
      // 这展示了为什么 vi.mock("crypto") 不工作

      // 模拟 vi.mock 的内部工作原理
      const attemptToMockBuiltIn = () => {
        try {
          // 这是 vi.mock 内部尝试做的事情
          const crypto = require("node:crypto");

          // 尝试替换属性（这会失败）
          Object.defineProperty(crypto, "randomUUID", {
            value: vi.fn(),
            configurable: true,
            writable: true,
          });

          return true;
        } catch (error) {
          console.log("Mock 失败原因:", error);
          return false;
        }
      };

      const mockSuccess = attemptToMockBuiltIn();
      expect(mockSuccess).toBe(false);
    });
  });

  describe("实验4: 验证我们的解决方案为什么有效", () => {
    it("should demonstrate why wrapper functions work", () => {
      // 包装函数方案
      const wrapper = {
        generateUUID: () => require("node:crypto").randomUUID(),
      };

      // 检查包装函数的属性
      const descriptor = Object.getOwnPropertyDescriptor(
        wrapper,
        "generateUUID"
      );

      console.log("包装函数属性:", descriptor);

      // 验证包装函数是可配置的
      expect(descriptor?.configurable).toBe(true);
      expect(descriptor?.writable).toBe(true);

      // 因此可以被 mock
      const mockFn = vi.fn().mockReturnValue("wrapper-mocked");
      wrapper.generateUUID = mockFn;

      expect(wrapper.generateUUID()).toBe("wrapper-mocked");
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    it("should demonstrate why dependency injection works", () => {
      // 依赖注入方案
      const createGenerator = (uuidFn = require("node:crypto").randomUUID) => {
        return () => uuidFn();
      };

      // 注入 mock 函数
      const mockUuidFn = vi.fn().mockReturnValue("injected-mock");
      const generator = createGenerator(mockUuidFn);

      expect(generator()).toBe("injected-mock");
      expect(mockUuidFn).toHaveBeenCalledTimes(1);
    });

    it("should demonstrate why class method mocking works", () => {
      class UUIDService {
        generateUUID() {
          return require("node:crypto").randomUUID();
        }
      }

      const service = new UUIDService();

      // 检查实例方法的属性
      const descriptor = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(service),
        "generateUUID"
      );

      console.log("类方法属性:", descriptor);

      // 实例方法是可配置的
      expect(descriptor?.configurable).toBe(true);

      // 因此可以被 spy
      const spy = vi.spyOn(service, "generateUUID");
      spy.mockReturnValue("class-mocked");

      expect(service.generateUUID()).toBe("class-mocked");
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });
  });

  describe("实验5: Node.js 版本和环境影响", () => {
    it("should show module system information", () => {
      // 检查当前模块系统
      console.log(
        "模块类型:",
        typeof module !== "undefined" ? "CommonJS" : "ESM"
      );
      console.log("__dirname 可用:", typeof __dirname !== "undefined");
      console.log("__filename 可用:", typeof __filename !== "undefined");

      // 在 ESM 中，这些全局变量不可用
      expect(typeof __dirname).toBe("undefined");
      expect(typeof __filename).toBe("undefined");
    });
  });

  describe("实验6: Vitest 特定行为", () => {
    it("should show Vitest environment details", () => {
      console.log("测试环境:", process.env["NODE_ENV"]);
      console.log("Vitest 版本信息:", process.env["VITEST_VERSION"] || "未知");

      // 检查 vi 对象的可用方法
      const viMethods = Object.getOwnPropertyNames(vi).filter(
        (name) => typeof vi[name as keyof typeof vi] === "function"
      );

      console.log("可用的 vi 方法:", viMethods.slice(0, 10)); // 只显示前10个

      expect(viMethods).toContain("mock");
      expect(viMethods).toContain("fn");
      expect(viMethods).toContain("spyOn");
    });
  });
});
