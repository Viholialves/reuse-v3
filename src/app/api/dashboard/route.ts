import prisma from "@/src/lib/prisma";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

const SECRET = process.env.JWT_SECRET || "supersecret";

export async function GET(req: Request) {
  const token = (req.headers.get("cookie") || "")
    .split("; ")
    .find(row => row.startsWith("token="))
    ?.split("=")[1];

  if (!token) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  try {
    const decoded = jwt.verify(token, SECRET) as { id: number };
    const userData = await prisma.users.findUnique({
      where: { id: decoded.id },
      select: {
      id: true,
      name: true,
      email: true,
      profile_picture: true,
      user_ratings: {
        where: { user_id: decoded.id },
        select: { rating: true }
      }
      }
    });

    // Calcula a média dos ratings (1-5), arredondando para inteiro
    const ratings = userData?.user_ratings?.map(r => r.rating) || [];
    const avgRating = ratings.length
      ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
      : null;

    const user = {
      id: userData?.id,
      name: userData?.name,
      email: userData?.email,
      profile_picture: userData?.profile_picture,
      avgRating
    };


    const produtosDb = await prisma.produtos.findMany({
      select: {
        id: true,
        nome: true,
        fotos: true,
        tags: true,
        descricao: true,
        estado: true,   // estado de conservação
        valor: true,
        city: true,     // cidade
        state: true,    // estado
        status: true,
        user_id: true, 
      },
    });

    // transforma para incluir "foto" = primeira imagem
    const produtos = produtosDb.map(p => ({
      id: p.id,
      nome: p.nome,
      descricao: p.descricao,
      estadoCon: p.estado, // <-- ajuste do nome
      valor: p.valor,
      cidade: p.city,
      estado: p.state,
      user_id: p.user_id,
      tags: p.tags,
      status: p.status,
      fotos: Array.isArray(p.fotos) ? p.fotos : [],
      foto: Array.isArray(p.fotos) && p.fotos.length > 0 ? p.fotos[0] : null,
    }));

    const mytrades = await prisma.trades.findMany({
      where: { user_id: decoded.id },
      include: {
        product: {
          select: {
            id: true,
            nome: true,
            fotos: true,
            user: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        offeredProd: {
          select: { id: true,
            nome: true,
            fotos: true,
            user: {
              select: {
                id: true,
                name: true
              }
            } 
          }
        },
      }
    });

    // Propostas recebidas pelo usuário (onde o produto pertence ao usuário)
    const receivedTrades = await prisma.trades.findMany({
      where: {
        product: {
          user_id: decoded.id
        }
      },
      include: {
        user: {
          select: { id: true, name: true, profile_picture: true }
        },
        product: {
          select: { id: true, nome: true, fotos: true }
        },
        offeredProd: {
          select: { id: true, nome: true, fotos: true }
        }
      }
    });

    return NextResponse.json({ user, produtos, mytrades, receivedTrades });
  } catch {
    return NextResponse.json({ error: "Token inválido" }, { status: 401 });
  }
}
