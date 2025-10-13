import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma"; // seu client prisma
import { promises as fs } from "fs";
import path from "path";
import { v4 as uuid } from "uuid";

// Pasta de uploads
const uploadDir = path.join(process.cwd(), "public/uploads/products");

export async function POST(req: Request) {
  const settings = await prisma.settings.findUnique({ where: { setting: "cadProd" } });

  if(settings.value == "disable"){
    return NextResponse.json({ error: "Cadastro de produtos desativado por administrador" }, { status: 400 });
  }

  try {
    const formData = await req.formData();

    const user_agent = req.headers.get("user-agent") || "unknown";
    const user_id_str = formData.get("user_id")?.toString() || "";
    const user_id = user_id_str ? Number(user_id_str) : null;
    if (!user_id || isNaN(user_id)) {
      return NextResponse.json({ success: false, error: "Usuário não autenticado" }, { status: 401 });
    }
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || null;
    const nome = formData.get("nome")?.toString() || "";
    const descricao = formData.get("descricao")?.toString() || "";
    const estadoCon = formData.get("estadoCon")?.toString() || "";
    const estado = formData.get("estado")?.toString() || "";
    const city = formData.get("cidade")?.toString() || "";
    const valor = parseFloat(
      (formData.get("valor")?.toString() || "0").replace("R$ ", "").replace(".", "").replace(",", ".")
    );
    const tagsStr = formData.get("tags")?.toString() || "";
    const tags = tagsStr ? tagsStr.split(" ") : [];
    if (!nome || !descricao || !estadoCon || !estado || !city || isNaN(valor) || valor <= 0) {
      return NextResponse.json({ success: false, error: "Dados inválidos" }, { status: 400 });
    }

    // Criar pasta se não existir
    await fs.mkdir(uploadDir, { recursive: true });

    // Processar imagens
    const imagens: string[] = [];
    const files = formData.getAll("file"); // input name="file"
    for (const file of files) {
      if (file instanceof File) {
        const bytes = Buffer.from(await file.arrayBuffer());
        const ext = path.extname(file.name); // mantém a extensão (.jpg, .png, etc)
        const fileName = `${uuid()}${ext}`;
        const filePath = path.join(uploadDir, fileName);
        await fs.writeFile(filePath, bytes);
        imagens.push(fileName);
      }
    }

    // Salvar no banco
    const produto = await prisma.produtos.create({
      data: {
        nome,
        descricao,
        estado: estadoCon,
        city,
        state: estado, // se quiser separar
        valor,
        fotos: imagens,
        tags,
        status: 1,
        user_id,
      },
    });

    await prisma.system_logs.create({
        data: {
            user_id: user_id,
            action: "cadastro de produtos",
            description: `Produto cadastrado: ${produto.id} (${nome})`,
            ip_address: ip || "unknown",
            user_agent: user_agent || "unknown",
        },
    });

    return NextResponse.json({ success: true, produto });
  } catch (error) {
    console.error("Erro ao cadastrar produto:", error);
    await prisma.system_logs.create({
        data: {
            user_id: null,
            action: "cadastro de produtos",
            description: `Erro ao cadastrar produto: ${error}`,
            ip_address: "unknown",
            user_agent: "unknown",
        },
    });
    return NextResponse.json({ success: false, error: "Erro no cadastro" }, { status: 500 });
  }
}
