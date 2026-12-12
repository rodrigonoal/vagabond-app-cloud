# Auditoria de talentos na ficha de Jogar

A caixa marcada indica o padrão atual para uma ficha com as escolhas correspondentes registradas. O botão de olho revela as habilidades ocultas. A classificação só afeta a lista de Habilidades em Jogar; apenas Sortudo foi aplicado entre as novas recomendações.

- **Incorporated** indica que o efeito aparece por inteiro em outra seção de Jogar.
- **Grant** indica uma concessão já registrada durante a criação ou progressão. Uma escolha pendente mantém a habilidade disponível.
- **Operational** indica uma regra de jogo sem representação completa em outra seção. Benefícios de momento, exceções e ativações permanecem acessíveis.

A auditoria parte da lista de revisão fornecida e cobre 108 talentos gerais, 55 ocorrências de traços por ancestralidade, 114 habilidades de classe e quatro ocorrências herdadas pelo Arlequim. A classificação de um talento concedido é avaliada independentemente de sua origem.

A implementação usa as informações já presentes em Ataques, Velocidades, Resistências, Perícias, Atributos, Recursos, Inventário e Feitiços. O peso das condições e limites foi conferido contra o texto, os dados derivados e o conteúdo que essas seções exibem.
Em Ataques (Jogar) e no resumo de Combate (Editar), uma perícia de conjuração distinta da perícia da classe aparece junto ao feitiço correspondente. Ancestralidades conjuradoras, incluindo os Primordiais com seu feitiço fixo, permitem escolher qualquer perícia. Sem uma escolha manual, a ficha seleciona a perícia da classe conjuradora; se a classe não conjura, o campo fica em branco. O botão de sorteio usa a perícia da classe conjuradora ou, se não houver, sorteia entre as perícias com a menor dificuldade de teste calculada.

## Reavaliação após as mudanças na ficha

| Grupo | Entradas auditadas | Já ocultáveis em pelo menos um contexto | Candidatas condicionais |
| --- | ---: | ---: | ---: |
| Talentos gerais | 108 | 12 | 2 |
| Traços de ancestralidade | 55 | 39 | 0 |
| Habilidades de classe, incluindo as herdadas pelo Arlequim | 118 | 19 | 11 |
| **Total** | **281** | **70** | **13** |

Além das caixas marcadas, **Noturno** de Grimalkin, Infernal e Kobold fica oculto se o personagem tiver **Visão Noturna** por outra fonte. Esses números contam entradas de catálogo, não quantas linhas ficam ocultas em um personagem específico.

| Recomendação | Habilidade | Onde o efeito já aparece e quando é seguro ocultar |
| --- | --- | --- |
| **Incorporated · aplicado** | **Sortudo** (Hobbit) | Recursos → Descanso informa **+1 ponto de Sorte** e mostra o total antes de confirmar. Inicia oculto quando esse lembrete está disponível. |
| **Incorporated, condicional** | **Magia Explosiva** | Ataques → Conjurar informa que o dano explode no 1; a Calculadora também indica isso ao cotar dano. Ocultar só se o aviso cobrir os perfis aplicáveis: um perfil ocultado ou um feitiço sem base de dano na linha alternativa pode deixar a regra indisponível. |
| **Incorporated, condicional** | **Cura Aprimorada** e **Cura Radiante** (Clérigo) | Ataques → Conjurar informa a explosão no 1 e, para o Clérigo, também no maior resultado. As duas precisam de avaliação independente: o aviso combinado cobre as duas regras, mas a linha de Conjurar pode ser ocultada. Fora da conjuração de classe, a nota por feitiço só cobre o conjunto de curas reconhecido por Ataques. |
| **Incorporated, condicional** | **Ataque Furtivo** (Ladino e Arlequim; duas entradas) | Ataques repete o primeiro acerto elegível do turno, a exigência de Vantagem, as armas elegíveis, os dados e a Armadura ignorada. Ocultar só onde esse resumo pessoal é exibido. Não estender a decisão a **Arma Letal**: o Ladino tem uma ação adicional com custo em Sorte e a variante do Arlequim tem escopo de explosão diferente. |
| **Incorporated, condicional** | **Contracorrente**, **Rancor**, **Vínculo de Almas** e **Crueldade** (Bruxa) | Maldição → Efeitos da Maldição mostra o bônus atualizado, o limite e a transferência, a propagação de dano e a Fraqueza. Manter as quatro regras acessíveis em Habilidades se não houver Maldição ativa ou a ficha não mostrar esse painel. |
| **Incorporated, condicional** | **Precisão Letal** e **Predador Supremo** (Caçador) | Efeitos da Marca mostra o dano extra no próprio turno e a Fraqueza contra os próprios ataques. Só considerar ocultar com Marca ativa e painel disponível. **Instinto Assassino** vale para seres feridos mesmo sem uma Marca e deve continuar visível. |
| **Incorporated, condicional** | **Arma Imbuída** (Cavaleiro Arcano) | Feitiços → Imbuir contínuo explica manter o feitiço na arma e abrir mão do Movimento para trocá-lo, mesmo sem arma empunhada. Sem o controle disponível, por exemplo em uma ficha ainda sem feitiços, o texto precisa permanecer. |
| **Incorporated, condicional** | **Tempestade Interior** (Druida) | Resistências mostra a redução atual de Frio, Fogo e Choque na Forma Selvagem. Na forma normal, o lembrete não aparece; não ocultar nesse estado. |

