import { Info } from 'lucide-react'
import { LibraryHeader } from './LibraryHeader'
import { useT } from './language'

function RuleParagraph({ text }: { text: string }) {
  return <p>{text.split(/\*\*(.+?)\*\*/g).map((part, index) =>
    index % 2 === 0 ? part : <strong key={index}>{part}</strong>
  )}</p>
}

export function About({ title }: { title: string }) {
  const t = useT()
  return <main className="library-page" id="sobre" tabIndex={-1}>
    <LibraryHeader title={title} icon={<Info size={23} />} />
    <div className="about-copy">
      <p>{t('Vagabond é um RPG de mesa de fantasia pulp criado por', 'Vagabond is a pulp fantasy tabletop RPG by')}{' '}
        <strong>Taron “Indestructoboy” Pounds</strong>.{' '}
        {t('Inspirado em histórias de espada e feitiçaria, o jogo traz combates rápidos, vilões megalomaníacos e masmorras cheias de surpresas e tesouros. As regras básicas são fáceis de aprender, e há espaço para criar um herói que jogue do seu jeito.',
          'Inspired by sword-and-sorcery stories, the game features fast combat, power-hungry villains, and dungeons full of surprises and treasure. The basic rules are easy to learn, with plenty of room to build a hero who suits the way you like to play.')}
      </p>
      <section aria-labelledby="sobre-como-jogar">
        <h2 id="sobre-como-jogar">{t('Um Núcleo Simples e Ágil', 'A Simple, Fast-Moving Core')}</h2>
        <RuleParagraph text={t('Quando há risco e o resultado é incerto, role **1d20**. Para passar no teste, iguale ou supere o valor da **perícia** na ficha. Esse valor é a **dificuldade** do teste, então quanto menor o número, melhor você é naquela perícia.',
          'When there’s a risk and the outcome is uncertain, roll **1d20**. To pass the check, meet or beat the number listed for the **skill** on your sheet. That number is the check’s **Difficulty**, so a lower number means you’re better at the skill.')} />
        <RuleParagraph text={t('A ficha subtrai de 20 o **atributo** ligado à perícia. Se você tiver **treino**, ela dobra o atributo antes de subtrair. Com **Destreza** 5, por exemplo, a dificuldade de **Furtividade** é 15 sem treino e 10 com treino.',
          'The sheet subtracts the skill’s **Stat** from 20. If you’re **Trained**, it doubles the Stat before subtracting. With **Dexterity** 5, for example, the Difficulty for **Sneak** is 15 untrained or 10 when Trained.')} />
        <RuleParagraph text={t('Com **Vantagem**, como ao atacar um inimigo **Vulnerável**, some **1d6**. Com **Desvantagem**, como ao atacar às cegas, subtraia **1d6**. Um **20 natural** é um **crítico** e pode render **Sorte**, dano extra ou uma **ação** ao se defender. Você pode gastar 1 ponto de **Sorte** para ganhar **Vantagem** ou rolar de novo um dado seu antes de resolver a jogada.',
          'With **Favor**, such as when attacking a **Vulnerable** enemy, add **1d6**. With **Hinder**, such as when attacking blindly, subtract **1d6**. A **natural 20** is a **Crit** and can grant **Luck**, extra damage, or an **Action** on a **Save**. You can spend 1 **Luck** to gain **Favor** or reroll one of your dice before the roll is resolved.')} />
        <RuleParagraph text={t('Os jogadores rolam tanto para atacar quanto para se defender. Os heróis compartilham um **turno** e podem intercalar suas **ações** e **movimentos**, sem rolar iniciativa nem usar ações bônus. No turno dos inimigos, o mestre se orienta pelas fichas das criaturas.',
          'Players roll both to attack and to defend. The heroes share a **turn** and can interleave their **Actions** and **Moves** without initiative rolls or bonus actions. On the enemies’ turn, the GM uses the creatures’ stat blocks.')} />
      </section>
      <section aria-labelledby="sobre-personalizacao-e-magia">
        <h2 id="sobre-personalizacao-e-magia">{t('Profunda e Personalizável', 'Deep and Customizable')}</h2>
        <RuleParagraph text={t('Desde o nível 1, você pode combinar **habilidades ancestrais**, **de classe** e **gerais** para criar seu herói. Uma **harpia pugilista** pode entrar na briga voando. Um **anão alquimista** pode abrir caminho com um frasco explosivo.',
          'From level 1, you can combine **ancestry traits**, **class features**, and **perks** to create your hero. A **harpy pugilist** might fly into the fray. A **dwarven alchemist** might clear the way with an explosive flask.')} />
        <RuleParagraph text={t('Essa liberdade vale também para a magia. Moldar um feitiço lembra as dobras de Avatar. Com **Combustão**, você pode atear fogo com um **toque**, lançar chamas **à distância** ou espalhá-las em **cone**. Também pode **imbuir** uma arma ou preparar um **glifo**. Uma conjuração por toque pode custar zero **Mana**. Conforme o feitiço, você pode gastar **Mana** para ampliar a área, aumentar o dano ou intensificar o efeito.',
          'That flexibility carries over to magic. Shaping a spell is a little like bending in Avatar. With **Burn**, you can light something on fire by **touch**, send flames at a **distant** target, or spread them in a **cone**. You can also **imbue** a weapon or prepare a **glyph**. Casting by touch can cost zero **Mana**. Depending on the spell, you can spend **Mana** to expand the area, increase the damage, or strengthen the effect.')} />
        <RuleParagraph text={t('Com **Metamorfose**, até uma patrulha de goblins pode virar um galinheiro. Se os goblins estiverem dentro da área, basta ter **Mana** suficiente e passar no **teste de conjuração**. E nem falamos dos **Feitiços** e das **Habilidades** de suporte e utilidade, que mudam sua forma de explorar o ambiente. Combinações inusitadas de **Habilidades**, **Relíquias** e **Feitiços** podem virar um calabouço literalmente de cabeça pra baixo e soluções absurdas são, muitas vezes, as melhores.',
          '**Polymorph** can turn an entire goblin patrol into a chicken coop. Once the goblins are within the area, you just need enough **Mana** and a successful **Cast Check**. And that’s before you get to the support and utility **spells** and **perks** that change how you explore. An unexpected combination of **perks**, **relics**, and **spells** can literally turn a dungeon upside down. Sometimes the most absurd solution is the best one.')} />
      </section>
      <div className="about-footer">
        <a href="https://landoftheblind.myshopify.com/">{t('Livro oficial na Land of the Blind', 'Official rulebook at Land of the Blind')}</a>
        <p className="quiet">{t('Edição consultada pela ficha', 'Ruleset used by this sheet')} · Core Rulebook v3 Alpha 5</p>
      </div>
    </div>
  </main>
}
