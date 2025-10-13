// api/trocas/update/route.ts
import prisma from "@/src/lib/prisma";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

const SECRET = process.env.JWT_SECRET || "supersecret";

export async function POST(req: Request) {
  const token = (req.headers.get("cookie") || "")
    .split("; ")
    .find(row => row.startsWith("token="))
    ?.split("=")[1];

  if (!token) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  try {
    const decoded = jwt.verify(token, SECRET) as { id: number };
    const { tradeId, status, rating } = await req.json();

    // Verifica se o usuário tem permissão para atualizar esta trade
    const trade = await prisma.trades.findFirst({
      where: {
        id: tradeId,
        product: {
          user_id: decoded.id // Apenas o dono do produto pode atualizar
        }
      },
      include: {
        product: true,
        offeredProd: true,
        user: true
      }
    });

    if (!trade) {
      return NextResponse.json({ error: "Proposta não encontrada ou sem permissão" }, { status: 404 });
    }

    if(trade.status == 0){
      return NextResponse.json({ error: "Proposta pausada por administrador" }, { status: 400 });
    }


    // Atualiza o status da trade
    const updatedTrade = await prisma.trades.update({
      where: { id: tradeId },
      data: { status }
    });

    if (status === 2) { // Se a proposta foi aceita
      // Atualiza o status dos produtos envolvidos para "trocado" (status 3)
      await prisma.produtos.update({
        where: { id: trade.product_id },
        data: { status: 0 }
      });
      
      await prisma.produtos.update({
        where: { id: trade.offered_product_id },
        data: { status: 0 }
      });

      // Cria registro de log
      await prisma.system_logs.create({
        data: {
          user_id: decoded.id,
          action: "aceitação de troca",
          description: `Proposta de troca aceita: ${tradeId} (produto ${trade.product_id} por ${trade.offered_product_id})`,
          ip_address: "unknown",
          user_agent: "web",
        },
      });

      // Cria avaliação do usuário que fez a proposta
      if (rating) {
        await prisma.user_ratings.create({
          data: {
            user_id: trade.user_id,
            trade_id: tradeId,
            rating: rating
          },
        });

      }

      // Atualiza todas as outras propostas envolvendo esses produtos para "cancelado"
      await prisma.trades.updateMany({
        where: {
          OR: [
            { product_id: trade.product_id },
            { offered_product_id: trade.product_id },
            { product_id: trade.offered_product_id },
            { offered_product_id: trade.offered_product_id }
          ],
          id: { not: tradeId },
          status: 1 // Apenas propostas pendentes
        },
        data: { status: 4 } // Cancelado
      });
    }

    return NextResponse.json({ success: true, trade: updatedTrade });
  } catch (error) {
    console.error("Trade update error:", error);
    return NextResponse.json({ error: "Erro ao atualizar proposta" }, { status: 500 });
  }
}