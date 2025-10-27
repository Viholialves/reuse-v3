"use client";
import { useEffect } from "react";

export default function WatsonChat() {
  useEffect(() => {
    // Evita carregar o script mais de uma vez
    if (window.watsonAssistantChatOptions) return;

    window.watsonAssistantChatOptions = {
      integrationID: "03a2d565-365e-49fc-bdf5-923891b83d6a",
      region: "us-south",
      serviceInstanceID: "fbb33e12-c1d8-4ee9-ad9c-f9de3a4d6ec5",
      onLoad: async (instance) => {
        instance.updateLocale("pt-br");
        await instance.render();
      },
    };

    setTimeout(() => {
      const script = document.createElement("script");
      script.src =
        "https://web-chat.global.assistant.watson.appdomain.cloud/versions/" +
        (window.watsonAssistantChatOptions.clientVersion || "latest") +
        "/WatsonAssistantChatEntry.js";
      document.head.appendChild(script);
    }, 1000);
  }, []);

  return null; // o chat aparece automaticamente na página
}
