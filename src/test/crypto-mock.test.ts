import { describe, it, expect, vi, beforeEach } from "vitest";

// 方法1: 使用 vi.mock 和 importOriginal（推荐）
vi.mock("node:crypto", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:crypto")>();
  return {
    ...actual,
    randomUUID: vi.fn(),
  };
});

describe("crypto.randomUUID Mock 演示", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("方法1: 使用 node:crypto 前缀 mock", () => {
    it("should mock randomUUID successfully", async () => {
      const mockUUID = "550e8400-e29b-41d4-a716-446655440000";

      // 导入 mocked crypto
      const crypto = await import("node:crypto");
      vi.mocked(crypto.randomUUID).mockReturnValue(mockUUID as any);

      // 重新导入被测试的模块
      vi.resetModules();
      const { generateId } = await import("../utils/common");

      const result = generateId();

      expect(result).toBe(mockUUID);
      expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
    });

    it("should mock multiple calls with different values", async () => {
      const crypto = await import("node:crypto");

      vi.mocked(crypto.randomUUID)
        .mockReturnValueOnce("uuid-1" as any)
        .mockReturnValueOnce("uuid-2" as any)
        .mockReturnValueOnce("uuid-3" as any);

      vi.resetModules();
      const { generateId } = await import("../utils/common");

      const id1 = generateId();
      const id2 = generateId();
      const id3 = generateId();

      expect(id1).toBe("uuid-1");
      expect(id2).toBe("uuid-2");
      expect(id3).toBe("uuid-3");
      expect(crypto.randomUUID).toHaveBeenCalledTimes(3);
    });

    it("should mock with custom implementation", async () => {
      const crypto = await import("node:crypto");
      let counter = 0;

      vi.mocked(crypto.randomUUID).mockImplementation(() => {
        counter++;
        return `custom-uuid-${counter.toString().padStart(3, "0")}` as any;
      });

      vi.resetModules();
      const { generateId } = await import("../utils/common");

      const id1 = generateId();
      const id2 = generateId();

      expect(id1).toBe("custom-uuid-001");
      expect(id2).toBe("custom-uuid-002");
      expect(crypto.randomUUID).toHaveBeenCalledTimes(2);
    });
  });
});

// 方法2: 创建包装函数进行 mock
describe("方法2: 包装函数 Mock", () => {
  // 创建一个可以被 mock 的包装函数
  const cryptoWrapper = {
    generateUUID: () => {
      const { randomUUID } = require("node:crypto");
      return randomUUID();
    },
  };

  it("should mock wrapper function", () => {
    const mockUUID = "wrapper-mocked-uuid";
    const mockFn = vi.fn().mockReturnValue(mockUUID);
    cryptoWrapper.generateUUID = mockFn;

    const result = cryptoWrapper.generateUUID();

    expect(result).toBe(mockUUID);
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it("should spy on wrapper function", () => {
    const spy = vi.spyOn(cryptoWrapper, "generateUUID");
    spy.mockReturnValue("spied-uuid");

    const result = cryptoWrapper.generateUUID();

    expect(result).toBe("spied-uuid");
    expect(spy).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });
});

// 方法3: 使用依赖注入模式
describe("方法3: 依赖注入 Mock", () => {
  // 重构 generateId 函数支持依赖注入
  const createGenerateId = (uuidFn = require("node:crypto").randomUUID) => {
    return () => uuidFn();
  };

  it("should inject mock function", () => {
    const mockUUID = "injected-mock-uuid";
    const mockUuidFn = vi.fn().mockReturnValue(mockUUID);

    const generateId = createGenerateId(mockUuidFn);
    const result = generateId();

    expect(result).toBe(mockUUID);
    expect(mockUuidFn).toHaveBeenCalledTimes(1);
  });

  it("should use real crypto when no injection", () => {
    const generateId = createGenerateId();
    const result = generateId();

    // 验证真实 UUID 格式
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(result).toMatch(uuidRegex);
  });
});

// 方法4: 使用环境变量或配置
describe("方法4: 测试环境配置", () => {
  it("should demonstrate test-specific behavior", () => {
    // 在测试环境中，可以使用不同的实现
    const isTest = process.env["NODE_ENV"] === "test";

    const generateTestId = () => {
      if (isTest) {
        return "test-uuid-12345";
      }
      return require("node:crypto").randomUUID();
    };

    // 设置测试环境
    const originalEnv = process.env["NODE_ENV"];
    process.env["NODE_ENV"] = "test";

    const result = generateTestId();
    expect(result).toBe("test-uuid-12345");

    // 恢复环境
    // 恢复环境
    process.env["NODE_ENV"] = originalEnv;
  });
});
