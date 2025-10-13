import prisma from "@/src/lib/prisma";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
    try {
        const { id_user, newPass } = await req.json();

        if(!id_user || !newPass || newPass.length <= 6){
            return NextResponse.json({ success: false, error: "id do usuario e nova senha obrigatorios" }, { status: 400 });
        }

        const userExists = await prisma.users.findUnique({ where: { id: id_user } });
        if (!userExists) {
            return NextResponse.json({ success: false, error: "usuario não registrado" }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(newPass, 10);

        const result = await prisma.users.update({
            where: {id: id_user },
            data: {password: hashedPassword}
        });

        return NextResponse.json({ success: true, message: "Senha de usuario Atualizada" }, { status: 200 });
    } catch(err) {
        return NextResponse.json({ success: false, err }, { status: 500 });
    }

}