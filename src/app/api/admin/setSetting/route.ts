import prisma from "@/src/lib/prisma";
import { error } from "console";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";


export async function POST(req: Request) {
    try {
        const { setting, value } = await req.json();

        if(!setting || !value ){
            throw new Error("Configuração e valor são obrigatorios");
        }

        if(value !== 'enable' && value !== 'disable'){
            throw new Error("valor da configuração invalida");
        }

        const set = await prisma.settings.findUnique({ where: { setting } });
        if (!set) {
            throw new Error("Configuração invalida");
        }

        var status = (value == "enable" ? 0 : 1)


        if(setting == "pauseAll"){
            var res = await prisma.trades.updateMany({
                where: {
                    OR: [
                        { status: 0 },
                        { status: 1 }
                    ]
                },
                data: {status: status}
            });
        }

        await prisma.settings.update({
            where: { setting },
            data: { value }
        });

        return NextResponse.json({ success: true, message: "Config atualizada" }, { status: 200 });
    } catch(err) {
        return NextResponse.json({ success: false, err }, { status: 500 });
    }

}