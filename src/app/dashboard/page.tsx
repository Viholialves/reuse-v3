"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import logo from "@/public/logo.png";
import menu from "@/public/menu.png"
import { motion, AnimatePresence } from "framer-motion";
import WatsonChat from "@/src/components/WatsonChat";
import Image from 'next/image';
import { citys, Estados } from "@/src/components/cidades";

export default function DashboardPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [notificacao, setNotificacao] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [mytrades, setMyTrades] = useState<any[]>([]);
  const [showCadastro, setShowCadastro] = useState(false);
  const [showPerfil, setShowPerfil] = useState(false);
  const [showTrade, setShowTrade] = useState<any | null>(null);
  const [showRating, setShowRating] = useState(false);

  const [tradeDetal, setTradeDetal] = useState<any | null>(null);

  const [selectedProduto, setSelectedProduto] = useState<any | null>(null);

  const [tradeMessage, setTradeMessage] = useState("");
  const [selectedProdutoTrade, setSelectedProdutoTrade] = useState<any | null>(null);

  const [tags, setTags] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState("Meus Produtos");

  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [receivedTrades, setReceivedTrades] = useState<any[]>([]);
  const [tradeToRate, setTradeToRate] = useState<any | null>(null);
  const [rating, setRating] = useState(0);

  const [estado, setEstado] = useState<Estados>("Todos");
  const [cidade, setCidade] = useState<string>("Todos");

  const estados = Object.keys(citys) as Estados[];
  const cidades = citys[estado];

  const refreshData = async () => {
    try {
      const res = await fetch("/api/dashboard", {
        cache: 'no-store', // Evita cache
        headers: {
          'Cache-Control': 'no-cache'
        }
      });
      
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setProdutos(data.produtos || []);
        setMyTrades(data.mytrades || []);
        setReceivedTrades(data.receivedTrades || []);
      }
    } catch (error) {
      console.error("Error refreshing data:", error);
    }
  };

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        setUser(data.user);
        setProdutos(data.produtos || []);
        setMyTrades(data.mytrades || []);
        setReceivedTrades(data.receivedTrades || []);
      } catch (error) {
        console.error("Error fetching data:", error);
        router.push("/login");
      }
    }

    fetchData();
  }, [router]);

  const getStatusText = (status: number) => {
    switch(status) {
      case 0: return "Pausado";
      case 1: return "Pendente";
      case 2: return "Aceito";
      case 3: return "Recusado";
      case 4: return "Cancelado";
      default: return "Desconhecido";
    }
  };
  

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    router.push("/login");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formRef.current) return;

    const formData = new FormData(formRef.current);
    formData.set("tags", tags.join(" "));
    formData.append("user_id", user.id); // adiciona o ID do usuário logado

    try {
      const res = await fetch("/api/cad/prod", {
        method: "POST",
        body:formData
      });
      
      if(!res.ok){
        const data = await res.json();
        throw new Error(data.error);
      }
      

      const { produto } = await res.json();
      setNotificacao("✅ Produto cadastrado com sucesso!");

      await refreshData();

      // limpa o form
      formRef.current.reset();
      setShowCadastro(false);
      setTags([]);
    } catch (err) {
      setNotificacao(`❌ Falha ao cadastrar produto. ${err}`);
    }

    setTimeout(() => setNotificacao(null), 3000);
  };

  const produtosFiltrados = produtos.filter((p) => {
    const matchEstado = estado === "Todos" || p.estado === estado;
    const matchCidade = cidade === "Todos" || p.cidade === cidade;

    //console.log(matchCidade);

    return matchEstado && matchCidade;
  });

  const handleSlide = (direction: "prev" | "next") => {
    const images = selectedProduto?.fotos || [selectedProduto?.foto];
    if (!images) return;

    let newIndex = currentSlide + (direction === "next" ? 1 : -1);
    if (newIndex < 0) newIndex = images.length - 1;
    if (newIndex >= images.length) newIndex = 0;

    setCurrentSlide(newIndex);

    // Faz scroll suave até o slide
    const carousel = carouselRef.current;
    if (carousel) {
      const slideWidth = carousel.clientWidth;
      carousel.scrollTo({
        left: newIndex * slideWidth,
        behavior: "smooth",
      });
    }
  };

  const handleTradeAction = async (tradeId: number, newStatus: number, rating?: number) => {

    console.log("Updating trade:", tradeId, "to status", newStatus, "with rating", rating);

    try {
      const res = await fetch("/api/trocas/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeId, status: newStatus, rating })
      });

      if (res.ok) {
        if (newStatus === 2) {
          setNotificacao("✅ Proposta aceita com sucesso!");
        } else if (newStatus === 3) {
          setNotificacao("✅ Proposta recusada com sucesso!");
        }

        await refreshData();

        setShowRating(false);
        setTradeToRate(null);
      } else {
        setNotificacao("❌ Erro ao atualizar proposta.");
      }
    } catch (error) {
      console.error("Error updating trade:", error);
      setNotificacao("❌ Erro ao atualizar proposta.");
    }
    
    setTimeout(() => setNotificacao(null), 3000);
    // recarrega a página para atualizar os dados
    router.refresh();
  };


  return (
    
    <div style={styles.container}>
      {notificacao && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            background: "#333",
            color: "#fff",
            padding: "10px 16px",
            borderRadius: "8px",
            zIndex: 1000,
          }}
        >
          {notificacao}
        </div>
      )}
      <style jsx global>{`
        .custom-scroll::-webkit-scrollbar {
          height: 6px; /* altura da barra horizontal */
        }

        .custom-scroll::-webkit-scrollbar-track {
          background: transparent; /* fundo invisível */
        }

        .custom-scroll::-webkit-scrollbar-thumb {
          background-color: rgba(255,255,255,0.3); /* cor da barrinha */
          border-radius: 4px;
        }

        .custom-scroll::-webkit-scrollbar-thumb:hover {
          background-color: rgba(255,255,255,0.6); /* cor ao passar o mouse */
        }

        /* Para Firefox */
        .custom-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.3) transparent;
        }
      `}</style>
      {/* Logo canto superior */}
      <Image
        src={logo.src}
        alt="Logo"
        style={{
          display: "flex",
          position: "absolute",
          left: "20px",
          top: "20px",
        }}
        width={30}
        height={30}
      />

      {/* Info do usuário */}

      {user && (
        <button style={styles.userInfo} onClick={() => setShowPerfil(true)}>
          <div>
        <p>
          <b>{user.name}</b> <br />
          Ver Perfil
        </p>
          </div>
          <div style={{ position: "relative" }}>
        <img
          style={styles.profilePicture}
          src={`/uploads/profile/${user.profile_picture}`}
          alt="Foto do usuario"
        />
        {/* Notificação de propostas pendentes */}
        {receivedTrades.some(trade => trade.status === 1) && (
          <span
            style={{
          position: "absolute",
          bottom: "6px",
          right: "6px",
          width: "18px",
          height: "18px",
          background: "#ff3b3b",
          borderRadius: "50%",
          border: "2px solid #fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          fontSize: "13px",
          fontWeight: "bold",
          zIndex: 2,
          boxShadow: "0 0 6px #ff3b3b88"
            }}
            title="Você tem propostas pendentes"
          >
            !
          </span>
        )}
          </div>
        </button>
      )}

      {/* MODAL PERFIL */}
      {showPerfil && (
        <div style={styles.modalOverlay} onClick={() => setShowPerfil(false)}>
          <div style={perfilModal.container} onClick={e => e.stopPropagation()}>
            <div style={perfilModal.right}>
              <div style={perfilModal.fotop}>
                <img
                  src={`/uploads/profile/${user.profile_picture}`}
                  alt="Foto do usuário"
                  style={perfilModal.foto}
                />
              </div>
              <h2 style={perfilModal.nome}>{user.name}</h2>
              <p style={perfilModal.email}>{user.email}</p>

              {/* Avaliação com estrelas */}
              <div style={perfilModal.rating}>
                {[1,2,3,4,5].map(i => (
                  <span key={i} style={{ color: i <= (user.avgRating || 1) ? "#FFD700" : "#ccc" }}>★</span>
                ))}
              </div>

              

              {/* Barra de navegação */}
              <div style={perfilModal.nav}>
                {["Meus Produtos", "Minhas Propostas", "Propostas Recebidas"].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{
                      ...perfilModal.navItem,
                      borderBottom: activeTab === tab ? "3px solid #fff" : "3px solid transparent"
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Conteúdo abaixo das tabs */}
              <div style={perfilModal.content}>
                {activeTab === "Meus Produtos" && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                    {produtos.length > 0 ? (
                      produtos
                      .filter(p => p.user_id === user?.id)
                      .map((p, idx) => (
                        <div
                        key={idx}
                        style={card.produtoCard}
                        onClick={() => setSelectedProduto(p)}
                        >
                        <img
                          src={`/uploads/products/${p.foto}`}
                          alt={p.nome}
                          style={card.produtoImagem}
                        />
                        <p style={card.titleProd}>{p.nome}</p>
                        </div>
                      ))
                    ) : (
                      <p>Nenhum produto cadastrado.</p>
                    )}
                    </div>
                )}
                {activeTab === "Minhas Propostas" && (
                  
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {mytrades.length > 0 ? (
                      mytrades.map((trade, idx) => {
                        const produtoOferecido = produtos.find(p => p.id === trade.offered_product_id);
                        const produtoDesejado = produtos.find(p => p.id === trade.product_id);
                        return (
                          <div 
                            key={idx} 
                            style={{
                              ...tradeCard.container,
                              ...(tradeDetal?.id === trade.id && tradeCard.containerHover)
                            }}
                            onClick={() => setTradeDetal(trade)}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = "translateY(-2px)";
                              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
                            }}
                            onMouseLeave={(e) => {
                              if (tradeDetal?.id !== trade.id) {
                                e.currentTarget.style.transform = "none";
                                e.currentTarget.style.boxShadow = "none";
                              }
                            }}
                          >
                            <div style={tradeCard.infoSection}>
                              <p><b>Status:</b> {trade.status === 1 ? "Pendente" : trade.status === 2 ? "Aceito" : trade.status === 3 ? "Recusado": "Cancelado"}</p>
                              <p><b>Produto oferecido:</b> {produtoOferecido?.nome || trade.offeredProd?.nome || "Produto não encontrado"}</p>
                              <p><b>Produto desejado:</b> {produtoDesejado?.nome || trade.product?.nome || "Produto não encontrado"}</p>
                              
                              
                              <p style={{ fontSize: "12px", color: "#ccc", marginTop: "4px" }}>
                                {new Date(trade.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            
                            <div style={tradeCard.imagesSection}>
                              <img 
                                src={`/uploads/products/${produtoOferecido?.foto || trade.offeredProd?.fotos?.[0]}`} 
                                alt="produto oferecido" 
                                style={tradeCard.productImage}
                              />
                              <img 
                                src="/trocado.png" 
                                style={tradeCard.switchIcon} 
                                alt="troca" 
                              />
                              <img 
                                src={`/uploads/products/${produtoDesejado?.foto || trade.product?.fotos?.[0]}`} 
                                alt="produto desejado" 
                                style={tradeCard.productImage}
                              />
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p>Nenhuma proposta feita.</p>
                    )}
                  </div>
                )}
                {activeTab === "Propostas Recebidas" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {receivedTrades.length > 0 ? (
                      receivedTrades.map((trade, idx) => {
                        const produtoOferecido = produtos.find(p => p.id === trade.offered_product_id);
                        const produtoDesejado = produtos.find(p => p.id === trade.product_id);
                        const statusStyle = 
                          trade.status === 1 ? tradeCard.statusPending :
                          trade.status === 2 ? tradeCard.statusAccepted :
                          trade.status === 3 ? tradeCard.statusRejected :
                          tradeCard.statusCancelled;

                        return (
                          <div 
                            key={idx} 
                            style={{
                              ...tradeCard.container,
                              ...(tradeDetal?.id === trade.id && tradeCard.containerHover)
                            }}
                            onClick={() => setTradeDetal(trade)}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = "translateY(-2px)";
                              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
                            }}
                            onMouseLeave={(e) => {
                              if (tradeDetal?.id !== trade.id) {
                                e.currentTarget.style.transform = "none";
                                e.currentTarget.style.boxShadow = "none";
                              }
                            }}
                          >
                            <div style={tradeCard.infoSection}>
                              <p><b>De:</b> {trade.user?.name || "Usuário"}</p>
                              <p><b>Produto oferecido:</b> {produtoOferecido?.nome || trade.offeredProd?.nome || "Produto não encontrado"}</p>
                              <p><b>Produto desejado:</b> {produtoDesejado?.nome || trade.product?.nome || "Produto não encontrado"}</p>
                              
                              <div style={{ ...tradeCard.status, ...statusStyle }}>
                                {getStatusText(trade.status)}
                              </div>
                              
                              <p style={{ fontSize: "12px", color: "#ccc", marginTop: "4px" }}>
                                {new Date(trade.created_at).toLocaleDateString()}
                              </p>

                              {/* Botões de ação - apenas para propostas pendentes */}
                              {trade.status === 1 && (
                                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                                  <button 
                                    style={{
                                      padding: "8px 16px",
                                      borderRadius: "6px",
                                      background: "#28a745",
                                      color: "#fff",
                                      border: "none",
                                      cursor: "pointer",
                                      fontSize: "14px",
                                      fontWeight: "bold"
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTradeToRate(trade);
                                      setShowRating(true);
                                    }}
                                  >
                                    ✓ Aceitar
                                  </button>
                                  <button 
                                    style={{
                                      padding: "8px 16px",
                                      borderRadius: "6px",
                                      background: "#dc3545",
                                      color: "#fff",
                                      border: "none",
                                      cursor: "pointer",
                                      fontSize: "14px",
                                      fontWeight: "bold"
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleTradeAction(trade.id, 3);
                                    }}
                                  >
                                    ✗ Recusar
                                  </button>
                                </div>
                              )}
                            </div>
                            
                            <div style={tradeCard.imagesSection}>
                              <img 
                                src={`/uploads/products/${produtoOferecido?.foto || trade.offeredProd?.fotos?.[0]}`} 
                                alt="produto oferecido" 
                                style={tradeCard.productImage}
                              />
                              <img 
                                src="/trocado.png" 
                                style={tradeCard.switchIcon} 
                                alt="troca" 
                              />
                              <img 
                                src={`/uploads/products/${produtoDesejado?.foto || trade.product?.fotos?.[0]}`} 
                                alt="produto desejado" 
                                style={tradeCard.productImage}
                              />
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ 
                        textAlign: "center", 
                        padding: "40px", 
                        color: "#ccc",
                        background: "rgba(255, 255, 255, 0.05)",
                        borderRadius: "12px",
                        border: "1px dashed rgba(255, 255, 255, 0.2)"
                      }}>
                        <p style={{ fontSize: "16px", margin: 0 }}>Nenhuma proposta recebida.</p>
                        <p style={{ fontSize: "14px", opacity: 0.7, marginTop: "8px" }}>
                          Quando receber propostas, elas aparecerão aqui.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Botões */}
              <div style={{ marginTop: "auto" }}>
                <button
                  style={{ ...styles.enviarButton, marginTop: "10px" }}
                  onClick={() => setShowPerfil(false)}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RATING */}
      {showRating && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: "rgba(0, 0, 0, 0.7)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 1001
        }} onClick={() => {
          setShowRating(false);
          setTradeToRate(null);
        }}>
          <div style={{
            background: "#fff",
            padding: "24px",
            borderRadius: "16px",
            width: "90%",
            maxWidth: "400px",
            textAlign: "center",
            position: "relative",
            boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
            zIndex: 1002
          }} onClick={e => e.stopPropagation()}>
            
            <button 
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                background: "transparent",
                border: "none",
                fontSize: "24px",
                cursor: "pointer",
                color: "#666"
              }}
              onClick={() => {
                setShowRating(false);
                setTradeToRate(null);
              }}
            >
              ×
            </button>
            
            <h2 style={{ margin: "0 0 12px 0", fontSize: "24px", fontWeight: "bold", color: "#333" }}>
              Avaliar Proposta
            </h2>
            
            <p style={{ margin: "0 0 24px 0", fontSize: "16px", color: "#666", lineHeight: 1.5 }}>
              Avalie a proposta antes de aceitar. Sua avaliação ajuda outros usuários.
            </p>
            
            <div style={{ display: "flex", justifyContent: "center", gap: "12px", marginBottom: "20px" }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  style={{
                    fontSize: "32px",
                    color: star <= rating ? "#FFD700" : "#ccc",
                    cursor: "pointer",
                    transition: "color 0.2s ease"
                  }}
                  onClick={() => {
                   
                    if (tradeToRate) {
                      setRating(star);
                      // Pequeno delay para mostrar o feedback visual antes de fechar
                      setTimeout(() => {
                        handleTradeAction(tradeToRate.id, 2, star);
                      }, 300);
                    }
                  }}
                  onMouseEnter={(e) => {
                    const stars = e.currentTarget.parentElement?.children;
                    if (stars) {
                      for (let i = 0; i < stars.length; i++) {
                        (stars[i] as HTMLElement).style.color = i < star ? "#FFD700" : "#ccc";
                      }
                    }
                  }}
                  onMouseLeave={(e) => {
                    const stars = e.currentTarget.parentElement?.children;
                    if (stars) {
                      for (let i = 0; i < stars.length; i++) {
                        (stars[i] as HTMLElement).style.color = i < rating ? "#FFD700" : "#ccc";
                      }
                    }
                  }}
                >
                  ★
                </span>
              ))}
            </div>
            
            <p style={{ marginTop: "16px", color: "#666", fontSize: "14px" }}>
              Clique na quantidade de estrelas para aceitar a proposta
            </p>
            
            <button 
              style={{
                marginTop: "20px",
                padding: "10px 20px",
                backgroundColor: "#dc3545",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer"
              }}
              onClick={() => {
                setShowRating(false);
                setTradeToRate(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* MODAL DETALHES DA TROCA */}
      {tradeDetal && (
        <div style={tradeDetailModal.overlay} onClick={() => setTradeDetal(null)}>
          <div style={tradeDetailModal.container} onClick={e => e.stopPropagation()}>
            <button 
              style={tradeDetailModal.closeButton}
              onClick={() => setTradeDetal(null)}
            >
              ×
            </button>

            <div style={tradeDetailModal.header}>
              <h2>Detalhes da Proposta</h2>
              <div style={{
                ...tradeDetailModal.tradeStatus,
                ...(tradeDetal.status === 1 ? { backgroundColor: "#ff9800" } :
                    tradeDetal.status === 2 ? { backgroundColor: "#4caf50" } :
                    tradeDetal.status === 3 ? { backgroundColor: "#f44336" } :
                    { backgroundColor: "#9e9e9e" })
              }}>
                {getStatusText(tradeDetal.status)}
              </div>
              <p style={{ color: "#666", marginTop: "8px" }}>
                Criado em: {new Date(tradeDetal.created_at).toLocaleDateString()}
              </p>
            </div>

            <div style={tradeDetailModal.productsSection}>
              <div style={tradeDetailModal.productCard}>
                <h3>Produto Oferecido</h3>
                <img 
                  src={`/uploads/products/${tradeDetal.offeredProd?.fotos?.[0] || produtos.find(p => p.id === tradeDetal.offered_product_id)?.foto}`}
                  alt="Produto oferecido"
                  style={tradeDetailModal.productImage}
                />
                <p><b>{tradeDetal.offeredProd?.nome || produtos.find(p => p.id === tradeDetal.offered_product_id)?.nome || "Produto não encontrado"}</b></p>
                <p style={{ fontSize: "14px", color: "#666" }}>
                  Seu produto
                </p>
              </div>

              <div style={tradeDetailModal.arrow}>→</div>

              <div style={tradeDetailModal.productCard}>
                <h3>Produto Desejado</h3>
                <img 
                  src={`/uploads/products/${tradeDetal.product?.fotos?.[0] || produtos.find(p => p.id === tradeDetal.product_id)?.foto}`}
                  alt="Produto desejado"
                  style={tradeDetailModal.productImage}
                />
                <p><b>{tradeDetal.product?.nome || produtos.find(p => p.id === tradeDetal.product_id)?.nome || "Produto não encontrado"}</b></p>
                <p style={{ fontSize: "14px", color: "#666" }}>
                  Por: {tradeDetal.product.user.name || "Usuário"}
                </p>
              </div>
            </div>

            {tradeDetal.message && (
              <div style={tradeDetailModal.detailsSection}>
                <h4>Mensagem:</h4>
                <p>{tradeDetal.message}</p>
              </div>
            )}

            {/* Mostrar botões de ação apenas para propostas recebidas pendentes */}
            {receivedTrades.some(t => t.id === tradeDetal.id) && tradeDetal.status === 1 && (
              <div style={tradeDetailModal.actionButtons}>
                <button 
                  style={tradeDetailModal.acceptButton}
                  onClick={() => {
                    setShowRating(true);
                  }}
                >
                  Aceitar Proposta
                </button>
                <button 
                  style={tradeDetailModal.rejectButton}
                  onClick={() => {
                    handleTradeAction(tradeDetal.id, 3);
                    setTradeDetal(null);
                  }}
                >
                  Recusar Proposta
                </button>
              </div>
            )}

            <button 
              style={tradeDetailModal.closeDetailButton}
              onClick={() => setTradeDetal(null)}
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Formulário lateral */}
      {showCadastro && (
        <div
          style={styles.modelCad}
          onClick={() => { setShowCadastro(false); setTags([]); }}
        >
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            encType="multipart/form-data"
            onClick={(e) => e.stopPropagation()}
            style={cadModal.box}
          >
            <div style={cadModal.header}>
              <h2 style={cadModal.title}>Cadastrar novo item</h2>
              <button
                type="button"
                onClick={() => setShowCadastro(false)}
                aria-label="Fechar"
                style={cadModal.closeBtn}
              >
                ×
              </button>
            </div>

            {/* Upload de imagens */}
            <div>
              <label htmlFor="file" style={cadModal.label}>Fotos do produto (1 a 4)</label>

              {/* Dropzone/trigger */}
              <label htmlFor="file" style={cadModal.dropzone}>
                <div style={cadModal.plus}>+</div>
                <div>Adicionar imagens</div>
                <small style={cadModal.help}>Clique ou arraste aqui • JPG/PNG • até 4 imagens</small>
              </label>

              <input
                ref={fileInputRef}
                id="file"
                type="file"
                name="file"
                multiple
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const files = e.target.files;
                  if (!files) return;

                  const arr = Array.from(files);
                  if (arr.length < 1 || arr.length > 4) {
                    alert("Selecione no mínimo 1 e no máximo 4 imagens.");
                    e.currentTarget.value = "";
                    setImagePreviews([]);
                    return;
                  }

                  const previews = arr.slice(0, 4).map((f) => URL.createObjectURL(f));
                  // limpar URLs antigas
                  imagePreviews.forEach(url => URL.revokeObjectURL(url));
                  setImagePreviews(previews);
                }}
                required
              />

              {/* Pré-visualizações */}
              {imagePreviews.length > 0 && (
                <div style={cadModal.previewGrid}>
                  {imagePreviews.map((src, i) => (
                    <div key={i} style={cadModal.previewItem}>
                      <img src={src} alt={`preview-${i}`} style={cadModal.previewImage} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Campos em grid */}
            <div style={cadModal.grid}>
              <div style={cadModal.field}>
                <label htmlFor="nome" style={cadModal.label}>Título</label>
                <input id="nome" type="text" name="nome" placeholder="Ex.: Violão clássico" style={cadModal.input} required />
              </div>

              <div style={cadModal.field}>
                <label htmlFor="valor" style={cadModal.label}>Valor estimado</label>
                <input
                  id="valor"
                  type="text"
                  name="valor"
                  placeholder="R$ 0,00"
                  style={cadModal.input}
                  inputMode="numeric"
                  onChange={e => {
                    let value = e.target.value.replace(/\D/g, "");
                    value = (Number(value) / 100).toFixed(2) + "";
                    value = value.replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
                    e.target.value = "R$ " + value;
                  }}
                  maxLength={18}
                  required
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label htmlFor="descricao" style={cadModal.label}>Descrição</label>
                <textarea id="descricao" name="descricao" placeholder="Conte os detalhes, estado, uso, etc." style={cadModal.textarea} required />
              </div>

              <div style={cadModal.field}>
                <label htmlFor="estado" style={cadModal.label}>Estado</label>
                <select
                  id="estado"
                  name="estado"
                  required
                  onChange={e => {
                    setEstado(e.target.value as Estados);
                    setCidade("Todos");
                  }}
                  style={cadModal.select}
                  value={estado}
                >
                  <option value="">Selecione</option>
                  {estados.filter(e => e !== "Todos").map(uf => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </select>
              </div>

              <div style={cadModal.field}>
                <label htmlFor="cidade" style={cadModal.label}>Cidade</label>
                <select
                  id="cidade"
                  name="cidade"
                  required
                  style={cadModal.select}
                  value={cidade}
                  onChange={e => setCidade(e.target.value)}
                >
                  {cidades.filter(c => c !== "Todos").map(cidadeNome => (
                    <option key={cidadeNome} value={cidadeNome}>{cidadeNome}</option>
                  ))}
                </select>
              </div>

              <div style={cadModal.field}>
                <label htmlFor="estadoCon" style={cadModal.label}>Estado de conservação</label>
                <select id="estadoCon" name="estadoCon" required style={cadModal.select}>
                  <option value="">Selecione</option>
                  <option value="Novo">Novo</option>
                  <option value="Usado - Bom">Usado - Bom</option>
                  <option value="Usado - Regular">Usado - Regular</option>
                  <option value="Usado - Ruim">Usado - Ruim</option>
                </select>
              </div>

              {/* Tags */}
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={cadModal.label}>Interesses (tags)</label>
                <input type="hidden" name="tags" value={tags.join(" ")} />
                <input
                  type="text"
                  placeholder="Digite e aperte espaço para adicionar"
                  style={cadModal.input}
                  onKeyDown={e => {
                    if (e.key === " " && e.currentTarget.value.trim() !== "") {
                      e.preventDefault();
                      const newTag = e.currentTarget.value.trim();
                      if (!tags.includes(newTag)) setTags([...tags, newTag]);
                      e.currentTarget.value = "";
                    }
                  }}
                />
                <div style={cadModal.tagsWrap}>
                  {tags.map((tag, idx) => (
                    <span key={idx} style={cadModal.tag}>
                      {tag}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((_, i) => i !== idx))}
                        style={cadModal.tagRemove}
                        aria-label={`Remover tag ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div style={cadModal.footer}>
              <button type="submit" style={cadModal.submit}>Salvar</button>
            </div>
          </form>
        </div>
      )}

      {/* Produtos - região */}
      <div style={{ marginTop: "50px" }}>
        <h2 style={styles.sectionTitle}>
          Conheça os itens que estão disponíveis para troca na sua região!
        </h2>
        <form style={styles.filter} action="">
          <h2>Selecione sua região:</h2>

          <select
            value={estado}
            style={styles.select}
            onChange={(e) => {
              setEstado(e.target.value as Estados); // <-- cast para o union type
              setCidade("Todos");
            }}
          >
            {estados.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          <select style={styles.select} value={cidade} onChange={e => setCidade(e.target.value)}>
            {cidades.map((cidadeNome: string) => (
              <option key={cidadeNome} value={cidadeNome}>
                {cidadeNome}
              </option>
            ))}
          </select>
        </form>
        <div style={styles.produtosScroll}>
            {produtosFiltrados
            .filter(produto => produto.status === 1)
            .map((produto, idx) => (
              <div key={idx} style={card.produtoCard} onClick={() => setSelectedProduto(produto)}>
              <img
                src={`/uploads/products/${produto.foto}`}
                alt="Produto"
                style={card.produtoImagem}
              />
              <p style={card.titleProd}>
                {produto?.nome || "Título do Produto"}
              </p>
              </div>
            ))}
        </div>
      </div>
      <div style={{ marginTop: "0px" }}>
        <h2 style={styles.sectionTitle}>
          Veja mais itens para troca no Brasil!
        </h2>

        <div style={styles.produtosGeral}>
          {(produtos.length > 0 ? produtos.filter(produto => produto.status === 1) : []).map(
            (produto, idx) => (
              <div key={idx} style={card.produtoCard} onClick={() => setSelectedProduto(produto)}>
                <img
                  src={
                    `/uploads/products/${produto.foto}`
                  }
                  alt="Produto"
                  style={card.produtoImagem}
                />
                <p style={card.titleProd}>
                  {produto?.nome || "Título do Produto"}
                </p>
              </div>
            )
          )}
        </div>
      </div>

      {selectedProduto && (
        <div
          style={styles.modalOverlay}
          onClick={() => setSelectedProduto(null)}
        >
          <div
            style={produtoModal.produtoModal}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Galeria de imagens */}
            <div style={{ position: "relative", flex: 1 }}>
              <div ref={carouselRef} style={produtoModal.carousel} className="custom-scroll">
                {(selectedProduto.fotos || [selectedProduto.foto]).map((img: string, i: number) => (
                  <div key={i} style={produtoModal.slide}>
                    <img
                      src={`/uploads/products/${img}`}
                      alt={`Foto ${i+1}`}
                      style={produtoModal.carouselImagem}
                    />
                  </div>
                ))}
              </div>

              {/* Botão Prev */}
              <button
                onClick={() => handleSlide("prev")}
                style={{ ...produtoModal.navButton, left: "10px" }}
              >
                ◀
              </button>

              {/* Botão Next */}
              <button
                onClick={() => handleSlide("next")}
                style={{ ...produtoModal.navButton, right: "10px" }}
              >
                ▶
              </button>
            </div>


            {/* Infos do produto */}
            <div style={produtoModal.detalhes}>
              <h2 style={{ fontSize: "40px"}}><b>{selectedProduto.nome}</b></h2>
              <p><b>Descrição:</b> {selectedProduto.descricao}</p>
              <p>{selectedProduto.estadoCon}</p> <br />
              <p><b>Cidade:</b> {selectedProduto.cidade} - {selectedProduto.estado}</p> <br />

              
              {/* Tags */}
              <div
                style={{
                  display: "flex", 
                  flexWrap: "wrap", 
                  gap: "6px", 
                  marginTop: "6px",
                }}
              >
                {(selectedProduto.tags || []).map((tag: string, idx: number) => ( 
                  <span
                    key={idx}
                    style={{ 
                      background: "#ffffffff",
                      color: "#2c2c2cff",
                      borderRadius: "12px",
                      padding: "2px 10px",
                      fontSize: "14px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <br /><br />
              <p>
                <b>Valor estimado:</b> R${" "}
                {Number(selectedProduto.valor)
                  .toFixed(2)
                  .replace(".", ",")
                  .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
              </p>
            </div>

            {selectedProduto.user_id !== user?.id && (
              <button onClick={
                () => { 
                  setShowTrade(selectedProduto);
                 }

              } style={produtoModal.trocaButton}>
                Iniciar Troca
              </button>
            )}
          </div>
        </div>
      )}

      {showTrade && (
        <div style={styles.modalOverlay} onClick={() => setShowTrade(null)}>
          
          <div style={tradeModal.trade} onClick={(e) => e.stopPropagation()}>
            <h1 style={{ fontWeight: "bold", fontSize: "30px" }}>Criar proposta de Troca</h1>
            {/* Produto do outro usuário */}
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: "22px", marginBottom: "10px" }}>
                <b>{showTrade.nome}</b>
              </h2>
              <img
                src={`/uploads/products/${showTrade.foto}`}
                alt={showTrade.nome}
                style={{ width: "10%", borderRadius: "8px", marginBottom: "12px" }}
              />
              <p><b>Descrição:</b> {showTrade.descricao}</p>
              <p><b>Local:</b> {showTrade.cidade} - {showTrade.estado}</p>
            </div>

            {/* Escolher produto do usuário */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <h3 style={{ fontSize: "18px", marginBottom: "10px" }}>
                Selecione um dos seus produtos:
              </h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", maxHeight: "200px", overflowY: "auto" }}>
                {produtos.filter(p => p.user_id === user?.id && p.status === 1).map((p) => (
                  <div
                    key={p.id}
                    style={{
                      width: "100px",
                      height: "100px",
                      border: selectedProdutoTrade?.id === p.id ? "3px solid #4A73A7" : "1px solid #ccc",
                      borderRadius: "8px",
                      cursor: "pointer",
                      overflow: "hidden"
                    }}
                    onClick={() => setSelectedProdutoTrade(p)}
                  >
                    <img
                      src={`/uploads/products/${p.foto}`}
                      alt={p.nome}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                ))}
              </div>

              {/* Observação */}
              <textarea
                placeholder="Escreva uma observação sobre a troca..."
                value={tradeMessage}
                onChange={(e) => setTradeMessage(e.target.value)}
                style={{
                  marginTop: "12px",
                  padding: "8px",
                  borderRadius: "8px",
                  border: "1px solid #ccc",
                  resize: "none",
                  minHeight: "80px"
                }}
              />

              {/* Botão Criar Proposta */}
              <button
                onClick={async () => {
                  if (!selectedProdutoTrade) {
                    alert("Selecione um dos seus produtos primeiro!");
                    return;
                  }

                  try {
                    const res = await fetch("/api/cad/troca", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id_usuario: user.id,
                        produto_trocar: showTrade.id,
                        produto_oferecido: selectedProdutoTrade.id,
                        ip: window.location.hostname, // pode trocar por req.ip no backend
                        observacao: tradeMessage || ""
                      })
                    });

                    if (!res.ok) throw new Error("Erro ao criar proposta.");

                    setNotificacao("✅ Proposta de troca criada com sucesso!");
                    await refreshData();
                    setShowTrade(null);
                  } catch (err) {
                    console.error(err);
                    setNotificacao("❌ Falha ao criar proposta de Troca.\n "+ err);
                  }
                  //reset trade form
                  setSelectedProdutoTrade(null);
                  setTradeMessage("");
                  setTimeout(() => setNotificacao(null), 3000);
                }}
                style={{
                  marginTop: "16px",
                  background: "#4A73A7",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "12px",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                Criar Proposta
              </button>
            </div>
          </div>
        </div>
      )}




      <div style={fab.fabContainer}>
        {/* Overlay escuro quando o menu abre */}
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              background: "black",
              zIndex: 1000, // um abaixo do fabMenu
            }}
            onClick={() => setMenuOpen(false)} // fecha ao clicar fora
          />
        )}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.2 }}
              style={fab.fabMenu}
            >
              <button
                style={fab.fabMenuItem}
                onClick={() => {
                  setShowCadastro(true);
                  setMenuOpen(false);
                }}
              >
                ➕ Cadastrar
              </button>
              <button
                style={{
                  ...fab.fabMenuItem,
                  backgroundColor: "#E53E3E",
                  color: "#fff",
                }}
                onClick={logout}
              >
                🚪 Sair
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          style={fab.fabButton}
        >
          <Image src={menu} alt="menu" width={100} height={100} />
        </button>
      </div>
      <WatsonChat/>
    </div>
  );
}

const ratingModal: { [key: string]: React.CSSProperties } = {
  container: {
    background: "#fff",
    padding: "24px",
    borderRadius: "16px",
    width: "90%",
    maxWidth: "400px",
    textAlign: "center",
    position: "relative",
    boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
    zIndex: 1002, // Z-index maior
  },
  closeButton: {
    position: "absolute",
    top: "16px",
    right: "16px",
    background: "transparent",
    border: "none",
    fontSize: "24px",
    cursor: "pointer",
    color: "#666",
    zIndex: 1003,
  },
  title: {
    margin: "0 0 10px 0",
    fontSize: "24px"
  },
  subtitle: {
    margin: "0 0 20px 0",
    fontSize: "16px",
    color: "#666"
  },
  stars: {
    display: "flex",
    justifyContent: "center",
    gap: "10px"
  }
};

const cadModal: { [key: string]: React.CSSProperties } = {
  box: {
    color: "#e9eef6",
    width: "min(900px, 92vw)",
    maxHeight: "86vh",
    background: "linear-gradient(160deg, #4A73A7 0%, #3f5f8a 100%)",
    borderRadius: "20px",
    padding: "22px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
    overflowY: "auto",
    position: "relative",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "14px",
  },
  title: {
    fontSize: "22px",
    fontWeight: 800 as any,
    margin: 0,
  },
  closeBtn: {
    width: "38px",
    height: "38px",
    borderRadius: "12px",
    border: "none",
    background: "rgba(255,255,255,0.14)",
    color: "#fff",
    fontSize: "22px",
    lineHeight: 1,
    cursor: "pointer",
  },
  label: {
    display: "block",
    fontWeight: 700 as any,
    marginBottom: "6px",
  },
  dropzone: {
    border: "2px dashed rgba(255,255,255,0.5)",
    background: "rgba(255,255,255,0.08)",
    borderRadius: "18px",
    height: "180px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    cursor: "pointer",
    userSelect: "none" as any,
    transition: "transform .15s ease, background .15s ease, border-color .15s ease",
    marginBottom: "12px",
  },
  plus: {
    width: "68px",
    height: "68px",
    borderRadius: "999px",
    display: "grid",
    placeItems: "center",
    fontSize: "44px",
    fontWeight: 800 as any,
    background: "rgba(255,255,255,0.18)",
    border: "1px solid rgba(255,255,255,0.25)",
  },
  help: {
    opacity: 0.9,
    fontSize: "12px",
  },
  previewGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "10px",
    marginTop: "10px",
  },
  previewItem: {
    width: "100%",
    paddingTop: "100%",
    position: "relative",
    borderRadius: "12px",
    overflow: "hidden",
    background: "rgba(255,255,255,0.12)",
    border: "1px solid rgba(255,255,255,0.22)",
  },
  previewImg: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px 16px",
    marginTop: "12px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
  },
  input: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.28)",
    background: "rgba(255,255,255,0.12)",
    color: "#fff",
    outline: "none",
  },
  select: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.28)",
    background: "rgba(255,255,255,0.12)",
    color: "#4e4c4cff",
    outline: "none",
  },
  textarea: {
    width: "100%",
    minHeight: "110px",
    padding: "12px 14px",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.28)",
    background: "rgba(255,255,255,0.12)",
    color: "#fff",
    outline: "none",
    resize: "vertical" as any,
  },
  tagsWrap: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginTop: "8px",
  },
  tag: {
    background: "#ffffff",
    color: "#2c2c2c",
    borderRadius: "999px",
    padding: "4px 10px",
    fontSize: "13px",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
  },
  tagRemove: {
    background: "transparent",
    border: "none",
    color: "#ff3b3b",
    cursor: "pointer",
    fontWeight: 800 as any,
    fontSize: "16px",
    lineHeight: 1,
  },
  footer: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "16px",
  },
  submit: {
    background: "#f7f7f7",
    color: "#333",
    border: "none",
    borderRadius: "12px",
    padding: "12px 18px",
    fontWeight: 800 as any,
    cursor: "pointer",
    boxShadow: "0 8px 18px rgba(0,0,0,0.18)",
  },
};

const tradeModal: { [key: string]: React.CSSProperties } = {
  trade: {
    background: "#fff",
    color: "#333",
    borderRadius: "16px",
    width: "40%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center", // centraliza o conteúdo horizontalmente
    padding: "20px",
    gap: "20px",
    position: "relative",
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)"
  },
  trocaButton: {
    background: "#4A73A7",
    color: "#fff",
    padding: "12px 20px",
    border: "none",
    borderRadius: "8px",
    fontWeight: "bold",
    cursor: "pointer",
    marginTop: "12px"
  }
};


const produtoModal: { [key: string]: React.CSSProperties } = {
  produtoModal: {
    color: "#ffffffff",
    background: "#494949ff",
    borderRadius: "16px",
    width: "80%",
    height: "80%",
    display: "flex",
    flexDirection: "row",
    padding: "20px",
    gap: "20px",
    position: "relative",
  },
  navButton: {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    background: "rgba(0,0,0,0.5)",
    color: "white",
    border: "none",
    borderRadius: "50%",
    width: "40px",
    height: "40px",
    cursor: "pointer",
    zIndex: 10,
  },

  galeria: {
    flex: 1,
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    overflowY: "auto",
  },
  carousel: {
    flex: 1,
    display: "flex",
    overflowX: "auto",
    scrollSnapType: "x mandatory",
    gap: "12px",
  },
  slide: {
    flex: "0 0 100%",
    scrollSnapAlign: "center",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  carouselImagem: {
    maxWidth: "100%",
    maxHeight: "700px",
    borderRadius: "12px",
    objectFit: "cover",
  },

  galeriaImagem: {
    width: "48%",
    borderRadius: "8px",
    objectFit: "cover",
  },
  detalhes: {
    flex: 1,
    overflowY: "auto",
  },
  trocaButton: {
    position: "absolute",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "#4A73A7",
    color: "#ffffffff",
    padding: "12px 20px",
    border: "none",
    borderRadius: "8px",
    fontWeight: "bold",
    cursor: "pointer",
  }
};

// Adicione estes estilos no final do arquivo, antes do último }

const tradeCard: { [key: string]: React.CSSProperties } = {
  container: {
    border: "1px solid #e0e0e0",
    borderRadius: "12px",
    padding: "16px",
    marginBottom: "12px",
    background: "rgba(255, 255, 255, 0.1)",
    cursor: "pointer",
    transition: "all 0.2s ease",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
  },
  containerHover: {
    border: "1px solid #4A73A7",
    background: "rgba(74, 115, 167, 0.1)",
    transform: "translateY(-2px)",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
  },
  infoSection: {
    flex: 1,
    minWidth: 0,
  },
  imagesSection: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexShrink: 0,
  },
  productImage: {
    width: "60px",
    height: "60px",
    borderRadius: "8px",
    objectFit: "cover",
    border: "2px solid #fff",
  },
  switchIcon: {
    width: "30px",
    height: "30px",
    opacity: 0.7,
  },
  status: {
    display: "inline-block",
    padding: "4px 8px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "bold",
    marginTop: "4px",
  },
  statusPending: {
    background: "#ff9800",
    color: "#fff",
  },
  statusAccepted: {
    background: "#4caf50",
    color: "#fff",
  },
  statusRejected: {
    background: "#f44336",
    color: "#fff",
  },
  statusCancelled: {
    background: "#9e9e9e",
    color: "#fff",
  },
};

const tradeDetailModal: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
    padding: "20px",
  },
  container: {
    backgroundColor: "#fff",
    borderRadius: "16px",
    padding: "24px",
    maxWidth: "600px",
    width: "90%",
    maxHeight: "80vh",
    overflowY: "auto",
    color: "#333",
    position: "relative",
  },
  closeButton: {
    position: "absolute",
    top: "16px",
    right: "16px",
    background: "none",
    border: "none",
    fontSize: "24px",
    cursor: "pointer",
    color: "#666",
  },
  header: {
    marginBottom: "20px",
    paddingBottom: "16px",
    borderBottom: "1px solid #e0e0e0",
  },
  tradeStatus: {
    display: "inline-block",
    padding: "6px 12px",
    borderRadius: "16px",
    fontSize: "14px",
    fontWeight: "bold",
    marginTop: "8px",
  },
  productsSection: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    margin: "20px 0",
    gap: "20px",
  },
  productCard: {
    flex: 1,
    textAlign: "center" as const,
    padding: "16px",
    borderRadius: "12px",
    backgroundColor: "#f8f9fa",
  },
  productImage: {
    width: "100px",
    height: "100px",
    borderRadius: "8px",
    objectFit: "cover",
    marginBottom: "12px",
  },
  arrow: {
    fontSize: "24px",
    color: "#4A73A7",
    fontWeight: "bold",
  },
  detailsSection: {
    margin: "20px 0",
    padding: "16px",
    backgroundColor: "#f8f9fa",
    borderRadius: "12px",
  },
  actionButtons: {
    display: "flex",
    gap: "12px",
    justifyContent: "center",
    marginTop: "20px",
  },
  acceptButton: {
    padding: "10px 20px",
    backgroundColor: "#4caf50",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  rejectButton: {
    padding: "10px 20px",
    backgroundColor: "#f44336",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  closeDetailButton: {
    padding: "10px 20px",
    backgroundColor: "#4A73A7",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "bold",
    marginTop: "16px",
    width: "100%",
  },
};

const fab: { [key: string]: React.CSSProperties } = {
  fabContainer: {
    position: "fixed",
    bottom: "120px",
    right: "20px",
    zIndex: 1001,
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
  },
  fabButton: {
    width:  "80px",
    height: "80px",
    borderRadius: "50%",
    backgroundColor: "#4a72a7",
    color: "#fff",
    fontSize: "22px",
    border: "none",
    cursor: "pointer",
    boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
    zIndex: 1002,
  },
  fabMenu: {
    display: "flex",
    flexDirection: "column", // 🔥 agora os botões ficam empilhados
    gap: "10px",
    marginBottom: "12px", // 🔥 empurra os itens para cima do FAB
    zIndex: 1002,
  },
  fabMenuItem: {
    padding: "10px 16px",
    borderRadius: "8px",
    backgroundColor: "#fff",
    color: "#333",
    fontWeight: "bold",
    border: "none",
    cursor: "pointer",
    boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
    textAlign: "center",
    minWidth: "140px",
  },
};

const card: { [key: string]: React.CSSProperties } = {
  produtoCard: {
    position: "relative",
    width: "220px",
    height: "220px",
    borderRadius: "12px",
    overflow: "hidden",
    flexShrink: 0,
    boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  },
  produtoImagem: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
  titleProd: {
    position: "absolute",
    bottom: "0",
    left: "0",
    right: "0",
    padding: "10px",
    background: "linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0))",
    color: "#fff",
    fontWeight: "bold",
    fontSize: "16px",
    textAlign: "center",
  },
};

const perfilModal: { [key: string]: React.CSSProperties } = {
  container: {
    background: "#4A73A7",
    width: "80%",
    height: "80%",
    borderRadius: "16px",
    display: "flex",
    flexDirection: "row",
    overflowX: "auto",
    padding: "20px",
    color: "#fff",
    gap: "20px",
    position: "relative",
  },
  fotop: {
    position: "absolute",
    right: "40px",
    top: "20px",
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    zIndex: 2,
  },
  right: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  foto: {
    width: "150px",
    height: "150px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "5px solid #fff",
  },
  nome: {
    fontSize: "32px",
    fontWeight: "bold",
    margin: "0",
  },
  email: {
    fontSize: "18px",
    margin: "8px 0 16px 0",
  },
  rating: {
    fontSize: "24px",
    marginBottom: "20px",
  },
  nav: {
    display: "flex",
    gap: "20px",
    marginBottom: "16px",
    justifyContent: "space-around"
  },
  navItem: {
    
    background: "transparent",
    border: "none",
    color: "#fff",
    fontSize: "16px",
    fontWeight: "bold",
    padding: "8px 0",
    cursor: "pointer",
  },
  content: {
    flex: 1,
    background: "rgba(255,255,255,0.1)",
    borderRadius: "8px",
    padding: "16px",
    overflowY: "auto",
  },
};


const styles: { [key: string]: React.CSSProperties } = {
  titleProd: {
    color: "#fff",
    backgroundColor: "#0000004f",
    width: "100%",
    padding: "0px",
    height: "30px",
    borderRadius: "4px",
    textAlign: "center",

    fontWeight: "bold",
  },
  modelCad: {
    zIndex: 999,
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",

  },
  container: {
    fontFamily: "Poppins",
    background: "linear-gradient(135deg, #5B84B8 0%, #4A73A7 100%)",
    padding: "1rem",
    height: "100vh",
    overflow: "auto",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    position: "absolute",
    color: "#fdfdfdff",
    right: "20px",
    top: "20px",
    zIndex: 10,
  },
  profilePicture: {
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    objectFit: "cover",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },
  modalContent: {
    background: "#fff",
    padding: "20px",
    borderRadius: "12px",
    width: "350px",
    textAlign: "center",
    boxShadow: "0 4px 10px rgba(0,0,0,0.2)",
  },
  cadastroButton: {
    position: "absolute",
    bottom: "80px",
    right: "20px",
    padding: "8px 12px",
    borderRadius: "8px",
    border: "none",
    background: "#fff",
    color: "#333",
    fontWeight: "bold",
    cursor: "pointer",
    zIndex: 1
  },
  cadastroBox: {
    color: "#d8d8d8ff",
    position: "absolute",
    top: "120px",
    left: "40%",
    width: "400px",
    background: "#4A73A7",
    borderRadius: "12px",
    padding: "20px",
    boxShadow: "0 4px 10px rgba(0, 0, 0, 0.18)",
    zIndex: 10,
  },
  input: {
    color: "#d8d8d8ff",
    width: "100%",
    marginTop: "8px",
    padding: "8px",
    borderRadius: "10px",
    border: "1px solid #bebebeff",
  },
  textarea: {
    color: "#d8d8d8ff",
    width: "100%",
    marginTop: "8px",
    padding: "8px",
    borderRadius: "10px",
    border: "1px solid #bebebeff",
    minHeight: "80px",
  },
  enviarButton: {
    marginTop: "10px",
    width: "100%",
    padding: "10px",
    borderRadius: "8px",
    background: "#f7f7f7ff",
    color: "#555555ff",
    border: "none",
    fontWeight: "bold",
    cursor: "pointer",
  },
  sectionTitle: {
    color: "#fff",
    marginBottom: "12px",
    fontWeight: "bold",
    fontSize: 28
  },
  produtosScroll: {
    display: "flex",
    gap: "12px",
    height: "260px",
    paddingBottom: "0px",
    overflowX: "auto",
  },
  produtosGeral: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    paddingBottom: "10px",
    justifyContent: "flex-start",
    alignItems: "center"
  },
  produtoCard: {
    display: "block",
    width: "220px",
    height: "220px",
    padding: "10px",
    background: "rgba(255, 255, 255, 0.16)",
    borderRadius: "12px",
    textAlign: "center",
    alignContent: "center",
    flexShrink: 0,
    zIndex: 0,
  },
  produtoImagem: {
    objectFit: "cover",
    maxWidth: "220px",
    borderRadius: "4px",
    height: "100%",
    flexShrink: 0

  },
  logoutButton: {
    position: "absolute",
    bottom: "20px",
    right: "20px",
    backgroundColor: "#E53E3E",
    color: "#fff",
    padding: "10px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    zIndex: 10
  },
  filter: {
    color: "white",
    marginBottom: "30px",
    display: "flex",
    justifyContent: "row",
    gap: "20px"
  },
  select:{
    borderRadius: "20px",
    borderColor: "#fff",
    backgroundColor: "#ffffff2d",
    color: "#333333ff",
  },
  
};
