# Configuração do sistema de hóspedes

O módulo utiliza o projeto Supabase já associado à Vila Lamour e reaproveita o modelo existente: `profiles`, `guests`, `guest_private_details`, `reservations`, `reservation_guests` e `reviews`.

## Conexão

O cliente utiliza o projeto Supabase Vila Lamour por padrão. Para ambientes alternativos, configure:

- `VITE_SUPABASE_URL`: URL do projeto Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: chave pública do projeto (preferencial).
- `VITE_SUPABASE_ANON_KEY`: compatibilidade com ambientes que ainda usam a chave anon.

A chave publishable/anon é própria para uso no navegador. Nunca coloque uma chave `service_role` ou secret no frontend. A segurança dos dados depende das políticas RLS do banco.

## Banco de dados

A migração `supabase/migrations/20261208150000_guest_account_network_access.sql` adiciona as permissões de leitura para a área administrativa, sem recriar tabelas existentes nem substituir os triggers de perfil do projeto.

No primeiro acesso autenticado, a área Minha Conta cria o registro de hóspede associado ao perfil e mantém os dados privados de contato em `guest_private_details`. O histórico é carregado das reservas vinculadas em `reservation_guests`; as avaliações são gravadas em `reviews` e entram como pendentes para moderação.

## Primeiro administrador da rede

1. Crie a conta da pessoa responsável em `/minha-conta` e confirme o e-mail.
2. No SQL Editor do projeto, associe o usuário ao papel de proprietário da rede. Substitua o e-mail pelo endereço real autorizado:

```sql
insert into public.network_staff (user_id, role_id, is_active)
select u.id, r.id, true
from auth.users u
join public.network_roles r on r.role_code = 'network_owner'
where u.email = 'admin@seudominio.com'
on conflict (user_id, role_id) do nothing;
```

O papel `network_owner` já possui as permissões de leitura de hóspedes e dados pessoais. Não crie uma tela pública para atribuir permissões.

## Autenticação por e-mail

No painel Supabase, configure a URL do site e as URLs de redirecionamento para `/minha-conta` em cada ambiente utilizado. Configure também o provedor de e-mail antes de disponibilizar cadastro e recuperação de senha.

## Privacidade e segurança

- Cada hóspede acessa e altera apenas seu próprio perfil.
- E-mail e telefone ficam em `guest_private_details`, com política separada de acesso a dados pessoais.
- A gestão administrativa depende das permissões existentes `guests.read` e `guests.pii.read`.
- O cadastro não cria reservas ou avaliações fictícias.
