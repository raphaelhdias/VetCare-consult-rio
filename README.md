# VetCare — Sistema de Gestão para Clínica Veterinária & Atendimento Domiciliar

Sistema web completo desenvolvido em **Next.js (App Router)**, **TypeScript** e **Tailwind CSS**, com banco de dados **PostgreSQL no Supabase** e hospedagem no **Netlify**, para consultórios veterinários e atendimento domiciliar.

## Módulos

- **Painel do Dia**: resumo de atendimentos (consultório e domiciliar), caixa do dia/mês, internações ativas e alertas de vacinas e estoque.
- **Agenda & Domicílio**: agendamentos por data e modalidade, cálculo de taxa de deslocamento e link direto do endereço no Google Maps.
- **Tutores & Pacientes (Pets)**: cadastro completo de tutores (com endereço e ponto de referência) e pets (espécie, raça, peso, castração, microchip e alergias).
- **Prontuário Eletrônico, Vacinas & Receituário**: anamnese, sinais vitais, histórico clínico, carteira vacinal com baixa automática no estoque e emissão de receituário imprimível.
- **Internação & Cirurgias**: controle de baias/gatário, evoluções clínicas e checklist pré-operatório cirúrgico.
- **Estoque & Farmácia**: controle de lotes, validade, estoque mínimo e movimentações.
- **Financeiro & PDV**: ponto de venda para serviços e produtos (com baixa automática do estoque), fluxo de caixa e despesas.
- **Configurações**: dados da clínica, veterinário(a) responsável, CRMV e taxa padrão de deslocamento.

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Interface | Next.js 16 (App Router), React 19, Tailwind CSS 4, lucide-react |
| API | Rotas da API do Next.js (`src/app/api`) |
| Banco de dados | PostgreSQL no Supabase, acessado com o driver [`postgres`](https://github.com/porsager/postgres) |
| Hospedagem | Netlify (adaptador oficial do Next.js) |

## Estrutura do projeto

```
src/
  app/            páginas (agenda, pacientes, prontuario, ...) e rotas da API (app/api)
  components/     layout e menu lateral (AppShell)
  lib/
    db.ts         conexão com o Supabase e criação automática das tabelas
    schema.ts     estrutura das tabelas (igual a supabase/schema.sql)
    seed.ts       dados de exemplo inseridos na primeira execução
    api-utils.ts  respostas da API e datas no fuso de Brasília
supabase/
  schema.sql      script das tabelas, para consulta ou execução manual
netlify.toml      configuração de build do Netlify
.env.example      modelo da variável de ambiente com a conexão do banco
```

Na primeira vez que o sistema acessa o banco, as tabelas são criadas e os dados de exemplo são inseridos automaticamente. Não é preciso rodar nenhum script no Supabase.

---

## Passo a passo para publicar

### 1. Criar o banco no Supabase

1. Crie uma conta em [supabase.com](https://supabase.com) e clique em **New project**.
2. Dê um nome (ex.: `vetcare`), defina uma **senha do banco** (guarde-a) e escolha a região **South America (São Paulo)**.
3. Com o projeto criado, clique em **Connect** no topo da página, abra **Connection String** e copie a opção **Transaction pooler** (porta `6543`).
4. Na string copiada, troque `[YOUR-PASSWORD]` pela senha do banco. Se a senha tiver caracteres especiais (`@`, `#`, `/`...), prefira uma senha só com letras e números para evitar problemas na URL.

### 2. Rodar no seu computador

Pré-requisito: [Node.js](https://nodejs.org) 20 ou mais recente.

1. Copie o arquivo `.env.example` para um novo arquivo chamado `.env.local`.
2. Em `.env.local`, cole a connection string do passo 1 em `DATABASE_URL`.
3. No terminal, dentro da pasta do projeto:

```bash
npm install
npm run dev
```

4. Acesse `http://localhost:3000`. No Windows, você também pode dar dois cliques em `iniciar-vetcare.bat`.

Na primeira página aberta, as tabelas e os dados de exemplo aparecem no Supabase (menu **Table Editor**).

### 3. Enviar para o GitHub

A pasta já está ligada ao repositório `https://github.com/raphaelhdias/VetCare-consult-rio`. No terminal, dentro da pasta do projeto:

```bash
git add .
git commit -m "VetCare com Supabase e deploy no Netlify"
git branch -M main
git push -u origin main
```

O arquivo `.env.local` (com a senha) **não** vai para o GitHub, porque está no `.gitignore`. Antes do primeiro push, confira com `git status` que ele não aparece na lista.

> Se o repositório ainda não existir no GitHub, crie-o vazio em [github.com/new](https://github.com/new) com o nome `VetCare-consult-rio` (sem README, sem .gitignore) e depois rode os comandos acima.

### 4. Publicar no Netlify

1. Entre em [app.netlify.com](https://app.netlify.com) com sua conta do GitHub.
2. Clique em **Add new project → Import an existing project → GitHub** e escolha o repositório `VetCare-consult-rio`.
3. O Netlify detecta o Next.js e preenche o build sozinho (`npm run build`). Não mude nada.
4. Antes de publicar, em **Environment variables**, adicione:
   - **Key:** `DATABASE_URL`
   - **Value:** a mesma connection string do `.env.local`
5. Clique em **Deploy**. Em alguns minutos o site fica no ar em um endereço `https://<nome>.netlify.app`.

Se você adicionar a variável depois do primeiro deploy, vá em **Deploys → Trigger deploy → Deploy site** para publicar de novo.

A partir daí, cada `git push` para a branch `main` publica uma nova versão automaticamente.

---

## Observações

- **Acesso:** o sistema ainda não tem login. Qualquer pessoa com o link publicado consegue ver e alterar os dados. Para apresentação acadêmica, use apenas os dados de exemplo (fictícios).
- **Segurança do banco:** as tabelas têm RLS (Row Level Security) ativado, o que bloqueia a API pública do Supabase. O sistema acessa o banco diretamente pela connection string, que fica só no servidor (Netlify) e no seu `.env.local`.
- **Fuso horário:** datas como "hoje" são calculadas no horário de Brasília, mesmo com os servidores do Netlify em UTC.
- **Recomeçar do zero:** para apagar tudo e voltar aos dados de exemplo, rode no **SQL Editor** do Supabase:

  ```sql
  DROP TABLE IF EXISTS financial_transactions, surgeries, hospitalization_logs, hospitalizations,
    vaccinations, inventory_movements, inventory_items, prescriptions, medical_records,
    appointments, pets, tutors, clinic_settings CASCADE;
  ```

  Depois, reinicie o `npm run dev` (no computador) ou faça um novo deploy no Netlify (**Deploys → Trigger deploy**): no próximo acesso, as tabelas e os dados de exemplo são recriados.
