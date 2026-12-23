/* Vizantu Pet — cases da página.
   Para colocar outro case: copie o bloco da Casa Caramelo, troque os dados e cole logo abaixo.
   Com dois ou mais, os botões para trocar de case aparecem sozinhos.
   video.url: endereço do vídeo (.mp4, YouTube ou Vimeo no formato de incorporar). Vazio = "em breve". */
window.VP_CASES = [
  {
    id: 'casa-caramelo',
    nome: 'Casa Caramelo',
    sub: 'Pet shop e consultório · Mineiros, Goiás · desde 2023',
    logos: ['casa-caramelo', 'consultorio-caramelo'],
    loja: {
      h: 'Da marca à loja física, tudo no mesmo desenho.',
      p: 'Nome, identidade, fachada, Google, site e redes foram montados juntos. Abre e confere:',
      fotos: [
        ['fachada', 'Fachada roxa da Casa Caramelo, com letreiro rosa e amarelo', 1500, 841],
        ['loja', 'Corredor da loja, com prateleiras cheias de produtos e ração ao fundo', 720, 730],
        ['bandeira', 'Bandeira na calçada com o cachorro da marca e a frase com aumor, Casa Caramelo', 620, 1040],
        ['brinquedos', 'Parede de brinquedos para cachorro e gato', 640, 583]
      ],
      links: [
        ['gmb', 'Google', '5,0 com 75 avaliações', 'https://www.google.com/maps/search/?api=1&query=Casa+Caramelo+Mineiros+GO'],
        ['instagram', 'Instagram', '@casacaramelo.myn', 'https://www.instagram.com/casacaramelo.myn/'],
        ['facebook', 'Facebook', 'Casa Caramelo', 'https://www.facebook.com/casacaramelo.myn'],
        ['site', 'Site', 'acasacaramelo.com.br', 'https://acasacaramelo.com.br'],
        ['cidade', 'App da cidade', 'Solutudo', 'https://www.solutudo.com.br/casa-caramelo-23190074']
        // TikTok: o perfil @casacaramelo.myn aparece sem vídeos. Quando tiver, é só tirar as barras:
        // ,['tiktok', 'TikTok', '@casacaramelo.myn', 'https://www.tiktok.com/@casacaramelo.myn']
      ]
    },
    cresc: {
      n: '+160%', h: 'de faturamento em dois anos.',
      p: 'Só do primeiro para o segundo ano, a loja mais que dobrou. O terceiro está fechando em cerca de 2,6 vezes o primeiro.',
      barras: [['1º ano', 1, '1x'], ['2º ano', 2, '+ de 2x'], ['3º ano', 2.6, '2,6x']]
    },
    segredo: {
      h: 'O segredo é uma arquitetura de canais bem montada.',
      p: 'Cada canal faz a sua parte e todos levam para a mesma loja. Em volta de tudo tem o movimento: a Casa Caramelo defende a causa animal de verdade, e quem ama bicho compra de quem também ama.',
      centro: ['3.000', 'clientes'],
      canais: [['gmb', 'Google'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['compra', 'Loja física'], ['recompra', 'Recompra'], ['site', 'Site']],
      anel: 'MOVIMENTO · causa animal · MOVIMENTO · adoção · MOVIMENTO · ação solidária · ',
      fatos: [['2.700 kg', 'de ração doados para ONGs da cidade'], ['Cãorrida', 'e feirinha de adoção em 2025'], ['Mamães Bichológicas', 'a comunidade de clientes da loja']]
    },
    video: { url: '', h: 'Quem conta é a dona.', p: 'Um depoimento em vídeo com a história da loja, o que mudou com a arquitetura de canais e como é trabalhar com a gente.', poster: 'loja' },
    stats: [['600 mil', 'visualizações no vídeo mais visto'], ['1.000', 'seguidores novos por ano'], ['50%', 'de engajamento no Instagram'], ['6 canais', 'levando cliente para a mesma loja']]
  }
];
