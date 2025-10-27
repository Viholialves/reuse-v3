import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma"; // seu client prisma
import { promises as fs } from "fs";
import path from "path";
import { v4 as uuid } from "uuid";


export async function POST(req: Request) {

    try {
        //recebe a api key para autenticação
        const formData = await req.formData();
        const apiKey = formData.get("api_key")?.toString() || "";

        if (!apiKey) {
            return NextResponse.json({ success: false, error: "API key é obrigatória" }, { status: 401 });
        }

        if (apiKey !== "assaasfasfasfasfagasg") {
            return NextResponse.json({ success: false, error: "API key inválida" }, { status: 403 });
        }
        
        return NextResponse.json({ success: true, message: "Autenticação bem-sucedida" }, { status: 200 });

    }catch (error) {
        return NextResponse.json({
            success: false,
            error: "Erro no servidor"
        }, { status: 500 });
    }
}