**Manter visíveis:** Retomar o Fôlego e Imposição de Mãos são resolvidos na mesa e continuam em Habilidades. Determinação Divina também altera a cura de Imposição de Mãos; as imunidades em Resistências não bastam. Fúria, Instinto de Matilha, Amorfo, Brutamontes e Voo de Harpia ainda têm condições ou exceções que seus indicadores não substituem. Escalador, Nadador e Andarilho não são só velocidades: as regras de terreno e, para Nadador, de sufocamento não aparecem de forma completa nos cartões. Aura Sagrada não é só o preparo registrado: o diálogo não informa o valor base do desconto de Aura, e não convém exigir uma cotação para descobri-lo. Atirador de Feitiços ainda não tem o limiar reduzido de crítico no teste de Conjuração. Os atalhos de criatura não substituem as regras de Companheiro Animal, Familiar e Invocador.

**Revalidar padrões existentes em estados especiais:** Pontaria Letal e Indestrutível já ficam ocultos, mas, sem uma arma elegível na lista de Ataques, o bônus não tem representação ali. A mesma ressalva vale se o jogador ocultar todos os ataques que carregam o benefício. Essas lacunas são recomendações de revisão do padrão atual, não novas candidatas.

**Cobertura da verificação:** 3.990 fichas renderizadas na matriz de 19 classes × 21 ancestralidades × 10 níveis, além de cenários de escolhas pendentes e das duas opções do Grande Final. As 108 entradas gerais foram renderizadas isoladamente, sem presumir que todo talento possa ser adquirido em toda ficha. Em Chromium, passaram 15 cenários focados, incluindo o olho, a recuperação e lembretes contextuais. Um cenário amplo de Forma Selvagem chegou até a Conjuração e parou com a Calculadora desabilitada; a redução de Tempestade Interior foi conferida separadamente nos níveis 2, 6 e 10, com e sem forma ativa. A matriz não simula todas as combinações de equipamento e estados da sessão.

## Talentos gerais · 108

