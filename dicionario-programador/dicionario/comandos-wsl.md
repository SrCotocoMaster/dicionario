# Comandos Configurados — WSL Ubuntu

---

## Comandos Linux Básicos

```bash
clear               # Limpa o terminal
pwd                 # Mostra o diretório atual
ls                  # Lista arquivos e pastas
ls -la              # Lista detalhado (incluindo ocultos)
cd <pasta>          # Navega para uma pasta
cd ..               # Volta uma pasta
cd ~                # Vai para o home
mkdir <nome>        # Cria uma pasta
touch <arquivo>     # Cria um arquivo vazio
rm <arquivo>        # Remove um arquivo
rm -rf <pasta>      # Remove uma pasta e seu conteúdo
cp <origem> <dest>  # Copia arquivo/pasta
mv <origem> <dest>  # Move ou renomeia
sudo apt update              # Atualiza lista de pacotes
sudo apt install <pacote>    # Instala um pacote
sudo apt remove <pacote>     # Remove um pacote
sudo apt upgrade             # Atualiza todos os pacotes
```

---

## Node.js (v22.22.1) + npm (9.2.0)

Runtime JavaScript baseada no V8.

```bash
node script.js          # Executa um arquivo JS
node -e "console.log('oi')"  # Executa código inline
node -v                 # Versão do Node
```

```bash
npm init -y             # Inicia um projeto (package.json)
npm install <pacote>    # Instala uma dependência
npm install -g <pacote> # Instala globalmente
npm run <script>        # Executa script do package.json
npm start               # Atalho para npm run start
npm test                # Atalho para npm run test
npx <pacote>            # Executa pacote sem instalá-lo
npm audit  # Verifica vulnerabilidades
```

---

## Python (3.14.4)

Linguagem de uso geral.

```bash
python3 script.py       # Executa um arquivo Python
python3 -c "print('oi')"  # Executa código inline
python3 -m venv .venv   # Cria ambiente virtual
source .venv/bin/activate  # Ativa o ambiente virtual
pip3 install <pacote>   # Instala pacote Python
pip3 list               # Lista pacotes instalados
pip3 freeze > req.txt   # Exporta dependências
```

---

## Git (2.53.0)

Controle de versão distribuído.

```bash
git init                # Inicia repositório
git clone <url>         # Clona repositório remoto
git add .               # Adiciona tudo à staging
git commit -m "msg"     # Cria commit
git push                # Envia commits para remoto
git pull                # Puxa atualizações do remoto
git status              # Mostra estado atual
git log --oneline       # Histótico resumido
git branch              # Lista branches
git checkout -b <nome>  # Cria e muda para nova branch
git merge <branch>      # Faz merge de outra branch
git stash               # Guarda modificações temporariamente
```

---

## Docker (29.6.0)

Plataforma de conteinerização.

```bash
docker ps               # Lista containers rodando
docker ps -a            # Lista todos containers
docker images           # Lista imagens baixadas
docker pull <imagem>    # Baixa uma imagem
docker run <imagem>     # Roda um container
docker run -it <imagem> # Roda modo interativo
docker stop <id>        # Para um container
docker rm <id>          # Remove um container
docker rmi <imagem>     # Remove uma imagem
docker exec -it <id> sh # Acessa shell do container
docker compose up       # Sobe serviços com docker-compose
docker logs <id>        # Vê logs do container
```

---

## Tmux (3.6)

Multiplexador de terminal.

```bash
tmux new -s <nome>      # Cria nova sessão
tmux attach -t <nome>   # Anexa a uma sessão
tmux ls                 # Lista sessões ativas
tmux kill-session -t <nome>  # Mata sessão
```

Atalhos internos (prefixo `Ctrl+b`):

| Atalho        | Ação                    |
|---------------|-------------------------|
| `Ctrl+b %`    | Divide verticalmente    |
| `Ctrl+b "`    | Divide horizontalmente  |
| `Ctrl+b setas`| Navega entre painéis    |
| `Ctrl+b c`    | Nova aba                |
| `Ctrl+b n/p`  | Próxima/aba anterior    |
| `Ctrl+b d`    | Desanexar da sessão     |

---

## Nano (8.7.1)

Editor de terminal simples.

```bash
nano arquivo.txt        # Abre/edita arquivo
nano -l arquivo.txt     # Abre com numeração de linhas
```

Atalhos internos:

| Atalho              | Ação                |
|---------------------|---------------------|
| `Ctrl+O` + Enter    | Salvar              |
| `Ctrl+X`            | Sair                |
| `Ctrl+W`            | Buscar texto        |
| `Ctrl+K`            | Recortar linha      |
| `Ctrl+U`            | Colar               |
| `Ctrl+G`            | Ajuda               |

---

## VS Code (1.125.1)

Editor de código com integração WSL.

```bash
code .                 # Abre diretório atual no VS Code
code arquivo.txt       # Abre arquivo específico
code --new-window .    # Abre em nova janela
code --install-extension <id>  # Instala extensão
code --list-extensions         # Lista extensões
code --uninstall-extension <id>  # Remove extensão
```

---

## Opencode (1.17.8)

Assistente de engenharia de software no terminal.

```bash
opencode                       # Inicia sessão interativa (TUI)
opencode --version             # Mostra versão
opencode -p "sua pergunta"    # Non-interactive: resposta no stdout
opencode run "sua pergunta"   # Non-interactive (recomendado)
opencode run --thinking "msg" # Mostra blocos de raciocínio
opencode run -q "msg"         # Modo quiet (sem spinner)
opencode run --format json "msg"  # Resposta em JSON
opencode run --attach http://localhost:4096 "msg"  # Anexa a servidor headless
opencode serve                # Inicia servidor headless
opencode --help               # Ajuda com todos os comandos
```

---

## Utilitários

### curl
Transferência de dados via URL.
```bash
curl https://api.github.com/users/octocat  # GET simples
curl -o arquivo.zip https://exemplo.com/arq  # Baixar arquivo
curl -X POST -d '{"nome":"Joao"}' -H "Content-Type: application/json" https://api.exemplo.com #comentario
```

### wget
Download de arquivos.
```bash
wget https://exemplo.com/arquivo.zip       # Baixar arquivo
wget -O nome.zip https://exemplo.com/arq   # Salvar com outro nome
wget -r https://exemplo.com/pasta/         # Download recursivo
```

### snap
Gerenciamento de pacotes Snap.
```bash
snap find <pacote>    # Busca pacote
snap install <pacote> # Instala pacote
snap list             # Lista snaps instalados
snap remove <pacote>  # Remove pacote
```
