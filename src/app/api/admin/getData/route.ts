import prisma from "@/src/lib/prisma";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
    try {
        const settings = await prisma.settings.findMany();

        const usuarios = await prisma.users.findMany({
            select : {
                id: true,
                name: true
            }
        });

        return NextResponse.json({ success: true, settings, usuarios }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ success: false, error }, { status: 500 });
    }
    
}