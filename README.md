# www.hictorvugo.com.br

Portfólio estático bilíngue de Victor Hugo Sanches, publicado em
[www.hictorvugo.com.br](https://www.hictorvugo.com.br/).

## Estrutura

- `index.html`: página principal em português.
- `index-en.html`: página principal em inglês.
- `projetos.config.json`: seções e projetos. É o único arquivo a editar.
- `projetos/`: páginas geradas pelo build (não edite à mão).
- `scripts/build-projetos.mjs`: busca os dados do GitHub e gera as páginas.
- `scripts/projetos.js`: busca, filtros e ordenação das listas.
- `dados/github.json`: última cópia dos dados do GitHub, usada se a API falhar.
- `assets/`: imagens, identidade visual e currículo.
- `scripts/portfolio.js`: interações, galerias e diálogos compartilhados.
- `css/shell.css`: identidade compartilhada (cores, tipografia, navegação).
- `css/projetos.css`: seções, listas e páginas de projeto.
- `css/home.css`: páginas principais, carregado depois de `shell.css`.
- `styles.css`: ponto de entrada dos estilos das páginas de projeto.
- `css/foundation.css` e `css/portfolio.css`: base das páginas de projeto.
- `css/project-detail.css`: carrossel de telas e lightbox.
- `css/detail-premium.css`: acabamento visual das páginas de projeto.

Os imports de `styles.css` devem permanecer na ordem atual, pois cada camada
refina a anterior pela cascata.

## Desenvolvimento

Sirva a pasta com um servidor HTTP local:

```powershell
python -m http.server 8000
```

## Projetos

```powershell
npm ci
npm run build          # busca o GitHub e gera as páginas
npm run build:offline  # usa só os dados salvos
```

Para adicionar um projeto, inclua um item em `projetos` no
`projetos.config.json`, rode `npm run build` e publique os arquivos gerados:

```json
{
  "slug": "meu-projeto",
  "secoes": ["sistemas"],
  "repo": "nome-do-repositorio",
  "nome": { "pt": "Meu projeto", "en": "My project" },
  "descricao": { "pt": "O que ele faz.", "en": "What it does." },
  "tecnologias": ["React"]
}
```

- Obrigatórios: `slug`, `secoes`, `nome` e `repo` (ou `"privado": true`).
- Opcionais: `descricao`, `linguagem`, `demo` (`false` esconde o link), `status`
  (`ativo`, `desativado`, `desenvolvimento`), `problema`, `solucao`, `papel`,
  `tecnologiasDetalhe`, `entregas`, `destaques`, `arquitetura`, `imagens` e
  `enderecosAntigos` (gera redirecionamento).
- `"destaque": true` fixa o projeto no topo da lista; com `capa` (imagem), ele também aparece na home. `resultados` é uma lista de `{ "valor", "texto" }`. `processo` lista as etapas, com `{ "titulo", "texto" }`.
- `logo`: `{ "arquivo", "alt", "preencher" }`. Sem ele, aparece o logo da primeira seção. `"preencher": true` ocupa o quadro inteiro.
- O que estiver na configuração vale mais que o dado do GitHub.
- A primeira seção da lista define o endereço do projeto.
- Projeto privado só aparece se for incluído aqui, e nunca recebe link de código.
- `"oculto": true` tira o projeto do site e mantém os textos salvos no arquivo. Para voltar, apague a linha e rode o build.
- Repositórios em `ignorar` não aparecem nem geram aviso.

## Imagem de compartilhamento

Para gerar novamente a imagem de compartilhamento social:

```powershell
npm ci
npm run generate:og
```

## Contato

- [Email](mailto:sawxor@icloud.com)
- [LinkedIn](https://www.linkedin.com/in/victor-hugo-sanches-4a6716290/)
- [GitHub](https://github.com/Sawxor19)

## Currículos e imagem de prévia

- `npm run build:curriculo` gera os dois PDFs. Os textos ficam em `scripts/build-curriculo.mjs`.
- `npm run generate:og` gera as imagens de prévia do link a partir de `og.html`.

## Como adicionar uma tecnologia

1. Salve o ícone, de uma cor só, em `assets/tecnologias/nome.svg`.
2. Inclua `{ "nome": "Nome", "icone": "nome" }` no grupo certo de `tecnologias.config.json`.
3. Rode `npm run build`.

A lista `principais` define os ícones maiores do topo.

Ícones: Simple Icons (CC0), Devicon (MIT) e símbolos genéricos próprios. As marcas pertencem aos respectivos donos.
