/* Vizantu Pet — configuração do site
   webhookUrl: endereço do CRM (Vizantu OS) que recebe cada etapa do formulário (POST com JSON).
               Vazio = não envia, só mostra no console do navegador.
   whatsapp:   número com DDI e DDD, só dígitos (ex.: 5564999990000).
               Vazio = o botão do WhatsApp leva para o formulário.
   tags:       códigos de rastreamento. Cole só o código, entre as aspas.
               Vazio = a ferramenta não é carregada. O que cada uma mede está em track.js. */
window.VP_CONFIG = {
  webhookUrl: "https://os.vizantu.pet/api/leads",
  whatsapp: "",
  whatsappMsg: "Oi! Vi o site da Vizantu Pet e quero ver o desenho do meu negócio.",
  tags: {
    metaPixel: "",          // Meta: ID do pixel, só números          (ex.: 123456789012345)
    googleAnalytics: "",    // Google Analytics 4: ID da métrica      (ex.: G-ABC123DEF4)
    googleAds: "",          // Google Ads: ID da tag                  (ex.: AW-123456789)
    googleAdsLead: "",      // Google Ads: conversão "deixou contato" (ex.: AW-123456789/AbC-D_efG)
    googleAdsCompleto: "",  // Google Ads: conversão "completou o formulário"
    clarity: "",            // Microsoft Clarity: ID do projeto       (ex.: abc123xyz9)
    tagManager: "GTM-TH3FHWTX"          // Google Tag Manager, só se for usar     (ex.: GTM-ABC1234)
  }
};
