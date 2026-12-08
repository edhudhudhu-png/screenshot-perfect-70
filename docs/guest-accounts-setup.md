# Configuração do sistema de hóspedes

O módulo utiliza o projeto Supabase já associado à Vila Lamour e reaproveita o modelo existente: `profiles`, `bookings`, `reservations`, `reservation_guests` e `reviews`.

## Conexão

O cliente utiliza o projeto Supabase Vila Lamour por padrão. Para ambientes alternativos, configure:

- `VITE_SUPABASE_URL`: URL do projeto Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: chave pública do projeto (preferencial).
- `VITE_SUPABASE_ANON_KEY`: compatibilidade com ambientes que ainda usam a chave anon.

A chave publishable/anon é própria para uso no navegador. Nunca coloque uma chave `service_role` ou secret no frontend. A segurança dos dados depende das políticas RLS do banco.

## Banco de dados

As migrações deste módulo adicionam apenas permissões e sincronização de e-mail à estrutura que já existe. Elas não recriam tabelas nem substituem o sistema de autenticação atual.

O cadastro cria o perfil automaticamente pelo trigger existente em `auth.users`. Nome, telefone e data de nascimento são armazenados em `profiles`. A data de nascimento é necessária para o fluxo atual de reservas.

O histórico consulta as reservas criadas pela própria conta e apresenta hotel, datas, quantidade de diárias e status. Após uma reserva concluída, o hóspede pode enviar uma avaliação de 1 a 5 estrelas e um comentário. A avaliação entra como pendente e segue o fluxo de moderação existente.

## Primeiro administrador da rede

1. Crie a conta da pessoa responsável em `/minha-conta` e confirme o e-mail.
2. No SQL Editor do projeto, associe o usuário ao papel de proprietário da rede. Substitua o e-mail pelo endereço real autorizado:

```sql
insert into public.network_staff (user_id, role_id, is_active)
select u.id, r.id, true
from auth.users u
cross join public.network_roles r
where u.email = 'admin@seudominio.com'
  and r.role_code = 'network_owner'
  and not exists (
    select 1 from public.network_staff existing
    where existing.user_id = u.id and existing.role_id = r.id
  );
```

O papel `network_owner` já possui as permissões de leitura de hóspedes e dados pessoais. Não crie uma tela pública para atribuir permissões.

## Autenticação por e-mail

No painel Supabase, configure a URL do site e as URLs de redirecionamento para `/minha-conta` em cada ambiente utilizado. Configure também o provedor de e-mail antes de disponibilizar cadastro e recuperação de senha.

## Privacidade e segurança

- Cada hóspede acessa e altera apenas o próprio perfil.
- A listagem administrativa exige a permissão `guests.read`; os dados pessoais exigem também a política de acesso PII.
- O histórico só consulta reservas pertencentes à conta autenticada.
- As avaliações só podem ser enviadas para estadias concluídas e entram como pendentes de moderação.
- O cadastro não cria reservas ou avaliações fictícias.

## Verificação antes de integrar

Como o cliente Supabase foi adicionado ao projeto, execute na raiz do repositório para atualizar o lockfile e validar a aplicação:

```bash
bun install
bun run lint
bun run build
```

Faça a integração somente depois de revisar os resultados e validar cadastro, confirmação de e-mail, login, recuperação de senha e envio de avaliação no ambiente de prévia.