- [ ] **Abjurador** · `abjurer` · **Operational**
- [ ] **Adaga Ritual** · `athame` · **Operational**
- [ ] **Afronta Imperdoável** · `vituperation` · **Operational**
- [ ] **Alerta** · `situational-awareness` · **Operational**
- [ ] **Andarilho das Estepes** · `wander-the-wooded` · **Operational**
- [ ] **Animador de Objetos** · `transvection` · **Operational**
- [ ] **Aparada Perfeita** · `perfect-parry` · **Operational**
- [x] **Aprimorar Atributo** · `advancement` · **Grant** · O aumento já aparece em Atributos.
- [ ] **Arma Instantânea** · `instant-weapon` · **Operational**
- [ ] **Armadilha de Raízes** · `snareroot-trapper` · **Operational** · A calculadora oferece o Glifo de custo zero. A exceção de Concentração permanece no talento.
- [ ] **Arqueólogo** · `archaeologist` · **Operational**
- [ ] **Artífice Arcano** · `arcane-artisan` · **Operational**
- [ ] **Atirador de Elite** · `sharpshooter` · **Operational**
- [ ] **Atirador de Facas** · `knife-juggler` · **Operational** · O Inventário aplica os Espaços. Ataques lembra a exceção de alcance para armas equipadas, mas não para as demais armas elegíveis.
- [ ] **Atleta Exímio** · `peerless-athlete` · **Operational**
- [ ] **Batedor** · `scout` · **Operational**
- [ ] **Brado Retumbante** · `rally` · **Operational**
- [ ] **Brutamontes** · `bully` · **Operational**
- [x] **Burro de Carga** · `pack-mule` · **Incorporated** · Os Espaços extras já aparecem na capacidade do Inventário.
- [ ] **Cadáver Explosivo** · `infesting-burst` · **Operational** · Homebrew
- [ ] **Caminhar sobre as Águas** · `water-walker` · **Operational**
- [ ] **Cartomancia** · `cardistry` · **Operational**
- [ ] **Colheita Sombria** · `grim-harvest` · **Operational**
- [ ] **Combatente Montado** · `mounted-combatant` · **Operational**
- [ ] **Companheiro Animal** · `animal-companion` · **Operational**
- [ ] **Contra-Ataque Arriscado** · `cross-counter` · **Operational**
- [ ] **Criptozoólogo** · `cryptozoologist` · **Operational**
- [ ] **Cura Aprimorada** · `assured-healer` · **Operational** · Candidata condicional; depende do aviso de cura em Conjurar.
- [ ] **Cura Espinhosa** · `briar-healer` · **Operational**
- [ ] **Curandeiro** · `medic` · **Operational**
- [ ] **De Botuca** · `ambusher` · **Operational**
- [ ] **Diplomata** · `diplomat` · **Operational**
- [ ] **Duelista** · `bravado` · **Operational**
- [ ] **Envenenador** · `poisoner` · **Operational**
- [ ] **Escalador** · `climber` · **Operational** · Movimento e tamanho indica Escalada. O texto do talento mantém a exceção de terreno difícil explícita.
- [ ] **Estrategista** · `strategist` · **Operational**
- [ ] **Explosão Cadavérica** · `corpse-exploder` · **Operational**
- [ ] **Extrovertido** · `extrovert` · **Operational**
- [ ] **Familiar** · `familiar` · **Operational**
- [x] **Floreio Defensivo** · `panache` · **Incorporated** · Resistências repete a condição e a duração da Vantagem.
- [ ] **Fogo de Cobertura** · `covering-fire` · **Operational**
- [ ] **Fúria Devastadora** · `ungarmax` · **Operational**
- [ ] **Gatilhos Duplos** · `akimbo-trigger` · **Operational** · O cálculo reconhece o par de armas, mas o card de ataque da ficha de Jogar não exibe a exceção de alcance.
- [ ] **Gelo Afiado** · `ice-knife` · **Operational**
- [ ] **Guarda Paciente** · `patience` · **Operational**
- [x] **Guia Infalível** · `unfailing-guidance` · **Incorporated** · Resistências já mostra a regra para os aliados contra o alvo da Marca Mística.
- [ ] **Hipnotista** · `mesmer` · **Operational**
- [ ] **Imitador de Vozes** · `impersonator` · **Operational**
- [ ] **Instinto Aguçado** · `heightened-cognition` · **Operational**
- [ ] **Instinto Natural** · `natural-instinct` · **Operational** · Homebrew
- [ ] **Investida Desarmada** · `beat-rush` · **Operational**
- [ ] **Invocador** · `conjurer` · **Operational**
- [ ] **Invocador de Tempestades** · `storm-raiser` · **Operational**
- [ ] **Língua de Prata** · `silver-tongued` · **Operational**
- [ ] **Luz Celestial** · `celestial-illuminator` · **Operational**
- [ ] **Magia Explosiva** · `vehement-magic` · **Operational** · Candidata condicional; depende dos avisos de dano em Conjurar e na Calculadora.
- [x] **Mago de Batalha** · `gish` · **Incorporated** quando há Feitiços · A seção Feitiços indica que armas servem como Focos de Conjuração; o talento continua consultável pelo olho.
- [ ] **Mãos Rápidas** · `deft-hands` · **Operational**
- [ ] **Médium** · `medium` · **Operational**
- [ ] **Mente Aguçada** · `heightened-intellect` · **Operational**
- [ ] **Mestre Arrombador** · `master-breaker` · **Operational**
- [ ] **Mestre Artesão** · `master-artisan` · **Operational**
- [ ] **Mestre Bêbado** · `drunken-master` · **Operational**
- [ ] **Mestre do Escudo** · `shieldmaster` · **Operational**
- [ ] **Mestre dos Óleos** · `salbenist` · **Operational**
- [ ] **Mestre em Armas Grandes** · `heavy-arms` · **Operational**
- [ ] **Mestre-Cuca** · `master-chef` · **Operational**
- [ ] **Metamorfo** · `shapechanger` · **Operational**
- [ ] **Mira Firme** · `steady-aim` · **Operational**
- [ ] **Mobilidade Tática** · `skirmisher` · **Operational** · A velocidade e a penalidade de armadura aparecem na ficha, e atravessar espaços ocupados precisa de lembrete.
- [ ] **Movimento Fluido** · `fluid-motion` · **Operational**
- [ ] **Nadador** · `swimmer` · **Operational** · Natação aparece em Movimento e tamanho. A regra extra de sufocamento ainda precisa de lembrete.
- [ ] **Necromante** · `necromancer` · **Operational**
- [x] **Passar a Rasteira** · `fallaway-reverse` · **Incorporated** · Resistências já lembra que o atacante fica Caído no crítico aplicável.
- [ ] **Passos Leves** · `treads-lightly` · **Operational**
- [ ] **Personalidade Magnética** · `heightened-magnetism` · **Operational**
- [x] **Pontaria Letal** · `marksmanship` · **Incorporated** · O dado aumentado já aparece no dano dos ataques à distância.
- [ ] **Presença Inspiradora** · `inspiring-presence` · **Operational**
- [ ] **Protetor** · `protector` · **Operational**
- [ ] **Provocador** · `provoker` · **Operational**
- [ ] **Punhos de Ferro** · `dusted-knuckle` · **Operational**
- [ ] **Rato de Biblioteca** · `bookworm` · **Operational**
- [ ] **Reanimador** · `reanimator` · **Operational**
- [ ] **Recuperação de Mana** · `quality-assurance` · **Operational**
- [ ] **Reflexos Felinos** · `cat-like-reflexes` · **Operational**
- [ ] **Repertório Flexível** · `esoteric-recall` · **Operational**
- [x] **Reserva Arcana** · `secret-of-mana` · **Incorporated** · A Mana máxima e o limite por feitiço já aparecem na ficha.
- [x] **Resistência a Venenos** · `mithridatism` · **Incorporated** · Resistências já mostra a Vantagem contra Enjoado e a redução de veneno.
- [ ] **Ressonância Harmônica** · `harmonic-resonance` · **Operational**
- [ ] **Retomar o Fôlego** · `second-wind` · **Operational**
- [ ] **Ricochete** · `ricochet` · **Operational**
- [ ] **Ritualista** · `ritualist` · **Operational**
- [x] **Robusto** · `tough` · **Incorporated** · O bônus já entra nos PV máximos.
- [ ] **Sábio** · `sage` · **Operational**
- [ ] **Sacrifício** · `selfless` · **Operational**
- [ ] **Saque Rápido** · `quick-draw` · **Operational**
- [x] **Segredo Arcano** · `magical-secret` · **Incorporated** · Feitiços mostra a magia aprendida, e Ataques mostra suas três opções de perícia (sem repetição da perícia de classe).
- [ ] **Sempre Preparado** · `resourceful` · **Operational**
- [ ] **Sentinela** · `sentinel` · **Operational**
- [ ] **Sexto Sentido** · `sixth-sense` · **Operational**
- [ ] **Sorte dos Ousados** · `favors-the-bold` · **Operational**
- [ ] **Superar Limites** · `limit-break` · **Operational**
- [ ] **Telepata** · `telepath` · **Operational**
- [x] **Treinamento Adicional** · `new-training` · **Grant** · O treino escolhido já aparece em Perícias.
- [ ] **Vigilância** · `vigilance` · **Operational**
- [ ] **Vigor Incansável** · `endless-stamina` · **Operational**
- [ ] **Visão Noturna** · `infravision` · **Operational** · Mantém o lembrete de visão no escuro na ficha de jogo.
- [ ] **Visão Verdadeira** · `witchsight` · **Operational**

