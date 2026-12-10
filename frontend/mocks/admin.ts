import type { MockHandlerResult } from "./index";

// Owned by Person B: implement /api/auth/*, /api/school/*, /api/operator/*, /api/checkins/* mocks here.
export async function handleAdminMock(
  _method: string,
  _path: string,
  _body?: unknown,
): Promise<MockHandlerResult> {
  void _method;
  void _path;
  void _body;
  return { handled: false };
}
