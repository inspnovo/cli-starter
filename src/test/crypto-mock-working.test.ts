import { describe, it, expect, vi, beforeEach } from "vitest";

describe("crypto.randomUUID 实用 Mock 方案", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("✅ 方案1: 包装函数 Mock（推荐）", () => {
    // 创建一个可以被 mock 的工具模块
    const cryptoUtils = {
      generateUUID: () => {
        return require("node:crypto").randomUUID();
      },
    };

    it("should mock crypto wrapper successfully", () => {
      const mockUUID = "550e8400-e29b-41d4-a716-446655440000";
      const mockFn = vi.fn().mockReturnValue(mockUUID);

      // 替换包装函数
      cryptoUtils.generateUUID = mockFn;

      const result = cryptoUtils.generateUUID();

      expect(result).toBe(mockUUID);
      expect(mockFn).toHaveBeenCalledTimes(1);
      expect(mockFn).toHaveBeenCalledWith();
    });

    it("should mock multiple calls with different values", () => {
      const mockFn = vi
        .fn()
        .mockReturnValueOnce("uuid-1")
        .mockReturnValueOnce("uuid-2")
        .mockReturnValueOnce("uuid-3");

      cryptoUtils.generateUUID = mockFn;

      const id1 = cryptoUtils.generateUUID();
      const id2 = cryptoUtils.generateUUID();
      const id3 = cryptoUtils.generateUUID();

      expect(id1).toBe("uuid-1");
      expect(id2).toBe("uuid-2");
      expect(id3).toBe("uuid-3");
      expect(mockFn).toHaveBeenCalledTimes(3);
    });

    it("should use spy on wrapper function", () => {
      const spy = vi.spyOn(cryptoUtils, "generateUUID");
      spy.mockReturnValue("spied-uuid");

      const result = cryptoUtils.generateUUID();

      expect(result).toBe("spied-uuid");
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });
  });

  describe("✅ 方案2: 依赖注入模式", () => {
    // 重构函数支持依赖注入
    const createIdGenerator = (uuidFn?: () => string) => {
      const defaultUuidFn = () => require("node:crypto").randomUUID();
      const actualUuidFn = uuidFn || defaultUuidFn;

      return {
        generateId: () => actualUuidFn(),
        generateMultipleIds: (count: number) =>
          Array.from({ length: count }, () => actualUuidFn()),
      };
    };

    it("should inject mock UUID function", () => {
      const mockUUID = "injected-mock-uuid";
      const mockUuidFn = vi.fn().mockReturnValue(mockUUID);

      const generator = createIdGenerator(mockUuidFn);
      const result = generator.generateId();

      expect(result).toBe(mockUUID);
      expect(mockUuidFn).toHaveBeenCalledTimes(1);
    });

    it("should inject mock for multiple IDs", () => {
      let counter = 0;
      const mockUuidFn = vi.fn().mockImplementation(() => {
        counter++;
        return `mock-uuid-${counter.toString().padStart(3, "0")}`;
      });

      const generator = createIdGenerator(mockUuidFn);
      const results = generator.generateMultipleIds(3);

      expect(results).toEqual([
        "mock-uuid-001",
        "mock-uuid-002",
        "mock-uuid-003",
      ]);
      expect(mockUuidFn).toHaveBeenCalledTimes(3);
    });

    it("should use real crypto when no injection", () => {
      const generator = createIdGenerator();
      const result = generator.generateId();

      // 验证真实 UUID 格式
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(result).toMatch(uuidRegex);
      expect(typeof result).toBe("string");
      expect(result).toHaveLength(36);
    });
  });

  describe("✅ 方案3: 类方法 Mock", () => {
    class UUIDService {
      generateUUID(): string {
        return require("node:crypto").randomUUID();
      }

      generateBatch(count: number): string[] {
        return Array.from({ length: count }, () => this.generateUUID());
      }
    }

    it("should mock class method", () => {
      const service = new UUIDService();
      const mockUUID = "class-mocked-uuid";

      const spy = vi.spyOn(service, "generateUUID");
      spy.mockReturnValue(mockUUID);

      const result = service.generateUUID();

      expect(result).toBe(mockUUID);
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockRestore();
    });

    it("should mock class method for batch generation", () => {
      const service = new UUIDService();
      let counter = 0;

      const spy = vi.spyOn(service, "generateUUID");
      spy.mockImplementation(() => {
        counter++;
        return `batch-uuid-${counter}`;
      });

      const results = service.generateBatch(3);

      expect(results).toEqual(["batch-uuid-1", "batch-uuid-2", "batch-uuid-3"]);
      expect(spy).toHaveBeenCalledTimes(3);

      spy.mockRestore();
    });
  });

  describe("✅ 方案4: 配置化 Mock", () => {
    interface UUIDConfig {
      provider: "crypto" | "mock";
      mockValue?: string;
      mockGenerator?: () => string;
    }

    const createConfigurableGenerator = (config: UUIDConfig) => {
      return () => {
        switch (config.provider) {
          case "mock":
            if (config.mockGenerator) {
              return config.mockGenerator();
            }
            return config.mockValue || "default-mock-uuid";
          case "crypto":
          default:
            return require("node:crypto").randomUUID();
        }
      };
    };

    it("should use mock provider with fixed value", () => {
      const config: UUIDConfig = {
        provider: "mock",
        mockValue: "config-mock-uuid",
      };

      const generator = createConfigurableGenerator(config);
      const result = generator();

      expect(result).toBe("config-mock-uuid");
    });

    it("should use mock provider with generator function", () => {
      let counter = 0;
      const config: UUIDConfig = {
        provider: "mock",
        mockGenerator: () => {
          counter++;
          return `generated-${counter}`;
        },
      };

      const generator = createConfigurableGenerator(config);

      expect(generator()).toBe("generated-1");
      expect(generator()).toBe("generated-2");
    });

    it("should use real crypto provider", () => {
      const config: UUIDConfig = {
        provider: "crypto",
      };

      const generator = createConfigurableGenerator(config);
      const result = generator();

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(result).toMatch(uuidRegex);
    });
  });

  describe("✅ 方案5: 环境变量控制", () => {
    const createEnvAwareGenerator = () => {
      return () => {
        // 在测试环境使用可预测的 UUID
        if (process.env["NODE_ENV"] === "test") {
          const timestamp = Date.now();
          return `test-uuid-${timestamp}`;
        }
        return require("node:crypto").randomUUID();
      };
    };

    it("should generate test UUID in test environment", () => {
      const originalEnv = process.env["NODE_ENV"];
      process.env["NODE_ENV"] = "test";

      const generator = createEnvAwareGenerator();
      const result = generator();

      expect(result).toMatch(/^test-uuid-\d+$/);

      // 恢复环境变量
      // 恢复环境变量
      process.env["NODE_ENV"] = originalEnv;
    });

    it("should generate real UUID in production environment", () => {
      const originalEnv = process.env["NODE_ENV"];
      process.env["NODE_ENV"] = "production";

      const generator = createEnvAwareGenerator();
      const result = generator();

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(result).toMatch(uuidRegex);

      // 恢复环境变量
      // 恢复环境变量
      process.env["NODE_ENV"] = originalEnv;
    });
  });

  describe("📚 Mock 验证技巧", () => {
    it("should demonstrate comprehensive mock verification", () => {
      const mockFn = vi.fn();

      // 设置不同的返回值
      mockFn
        .mockReturnValueOnce("first")
        .mockReturnValueOnce("second")
        .mockImplementationOnce(() => "third");

      // 调用函数
      const result1 = mockFn("arg1", 123);
      const result2 = mockFn("arg2");
      const result3 = mockFn();

      // 验证返回值
      expect(result1).toBe("first");
      expect(result2).toBe("second");
      expect(result3).toBe("third");

      // 验证调用次数和参数
      expect(mockFn).toHaveBeenCalledTimes(3);
      expect(mockFn).toHaveBeenNthCalledWith(1, "arg1", 123);
      expect(mockFn).toHaveBeenNthCalledWith(2, "arg2");
      expect(mockFn).toHaveBeenNthCalledWith(3);

      // 验证调用历史
      const calls = mockFn.mock.calls;
      expect(calls).toHaveLength(3);
      expect(calls[0]).toEqual(["arg1", 123]);
      expect(calls[1]).toEqual(["arg2"]);
      expect(calls[2]).toEqual([]);

      // 验证返回值历史
      const results = mockFn.mock.results;
      expect(results[0]?.value).toBe("first");
      expect(results[1]?.value).toBe("second");
      expect(results[2]?.value).toBe("third");
    });
  });
});
