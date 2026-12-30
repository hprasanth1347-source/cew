import { NextResponse } from "next/server";

export function successResponse<T>(data: T, status: number = 200, headers?: Record<string, string>) {
  return NextResponse.json({ success: true, data }, { status, headers });
}

export function errorResponse(message: string, status: number = 400, errors?: unknown) {
  return NextResponse.json(
    {
      success: false,
      message,
      ...(errors ? { errors } : {}),
    },
    { status }
  );
}
