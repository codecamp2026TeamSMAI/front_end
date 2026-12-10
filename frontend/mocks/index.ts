import { ApiError } from "@/lib/api/errors";
import { handleAdminMock } from "./admin";
import { handleResidentMock } from "./resident";

export type MockHandlerResult =
  | { handled: true; data: unknown }
  | { handled: false };

export type MockHandler = (
  method: string,
  path: string,
  body?: unknown,
) => Promise<MockHandlerResult>;

export async function handleMockRequest(
  method: string,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const residentResult = await handleResidentMock(method, path, body);
  if (residentResult.handled) {
    return residentResult.data;
  }

  const adminResult = await handleAdminMock(method, path, body);
  if (adminResult.handled) {
    return adminResult.data;
  }

  throw new ApiError(404, `Brak mocka dla ścieżki ${method} ${path}.`);
}
