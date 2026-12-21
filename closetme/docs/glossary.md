# Glossário de Domínio - ClosetMe

Este documento estabelece a equivalência oficial entre os termos de negócio exibidos na interface em português do Brasil (pt-BR) e os identificadores utilizados no código e no banco de dados em inglês (en-US).

---

## Tabela de Equivalências

| Termo na Interface (pt-BR) | Identificador no Código (en-US) | Tipo / Tabela | Descrição / Contexto |
| :--- | :--- | :--- | :--- |
| **Peça** | `garment` | `Garment` / tabela `garments` | Item individual cadastrado no guarda-roupa. |
| **Look** | `outfit` | `Outfit` / tabelas `outfits` e `outfit_garments` | Combinação de peças gerada para uma ocasião e estilo. |
| **Guarda-roupa** | `wardrobe` | Rota `(tabs)/wardrobe` | Coleção de peças do usuário. |
| **Ocasião** | `occasion` | `Occasion` | Momento de uso do look (trabalho, passeio, estudo). |
| **Estilo** | `style` | `GarmentStyle` | Identidade visual da peça ou look (casual, elegante, esportivo, minimalista, criativo). |
| **Estação** | `seasons` | `GarmentSeason[]` | Climas recomendados (verão, inverno, meia-estação), um ou mais; ou só todo ano. |
| **Categoria** | `category` | `GarmentCategory` | Tipo estrutural (parte de cima, parte de baixo, peça inteira, calçado, acessório). |
| **Cor** | `colors` | `GarmentColor[]` | Uma a três cores da peça; a primeira é a predominante. |
| **Provador Virtual** | *Virtual Fitting* | `OverlayCanvas` | Tela onde a pessoa coloca as fotos das peças sobre uma foto dela e ajusta posição, tamanho e giro. |

---

## Regras de Nomenclatura no Código
* **Nomes de variáveis, funções, tipos e arquivos:** sempre em inglês (`garmentService`, `useOutfits`, `categoryOrder`).
* **Rótulos, alertas, mensagens de erro e textos da interface:** sempre em português do Brasil ("Minhas peças", "Look sugerido", "Salvar peça").