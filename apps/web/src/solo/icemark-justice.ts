import type { Text } from './catalog'

export const justiceTitle: Text = ['Fazer justiça contra um criminoso', 'Bring a criminal to justice']

// Icemark p. 239. The four d10 are independent columns in this order.
const prefixes = ['Var', 'Mur', 'Sar', 'Dor', 'Yg', 'Har', 'Ler', 'Tor', 'Krith', 'Mara']
const middles = ['Cold', 'Crow', 'One', 'Blood', 'Shadow', 'Frost', 'Bone', 'Black', 'Iron', 'Whisper']
const endings = ['hand', 'scar', 'eye', 'tongue', 'fang', 'mark', 'cloak', 'heart', 'skull', 'veil']
const crimes: readonly Text[] = [
  ['Abandonava as vítimas no gelo depois dos ataques.', 'Left their victims in the ice after each attack.'],
  ['Abandonou o contrabando para cometer assassinatos.', 'Turned from smuggling to assassination.'],
  ['Vendeu a própria guarnição em troca de moedas.', 'Sold out their own garrison for coin.'],
  ['Matou os integrantes de uma caravana inteira.', 'Killed the members of an entire caravan.'],
  ['Coleciona troféus das vítimas e os carrega no manto.', 'Keeps trophies from their victims on their cloak.'],
  ['Captura viajantes e os vende aos skulkrins.', 'Captures travelers and sells them to the Skulkrins.'],
  ['Desertou da fronteira e repassou segredos ao inimigo.', 'Deserted the border guard and disclosed secrets to the enemy.'],
  ['A ordem veio do senhor local. A Guarda mantém a acusação em sigilo.', 'The local lord gave the order. The guardhouse keeps the charge secret.'],
  ['Ataca quem se aproxima do esconderijo, sem distinção.', 'Attacks anyone who approaches the hideout.'],
  ['Está reunindo um bando para atacar fortalezas do reino.', 'Is raising a gang to attack strongholds across the realm.'],
]

export function justiceWarrant(faces: readonly number[]) {
  if (faces.length !== 4 || faces.some(face => !Number.isInteger(face) || face < 1 || face > 10)) return
  const [first, middle, last, crime] = faces.map(face => face - 1)
  return { name: prefixes[first!] + ' ' + middles[middle!] + endings[last!], crime: crimes[crime!]!, faces: [...faces] }
}