## Traços de ancestralidade · 55 em 21 ancestralidades

### Anão

Concede Visão Noturna, Robusto.

- [x] **Duro Como Rocha** · `dwarf-tough` · **Grant** · A concessão já entra no cálculo dos PV máximos por Robusto.
- [x] **Noturno** · `darksight` · **Grant** · A regra continua no talento concedido Visão Noturna.
- [x] **Resiliência Anã** · `sturdy` · **Incorporated** · Resistências mostra as três situações que concedem Vantagem.

### Boreal

- [x] **Afinidade com o Gelo** · `affinity-frost-kindled` · **Incorporated** · Congelar e seu desconto ficam em Feitiços.
- [x] **Forma Glacial** · `frost-form` · **Incorporated** · Resistências já mostra a redução de Frio.

### Centauro

- [x] **Em Sintonia com a Natureza** · `one-with-nature` · **Grant** · O treino escolhido já aparece em Perícias.
- [ ] **Porte de Carga** · `burden-bearer` · **Operational** · Os Espaços aparecem no Inventário. As regras para servir de montaria permanecem aqui.
- [x] **Veloz** · `swift` · **Incorporated** · O bônus já entra nas Velocidades.

### Draconato

- [x] **Escamas** · `scale` · **Incorporated** · O bônus já entra no valor de Armadura.
- [x] **Resistência Dracônica** · `draconic-resilience` · **Incorporated** · Oculto quando Resistências mostra o elemento escolhido e a redução pela metade. Visível se essa escolha estiver pendente.
- [ ] **Sopro do Dragão** · `breath-attack` · **Operational**

### Dúplice

- [ ] **Lábia** · `beguiler` · **Operational**
- [ ] **Tomar a Forma** · `doppelgang` · **Operational**

### Elfo

- [x] **Afinidade Mágica** · `naturally-attuned` · **Incorporated** · Oculto quando Feitiços mostra o desconto e Ataques mostra a perícia do feitiço élfico. Visível enquanto essas escolhas estiverem pendentes.
- [x] **Aptidão Élfica** · `ascendancy` · **Grant** · Os treinos concedidos já aparecem em Perícias.
- [ ] **Visão Aguçada** · `elven-eyes` · **Operational**

### Goblin

Concede Visão Noturna, Mobilidade Tática.

- [x] **Ágil** · `nimble` · **Incorporated** · Reflexo já lembra a exceção de Desvantagem, e Mobilidade Tática continua na lista.
- [x] **Catador** · `scavenger` · **Incorporated** · A Vantagem contra Enjoado já aparece em Resistências.
- [x] **Noturno** · `darksight` · **Grant** · A regra continua no talento concedido Visão Noturna.

