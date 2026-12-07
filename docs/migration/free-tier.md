# Projeção de uso

As estimativas consideram 21 pessoas, três mestres, 8 sessões mensais no cenário regular e 16 no pesado. A Vercel Hobby é para uso pessoal e não comercial. A Supabase Free inclui 500 MB de banco, 1 GB de arquivos, 5 GB de egress e 5 GB de egress em cache. A inatividade pode pausar projetos. O orçamento é €0 e nenhuma configuração de cobrança é necessária. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Supabase Free](https://supabase.com/pricing)

| Medida estimada | Regular | Pesado |
| --- | ---: | ---: |
| Invocações privadas e públicas sem cache | 5.000/mês | 22.000/mês |
| CPU ativa, a 25 ms por invocação | 0,035 h | 0,153 h |
| Memória provisionada, 2 GB por 300 ms de invocação | 0,83 GB-h | 3,67 GB-h |
| Metadados persistentes adicionais | 5 MB/mês | 18 MB/mês |
| Mapas novos, incluindo exibição e original | 24 × (0,35 + 1,5 MB) = 44,4 MB/mês | 160 × (0,35 + 2,5 MB) = 456 MB/mês |
| Download de mapas de exibição nas aberturas de Mesa | 0,4 GB/mês | 2,8 GB/mês |
| Respostas de API resultantes de leituras e gravações | ~125 MB/mês | ~550 MB/mês |

Cada sessão regular prevê até 200 envios agrupados de Mesa, além de aberturas, buscas, ajustes de ficha, criação e progressão. O cenário pesado assume mais sessões, mais correções e reaberturas da Mesa em dispositivos diferentes. Os tempos de CPU e latência da tabela são premissas, não medições de produção. Benchmarks no preview devem registrar a CPU, a memória e o egress reais antes de validar esse orçamento.

Com originais retidos, 800 MB correspondem a cerca de 18 meses de uso regular ou menos de dois meses de uso pesado se nada for removido. Campanhas que importam backups antigos só com as versões de exibição consomem 8,4 MB ou 56 MB por mês nos mesmos cenários. O limite de 38,4 MB por campanha ou 80 MB por conta pode chegar primeiro. Um envio de original reserva até 20 MB até a verificação, quando passa a contar o tamanho real. A abertura normal da Mesa baixa a imagem de exibição e os originais só são transferidos ao pedir o download no painel. Observação de utilização no painel e exportação periódica permitem decidir o que manter. O aplicativo não apaga fichas arquivadas, campanhas ou imagens referenciadas.

O backend não recebe a imagem no upload. Ele autoriza um endereço de Storage, valida o arquivo por digest e salva metadados. O cálculo da ficha, o movimento de peças e os contadores têm prévias locais. A sincronização é agrupada e o cliente não consulta periodicamente campanhas paradas. As buscas públicas podem ser armazenadas em CDN. Com páginas de consulta limitadas e quotas de escritas por conta, o principal custo variável tende a ser o egress de imagens.

A biblioteca atualiza a sessão ao abrir, quando a janela recupera o foco e quando uma chamada privada retorna 401. Uma consulta por minuto durante oito sessões de duas horas para 21 contas somaria 20.160 invocações mensais mesmo sem alterações. O ensaio HTTP em PostgreSQL local mediu p95 de 79,80 ms para 21 contas concorrentes. Esse resultado inclui a espera por conexão local. CPU, latência e egress da hospedagem ainda precisam ser medidos com a nuvem habilitada. [Ensaio integrado](verification.md#api-e-banco)
