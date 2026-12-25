import { NextResponse } from "next/server";
import { isAdminAuthenticated, isUsingDefaultDevPassword } from "@/lib/auth";
import { getStorageMode, getStoreData } from "@/lib/store";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await getStoreData();
  return NextResponse.json({
    ...data,
    meta: {
      storageMode: getStorageMode(),
      usingDefaultPassword: isUsingDefaultDevPassword(),
    },
  });
}