### Golem

- [x] **Corpo Construído** · `constructed-body` · **Incorporated** · O bônus já entra em Armadura e a imunidade a veneno aparece em Resistências.
- [ ] **Suscetível à Antimagia** · `antimagic-susceptible` · **Operational**
- [ ] **Vida Artificial** · `false-life` · **Operational**

### Grimalkin

Concede Reflexos Felinos.

- [x] **Garras** · `grimalkin-claws` · **Incorporated** · Escalada já aparece em Movimento e tamanho.
- [ ] **Noturno** · `darksight` · **Operational** · Traço direto; só fica oculto se a ficha também tiver Visão Noturna de outra fonte.
- [x] **Sempre de Pé** · `righting-reflex` · **Grant** · A regra continua no talento concedido Reflexos Felinos.

### Harpia

- [ ] **Canto Enfeitiçante** · `enthralling-song` · **Operational** · O feitiço aparece em Feitiços. O traço também explica que a voz serve como Foco.
- [ ] **Voo de Harpia** · `harpy-flight` · **Operational**

### Hobbit

Concede Mobilidade Tática.

- [x] **Ágil** · `nimble` · **Incorporated** · Reflexo já lembra a exceção de Desvantagem, e Mobilidade Tática continua na lista.
- [x] **Destemido** · `fearless` · **Incorporated** · A nota de Vontade informa quando repetir a falha e o limite de uma vez por teste.
- [x] **Sortudo** · `tricksy` · **Incorporated** · Oculto quando Descanso oferece o lembrete de +1 Sorte.

### Humano

Concede um talento elegível pela Aptidão.

- [x] **Alto Potencial** · `strong-potential` · **Grant** · O aumento já aparece em Atributos.
- [x] **Aptidão** · `aptitude` · **Grant** · O talento escolhido aparece na lista e o treino em Perícias.

### Ifrite

- [x] **Afinidade com o Fogo** · `affinity-flame-kindled` · **Incorporated** · Combustão e seu desconto ficam em Feitiços.
- [x] **Forma Flamejante** · `flame-form` · **Incorporated** · Resistências já mostra a redução de Fogo.

### Infernal

- [x] **Magia Abissal** · `abyssal-magics` · **Incorporated** · Oculto quando Feitiços mostra o desconto e Ataques mostra a perícia da conjuração. Visível enquanto essas escolhas estiverem pendentes.
- [ ] **Noturno** · `darksight` · **Operational** · Traço direto; só fica oculto se a ficha também tiver Visão Noturna de outra fonte.
- [x] **Resistência Diabólica** · `devilish-resilience` · **Incorporated** · Resistências mostra a base de dano do feitiço escolhido. A ajuda sobre o tipo esclarece que a redução vale só contra dano daquele feitiço. Visível se a escolha estiver pendente.

### Kobold

- [ ] **Armadilheiro** · `trap-craft` · **Operational**
- [ ] **Instinto de Matilha** · `pack-instincts` · **Operational**
- [ ] **Noturno** · `darksight` · **Operational** · Traço direto; só fica oculto se a ficha também tiver Visão Noturna de outra fonte.

### Lepus

- [ ] **Arranque** · `spry` · **Operational**
- [ ] **Salto Longo** · `jumper` · **Operational**
- [x] **Veloz** · `swift` · **Incorporated** · O bônus já entra nas Velocidades.

### Ondino

- [x] **Afinidade com a Água** · `affinity-water-kindled` · **Incorporated** · Hidrocinese e seu desconto ficam em Feitiços.
- [ ] **Aquático** · `aquatic` · **Operational**

### Orc

Concede Visão Noturna.

Concede uma escolha entre Brutamontes ou Burro de Carga.

- [x] **Força Bruta** · `beefy` · **Grant** · A escolha concede o talento correspondente, que recebe avaliação própria.
- [x] **Imponente** · `hulking` · **Incorporated** · Resistências indica o tamanho para Agarrar e Empurrar na forma normal.
- [x] **Noturno** · `darksight` · **Grant** · A regra continua no talento concedido Visão Noturna.

### Raijin

- [x] **Afinidade com a Eletricidade** · `affinity-spark-kindled` · **Incorporated** · Relâmpago e seu desconto ficam em Feitiços.
- [x] **Forma Elétrica** · `lightning-form` · **Incorporated** · Resistências já mostra a redução de Choque.

### Silfo

- [x] **Afinidade com o Ar** · `affinity-air-kindled` · **Incorporated** · Brisa e seu desconto ficam em Feitiços.
- [ ] **Corrente de Ar** · `jetstream` · **Operational**

### Slime

- [x] **Afinidade com o Ácido** · `affinity-acid-kindled` · **Incorporated** · Gosma e seu desconto ficam em Feitiços.
- [ ] **Amorfo** · `amorphous` · **Operational**
- [x] **Forma Corrosiva** · `corrosive-form` · **Incorporated** · Resistências já mostra a redução de Ácido.

