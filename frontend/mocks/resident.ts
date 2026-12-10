import type { MockHandlerResult } from "./index";

// Person A implements full resident mocks in task A1.
export async function handleResidentMock(
  _method: string,
  _path: string,
  _body?: unknown,
): Promise<MockHandlerResult> {
  void _method;
  void _path;
  void _body;
  return { handled: false };
}
