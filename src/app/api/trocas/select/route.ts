// api/trocas/select/route.ts
import { NextResponse } from "next/server";

export async function GET(req: Request) {
	try {
		return NextResponse.json({ message: "OK", data: [] });
	} catch (error) {
		console.error("/api/trocas/select GET error:", error);
		return NextResponse.json({ error: "Internal error" }, { status: 500 });
	}
}

export async function POST(req: Request) {
	try {
		const body = await req.json().catch(() => ({}));
		// Minimal echo behavior to avoid changing app logic
		return NextResponse.json({ message: "OK", received: body });
	} catch (error) {
		console.error("/api/trocas/select POST error:", error);
		return NextResponse.json({ error: "Internal error" }, { status: 500 });
	}
}
