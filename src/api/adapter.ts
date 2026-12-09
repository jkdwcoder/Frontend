export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK !== 'false';

/**
 * 统一数据源分发器：页面与 Store 只调用此契约，不直接依赖具体 Mock 或 HTTP 实现。
 */
export async function withDataSource<T>(
  mockHandler: () => Promise<T>,
  httpHandler: () => Promise<T>
): Promise<T> {
  if (USE_MOCK) {
    return mockHandler();
  }
  return httpHandler();
}
