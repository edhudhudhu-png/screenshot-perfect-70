# Configuração do sistema de hóspedes

O módulo de contas utiliza Supabase Auth e a base de dados Supabase associada ao projeto Lovable.

## Variáveis de ambiente

Configure no ambiente de desenvolvimento e hospedagem:

- `VITE_SUPABASE_URL`: URL do projeto Supabase.
- `VITE_SUPABASE_ANON_KEY`: chave pública/anon do projeto.

A chave anon é destinada ao cliente e não substitui as políticas RLS. Nunca coloque uma chave service-role no frontend.

## Banco de dados

Aplique a migração `supabase/migrations/20261208090000_guest_accounts.sql` no banco associado ao projeto.

O cadastro cria automaticamente um perfil por meio de trigger em `auth.users`. As políticas RLS permitem que cada hóspede consulte e edite apenas seu próprio perfil. A leitura administrativa é limitada a usuários com a função `admin`.

## Primeiro administrador

1. Crie a conta que será usada pela equipe administrativa em `/minha-conta`.
2. Confirme o e-mail, se a confirmação estiver habilitada.
3. No SQL Editor do projeto, atribua a função administrativa ao usuário confirmado:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where email = 'admin@seudominio.com'
on conflict (user_id, role) do nothing;
```

Substitua o e-mail de exemplo pelo endereço real da pessoa autorizada. Não crie uma tela pública de atribuição de função.

## Autenticação por e-mail

No painel de autenticação do projeto, configure a URL do site e a URL de redirecionamento `/minha-conta` para os ambientes usados. Configure também o provedor de e-mail antes de disponibilizar cadastro e recuperação de senha.

## Escopo desta etapa

Esta entrega inclui cadastro, login, recuperação de senha por e-mail, edição de perfil e listagem administrativa de perfis. O histórico de hospedagens e avaliações permanece para a próxima etapa, quando o motor de reservas e o fluxo de estadias estiverem definidos. Nenhuma hospedagem ou avaliação fictícia é criada.