## Talentos de classe · 114 em 19 classes

### Alquimista

Concede Mãos Rápidas.

- [ ] **Alquimia** · `alchemy` · **Operational** · nível 1
- [ ] **Catálise** · `catalyze` · **Operational** · nível 1
- [ ] **Eureca** · `alchemist-eureka` · **Operational** · nível 2
- [ ] **Potência** · `alchemist-potency` · **Operational** · nível 4
- [ ] **Mistura** · `alchemist-mix` · **Operational** · nível 6
- [ ] **Matéria-Prima** · `alchemist-prima-materia` · **Operational** · nível 10

### Arlequim

Concede Provocador.

- [x] **Arquétipo Híbrido** · `jester-hybrid` · **Incorporated** · nível 1 · As habilidades herdadas já usam o nível de Arlequim.
- [x] **Foice e Alaúde** · `jester-sickle-and-lute` · **Grant** · nível 1 · O talento escolhido tem entrada própria, e o outro aparece ao atingir o nível 6. Visível enquanto a escolha inicial estiver pendente.
- [ ] **Zombaria** · `jester-mockery` · **Operational** · nível 1
- [x] **Manobras Ardilosas** · `jester-tricky-maneuvers` · **Incorporated** · nível 2 · A nota de Reflexo já mostra o limiar de crítico calculado.
- [ ] **Maré de Sorte** · `jester-lucky-streak` · **Operational** · nível 4
- [x] **Aprimoramento de Foice e Alaúde** · `jester-sickle-lute-enhancement` · **Grant** · nível 6 · A segunda habilidade herdada tem entrada própria. Visível enquanto a escolha inicial estiver pendente.
- [ ] **Provocação Perfeita** · `jester-perfect-goad` · **Operational** · nível 8
- [x] **Grande Final** · `jester-finale` · **Grant** · nível 10 · A habilidade herdada tem entrada própria. Visível se a escolha do nível 10 estiver pendente.

**Habilidades herdadas pelo Arlequim**

- [ ] **Virtuoso** · `virtuoso` · **Operational** · nível 1 ou 6
- [ ] **Ataque Furtivo** · `sneak-attack` · **Operational** · nível 1 ou 6
- [ ] **Clímax** · `bard-climax` · **Operational** · opção no nível 10
- [ ] **Arma Letal** · `rogue-lethal-weapon` · **Operational** · versão do Arlequim para os dados do Ataque Furtivo · opção no nível 10

### Bárbaro

Concede Superar Limites.

- [ ] **Fúria** · `rage` · **Operational** · nível 1
- [ ] **Ira** · `wrath` · **Operational** · nível 1
- [ ] **Agressor** · `barbarian-aggressor` · **Operational** · nível 2 · O bônus normal entra em Velocidades. O dobro na primeira rodada merece lembrete.
- [ ] **Dilacerar** · `barbarian-rip-and-tear` · **Operational** · nível 4
- [ ] **Sede de Sangue** · `barbarian-bloodthirsty` · **Operational** · nível 6
- [ ] **Rancor** · `barbarian-rancor` · **Operational** · nível 10

### Bardo

Concede um talento pela Versatilidade.

- [x] **Versatilidade** · `well-versed` · **Grant** · nível 1 · A seleção de talentos já aplica a dispensa dos pré-requisitos de atributo.
- [ ] **Virtuoso** · `virtuoso` · **Operational** · nível 1
- [ ] **Afinação Perfeita** · `bard-overtuned` · **Operational** · nível 2
- [ ] **Audácia** · `bard-audacity` · **Operational** · nível 4
- [ ] **Aprecie o Silêncio** · `bard-enjoy-the-silence` · **Operational** · nível 6 · Resistências lista a Vantagem. A exceção contra efeitos que exigem ser ouvidos não aparece ali.
- [ ] **Clímax** · `bard-climax` · **Operational** · nível 10

### Bruxa

Concede um talento com treino em Misticismo pela Magia Oculta.

- [x] **Magia Oculta** · `occultist` · **Incorporated** · nível 1 · O talento escolhido e os valores de conjuração já aparecem na ficha.
- [ ] **Malefício** · `hex` · **Operational** · nível 1
- [ ] **Contracorrente** · `witch-widdershins` · **Operational** · nível 2
- [ ] **Rancor** · `witch-grudge-bearer` · **Operational** · nível 4
- [ ] **Vínculo de Almas** · `witch-soul-link` · **Operational** · nível 6
- [ ] **Crueldade** · `witch-misery-business` · **Operational** · nível 10

### Caçador

Concede um talento com treino em Sobrevivência pelo Mestre da Sobrevivência.

