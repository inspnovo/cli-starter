import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateId } from "../utils/common";

// 演示 Vitest Mock 的完整功能
describe("Vitest Mock 功能演示", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("1. Mock 函数基础用法", () => {
    it("should create and use mock functions", () => {
      // 创建 mock 函数
      const mockFn = vi.fn();

      // 设置返回值
      mockFn.mockReturnValue("mocked result");

      const result = mockFn("test", 123);

      expect(result).toBe("mocked result");
      expect(mockFn).toHaveBeenCalledWith("test", 123);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    it("should handle different return values", () => {
      const mockFn = vi.fn();

      // 1. 固定返回值
      mockFn.mockReturnValue("default");
      expect(mockFn()).toBe("default");

      // 2. 单次返回值（会覆盖默认值）
      mockFn.mockReturnValueOnce("first").mockReturnValueOnce("second");

      expect(mockFn()).toBe("first");
      expect(mockFn()).toBe("second");
      expect(mockFn()).toBe("default"); // 回到默认值
    });

    it("should use custom implementation", () => {
      const mockFn = vi.fn();
      let counter = 0;

      mockFn.mockImplementation((prefix: string) => {
        counter++;
        return `${prefix}-${counter}`;
      });

      expect(mockFn("test")).toBe("test-1");
      expect(mockFn("demo")).toBe("demo-2");
      expect(mockFn).toHaveBeenCalledTimes(2);
    });
  });

  describe("2. 异步 Mock", () => {
    it("should mock resolved promises", async () => {
      const mockAsyncFn = vi.fn();

      mockAsyncFn.mockResolvedValue("async success");

      const result = await mockAsyncFn();
      expect(result).toBe("async success");
    });

    it("should mock rejected promises", async () => {
      const mockAsyncFn = vi.fn();

      mockAsyncFn.mockRejectedValue(new Error("async error"));

      await expect(mockAsyncFn()).rejects.toThrow("async error");
    });

    it("should mock multiple async calls", async () => {
      const mockAsyncFn = vi.fn();

      mockAsyncFn
        .mockResolvedValueOnce("first")
        .mockResolvedValueOnce("second")
        .mockRejectedValueOnce(new Error("third failed"));

      expect(await mockAsyncFn()).toBe("first");
      expect(await mockAsyncFn()).toBe("second");
      await expect(mockAsyncFn()).rejects.toThrow("third failed");
    });
  });

  describe("3. Mock 验证和断言", () => {
    it("should verify call details", () => {
      const mockFn = vi.fn();

      mockFn("arg1", "arg2");
      mockFn("arg3");
      mockFn();

      // 验证调用次数
      expect(mockFn).toHaveBeenCalledTimes(3);

      // 验证特定调用
      expect(mockFn).toHaveBeenNthCalledWith(1, "arg1", "arg2");
      expect(mockFn).toHaveBeenNthCalledWith(2, "arg3");
      expect(mockFn).toHaveBeenNthCalledWith(3);

      // 验证最后一次调用
      expect(mockFn).toHaveBeenLastCalledWith();
    });

    it("should access mock call data", () => {
      const mockFn = vi.fn((x: number) => x * 2);

      mockFn(5);
      mockFn(10);

      // 访问调用信息
      const calls = mockFn.mock.calls;
      expect(calls).toHaveLength(2);
      expect(calls[0]).toEqual([5]);
      expect(calls[1]).toEqual([10]);

      // 访问返回值
      const results = mockFn.mock.results;
      expect(results[0]?.value).toBe(10);
      expect(results[1]?.value).toBe(20);
    });
  });

  describe("4. 对象方法 Mock", () => {
    it("should mock object methods", () => {
      const obj = {
        method1: vi.fn(),
        method2: vi.fn(),
      };

      obj.method1.mockReturnValue("mocked method1");
      obj.method2.mockReturnValue("mocked method2");

      expect(obj.method1()).toBe("mocked method1");
      expect(obj.method2()).toBe("mocked method2");
    });

    it("should mock class methods", () => {
      class TestClass {
        getValue() {
          return "original";
        }
      }

      const instance = new TestClass();
      const mockGetValue = vi.fn().mockReturnValue("mocked");
      instance.getValue = mockGetValue;

      expect(instance.getValue()).toBe("mocked");
      expect(mockGetValue).toHaveBeenCalledTimes(1);
    });
  });

  describe("5. 真实函数测试（集成测试）", () => {
    it("should test real generateId function", () => {
      const id = generateId();

      // 验证 UUID 格式
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(id).toMatch(uuidRegex);
      expect(typeof id).toBe("string");
      expect(id).toHaveLength(36);
    });

    it("should generate unique IDs", () => {
      const ids = Array.from({ length: 5 }, () => generateId());
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(5); // 所有 ID 都应该是唯一的
    });
  });

  describe("6. Mock 清理和重置", () => {
    it("should demonstrate mock cleanup", () => {
      const mockFn = vi.fn();

      mockFn("test");
      expect(mockFn).toHaveBeenCalledTimes(1);

      // 清除调用历史，但保留 mock 实现
      vi.clearAllMocks();
      expect(mockFn).toHaveBeenCalledTimes(0);

      // 重置 mock（清除实现和历史）
      mockFn.mockReturnValue("test");
      mockFn();
      expect(mockFn).toHaveReturnedWith("test");

      mockFn.mockReset();
      expect(mockFn()).toBeUndefined();
    });
  });
});
