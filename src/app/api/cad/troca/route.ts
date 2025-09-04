import { NextRequest, NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { id_usuario, produto_trocar, produto_oferecido, ip, observacao } = body;

    if (!id_usuario || !produto_trocar || !produto_oferecido) {
      return NextResponse.json(
        { error: "Campos obrigatórios não preenchidos." },
        { status: 400 }
      );
    }

    // Cria a proposta de troca
    const troca = await prisma.trades.create({
      data: {
        user_id: id_usuario,
        product_id: produto_trocar,
        offered_product_id: produto_oferecido,
        message: observacao || "",
        status: 1, // inicial
        created_at: new Date(),
      },
    });

    await prisma.system_logs.create({
        data: {
            user_id: id_usuario,
            action: `cadastro de trocas`,
            description:  `Proposta de troca criada: ${troca.id} (produto ${produto_trocar} por ${produto_oferecido})`,
            ip_address: ip || "unknown",
            user_agent: "web",
        },
    });

    return NextResponse.json({ troca }, { status: 201 });
  } catch (error: any) {
    console.error("Erro ao criar troca:", error);
    await prisma.system_logs.create({
        data: {
            user_id: null,
            action: `cadastro de trocas`,
            description:  `Erro ao criar troca: ${error.message}`,
            ip_address: "unknown",
            user_agent: "web",
        },
    });
    return NextResponse.json(
      { error: "Erro interno do servidor." },
      { status: 500 }
    );
  }
}