- [ ] **Marca do Caçador** · `hunters-mark` · **Operational** · nível 1
- [ ] **Mestre da Sobrevivência** · `survivalist` · **Operational** · nível 1
- [ ] **Andarilho** · `hunter-rover` · **Operational** · nível 2 · Os modos e a velocidade aparecem na ficha. A exceção para terreno difícil ao caminhar ainda merece lembrete.
- [ ] **Precisão Letal** · `hunter-lethal-precision` · **Operational** · nível 4
- [ ] **Instinto Assassino** · `hunter-killer-instinct` · **Operational** · nível 6
- [ ] **Predador Supremo** · `hunter-apex-predator` · **Operational** · nível 10

### Cavaleiro Arcano

Concede Mago de Batalha.

- [ ] **Arma Imbuída** · `enspell` · **Operational** · nível 1
- [x] **Magia Arcana** · `arcanum` · **Incorporated** · nível 1 · A conjuração já está na ficha, e Mago de Batalha aparece como talento concedido.
- [ ] **Aparar Feitiço** · `magus-spell-parry` · **Operational** · nível 2
- [ ] **Surto Arcano** · `magus-arcane-surge` · **Operational** · nível 4 · A calculadora oferece o desconto em Imbuir. O talento explicita o limite de uma vez por rodada.
- [ ] **Fluxo Esotérico** · `magus-esoteric-flow` · **Operational** · nível 6
- [ ] **Espada e Feitiçaria** · `magus-sword-sorcery` · **Operational** · nível 10

### Clérigo

Concede Cura Aprimorada.

- [ ] **Cura Radiante** · `radiant-healer` · **Operational** · nível 1
- [x] **Magia Divina** · `theurgy` · **Incorporated** · nível 1 · A perícia, os feitiços, a Mana e o limite de conjuração já estão na ficha.
- [ ] **Cura Excedente** · `luminary-overheal` · **Operational** · nível 2
- [ ] **Cura de Aflições** · `luminary-ever-cure` · **Operational** · nível 4
- [ ] **Reviver** · `luminary-revivify` · **Operational** · nível 6
- [ ] **Doador de Vida** · `luminary-life-giver` · **Operational** · nível 10

### Dançarino

Concede Passar a Rasteira.

- [ ] **Passo Inspirador** · `step-up` · **Operational** · nível 1
- [x] **Pés Ligeiros** · `footloose` · **Incorporated** · nível 1 · Reflexo já indica os dois d20, e Passar a Rasteira aparece separadamente.
- [ ] **Esquiva** · `dancer-evasive` · **Operational** · nível 2
- [ ] **Cativar** · `dancer-captivator` · **Operational** · nível 4
- [ ] **Ritmo Imparável** · `dancer-don-t-stop-me-now` · **Operational** · nível 6
- [ ] **Passo Duplo** · `dancer-double-time` · **Operational** · nível 10

### Druida

Concede Metamorfo.

- [ ] **Forma Selvagem** · `feral-shift` · **Operational** · nível 1
- [x] **Magia Primal** · `primal-mystic` · **Incorporated** · nível 1 · A perícia, os feitiços, a Mana e o limite de conjuração já estão na ficha.
- [ ] **Tempestade Interior** · `druid-tempest-within` · **Operational** · nível 2
- [ ] **Selvageria** · `druid-savagery` · **Operational** · nível 4
- [ ] **Soltar a Fera** · `druid-beast-mode` · **Operational** · nível 6
- [ ] **Força da Natureza** · `druid-force-of-nature` · **Operational** · nível 10

### Feiticeiro

Concede Magia Explosiva.

- [x] **Magia Inata** · `glamour` · **Incorporated** · nível 1 · A perícia, os feitiços, a Mana e o limite de conjuração já estão na ficha.
- [ ] **Sacrifício Vital** · `tap` · **Operational** · nível 1
- [ ] **Conjuração Rápida** · `sorcerer-quickening` · **Operational** · nível 2
- [ ] **Atirador de Feitiços** · `sorcerer-spell-slinger` · **Operational** · nível 4 · O dado maior aparece na calculadora e o limiar de resistência tem nota. O crítico de conjuração ainda precisa de lembrete.
- [ ] **Feitiço Gêmeo** · `sorcerer-twinned-spell` · **Operational** · nível 6
- [ ] **Poder Avassalador** · `sorcerer-overpowered` · **Operational** · nível 10

### Guerreiro

Concede um talento com o treino de combate aplicável pelo Estilo de Combate.

- [x] **Estilo de Combate** · `fighting-style` · **Grant** · nível 1 · As escolhas registradas têm entradas próprias. Visível se faltar um Estilo de Combate concedido.
- [ ] **Ímpeto** · `momentum` · **Operational** · nível 1
- [x] **Valor** · `fighter-valor` · **Incorporated** · nível 2 · O limiar reduzido aparece nos ataques e em Resistências.
- [ ] **Pronto para a Batalha** · `fighter-muster-for-battle` · **Operational** · nível 6
- [ ] **Pressão** · `fighter-harrying` · **Operational** · nível 10

### Ladino

Concede Sempre Preparado.

- [ ] **Ataque Furtivo** · `sneak-attack` · **Operational** · nível 1
- [ ] **Infiltrador** · `infiltrator` · **Operational** · nível 1
- [ ] **Esquiva** · `rogue-evasive` · **Operational** · nível 2
- [ ] **Talento Natural** · `rogue-knack` · **Operational** · nível 4
- [ ] **Manobra Furtiva** · `rogue-agile-maneuver` · **Operational** · nível 6
- [ ] **Arma Letal** · `rogue-lethal-weapon` · **Operational** · nível 10

### Mago

Concede Rato de Biblioteca.

- [x] **Conjuração Arcana** · `spellcaster` · **Incorporated** · nível 1 · A perícia, os feitiços, a Mana e o limite de conjuração já estão na ficha.
- [ ] **Mestre dos Grimórios** · `page-master` · **Operational** · nível 1
- [ ] **Mente Múltipla** · `wizard-manifold-mind` · **Operational** · nível 2
- [ ] **Esculpir Feitiço** · `wizard-sculpt-spell` · **Operational** · nível 4 · A calculadora aplica o desconto. O talento conserva o valor e a condição de amplificar a Entrega.
- [ ] **Disciplina Extracurricular** · `wizard-extracurricular` · **Operational** · nível 6
- [ ] **Arquimago** · `wizard-archwizard` · **Operational** · nível 10

### Mercador

Concede Mãos Rápidas.

- [x] **Bolsos Fundos** · `deep-pockets` · **Incorporated** · nível 1 · O Inventário já aplica os Espaços e a lista mostra Mãos Rápidas.
- [ ] **Transmutação Mercantil** · `gold-sink` · **Operational** · nível 1
- [ ] **Em Alta** · `merchant-line-goes-up` · **Operational** · nível 2
- [ ] **Mãos de Diamante** · `merchant-diamond-hands` · **Operational** · nível 4
- [ ] **Oportunista** · `merchant-opportunist` · **Operational** · nível 6
- [ ] **Toque de Midas** · `merchant-midas-touch` · **Operational** · nível 10

### Paladino

Concede Mago de Batalha.

- [ ] **Aura Sagrada** · `nimbus` · **Operational** · nível 1
- [x] **Magia do Juramento** · `righteous` · **Incorporated** · nível 1 · A conjuração já está na ficha, e Mago de Batalha aparece como talento concedido.
- [ ] **Imposição de Mãos** · `revelator-lay-on-hands` · **Operational** · nível 2
- [ ] **Aura Exemplar** · `revelator-paragon-s-aura` · **Operational** · nível 4
- [ ] **Determinação Divina** · `revelator-divine-resolve` · **Operational** · nível 6 · Resistências lista as imunidades. A remoção de estados por Imposição de Mãos continua no talento.
- [ ] **Graça Divina** · `revelator-holy-diver` · **Operational** · nível 10

### Pistoleiro

Concede Saque Rápido.

- [ ] **Mira Letal** · `deadeye` · **Operational** · nível 1
- [ ] **Tiro Defensivo** · `shooting-irons` · **Operational** · nível 1
- [ ] **Remédio Amargo** · `gunslinger-bad-medicine` · **Operational** · nível 2
- [ ] **Fibra** · `gunslinger-grit` · **Operational** · nível 4
- [ ] **Na Cabeça** · `gunslinger-headshot` · **Operational** · nível 6
- [ ] **Duelo ao Meio-Dia** · `gunslinger-high-noon` · **Operational** · nível 10

### Pugilista

Concede Punhos de Ferro.

- [ ] **Arte dos Punhos** · `fisticuffs` · **Operational** · nível 1
- [ ] **Desvia e Devolve** · `rope-a-dope` · **Operational** · nível 1
- [ ] **Golpe Demolidor** · `pugilist-haymaker` · **Operational** · nível 2
- [ ] **Coragem** · `pugilist-moxie` · **Operational** · nível 4
- [x] **Campeão** · `pugilist-title-holder` · **Incorporated** · nível 6 · Ataques mostra o dado de Briga e em quais resultados ele explode. Se nenhum ataque exibido usa o benefício, a regra permanece em Talentos.

### Vanguarda

Concede Protetor.

- [ ] **Baluarte** · `stalwart` · **Operational** · nível 1
- [ ] **Controle de Campo** · `crowd-control` · **Operational** · nível 1
- [ ] **Muralha** · `vanguard-wall` · **Operational** · nível 2 · O dano aparece em Ataques. O aumento de tamanho ao Empurrar também importa.
- [x] **Indestrutível** · `vanguard-indestructible` · **Incorporated** · nível 4 · Ataques já incorpora o bônus de dano nas armas com Defesa.
- [ ] **Titã Blindado** · `vanguard-armored-titan` · **Operational** · nível 6
- [ ] **Força Implacável** · `vanguard-force-unrelenting` · **Operational** · nível 10
